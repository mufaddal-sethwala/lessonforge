import { io, Socket } from 'socket.io-client';
import { api } from './api';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const token = api.getToken();
    socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function subscribeToBook(bookId: string) {
  const socket = getSocket();
  socket.emit('subscribe:book', bookId);
}

export function unsubscribeFromBook(bookId: string) {
  const socket = getSocket();
  socket.emit('unsubscribe:book', bookId);
}
