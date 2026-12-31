import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { BooksService } from './books.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { GenerateBookDto } from './dto/generate-book.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/schemas/user.schema';

interface AuthRequest {
  user: {
    userId: string;
    role: string;
  };
}

@Controller('books')
@UseGuards(JwtAuthGuard)
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  create(@Body() createBookDto: CreateBookDto, @Request() req: AuthRequest) {
    return this.booksService.create(createBookDto, req.user.userId);
  }

  @Post('generate')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  generate(@Body() generateBookDto: GenerateBookDto, @Request() req: AuthRequest) {
    return this.booksService.generateBook(generateBookDto, req.user.userId);
  }

  @Get()
  findAll(@Request() req: AuthRequest) {
    return this.booksService.findAll(req.user.userId, req.user.role);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthRequest) {
    return this.booksService.findOne(id, req.user.userId, req.user.role);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() updateBookDto: UpdateBookDto,
    @Request() req: AuthRequest,
  ) {
    return this.booksService.update(id, updateBookDto, req.user.userId, req.user.role);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  remove(@Param('id') id: string, @Request() req: AuthRequest) {
    return this.booksService.remove(id, req.user.userId, req.user.role);
  }

  @Post(':id/export')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  exportBook(
    @Param('id') id: string,
    @Query('format') format: 'pdf' | 'slides' = 'pdf',
    @Request() req: AuthRequest,
  ) {
    return this.booksService.exportBook(id, format, req.user.userId, req.user.role);
  }
}
