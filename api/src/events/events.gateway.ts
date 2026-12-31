import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets: Map<string, Set<string>> = new Map();

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.split(' ')[1];

      if (token) {
        const payload = this.jwtService.verify(token, {
          secret: this.configService.get<string>('JWT_SECRET', 'development-secret'),
        });

        client.userId = payload.sub;

        // Track user's socket connections
        if (!this.userSockets.has(payload.sub)) {
          this.userSockets.set(payload.sub, new Set());
        }
        this.userSockets.get(payload.sub)!.add(client.id);

        // Join user's room for targeted messages
        client.join(`user:${payload.sub}`);

        console.log(`Client connected: ${client.id} (User: ${payload.sub})`);
      }
    } catch (error) {
      console.log(`Unauthenticated client connected: ${client.id}`);
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      const userSocketSet = this.userSockets.get(client.userId);
      if (userSocketSet) {
        userSocketSet.delete(client.id);
        if (userSocketSet.size === 0) {
          this.userSockets.delete(client.userId);
        }
      }
    }
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe:book')
  handleSubscribeBook(client: AuthenticatedSocket, bookId: string) {
    client.join(`book:${bookId}`);
    return { event: 'subscribed', data: { bookId } };
  }

  @SubscribeMessage('unsubscribe:book')
  handleUnsubscribeBook(client: AuthenticatedSocket, bookId: string) {
    client.leave(`book:${bookId}`);
    return { event: 'unsubscribed', data: { bookId } };
  }

  emitToUser(userId: string, event: string, data: unknown) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  emitToBook(bookId: string, event: string, data: unknown) {
    this.server.to(`book:${bookId}`).emit(event, data);
  }

  emitToAll(event: string, data: unknown) {
    this.server.emit(event, data);
  }
}
