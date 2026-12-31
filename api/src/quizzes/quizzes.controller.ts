import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { QuizzesService } from './quizzes.service';
import { CreateQuizDto, GenerateQuizDto } from './dto/create-quiz.dto';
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

@Controller('quizzes')
@UseGuards(JwtAuthGuard)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  create(@Body() createQuizDto: CreateQuizDto, @Request() req: AuthRequest) {
    return this.quizzesService.create(createQuizDto, req.user.userId);
  }

  @Post('generate')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  generate(@Body() generateQuizDto: GenerateQuizDto, @Request() req: AuthRequest) {
    return this.quizzesService.generateQuiz(generateQuizDto, req.user.userId);
  }

  @Get('book/:bookId')
  findByBook(@Param('bookId') bookId: string) {
    return this.quizzesService.findByBook(bookId);
  }

  @Get('chapter/:chapterId')
  findByChapter(@Param('chapterId') chapterId: string) {
    return this.quizzesService.findByChapter(chapterId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthRequest) {
    // Students get sanitized version without answers
    if (req.user.role === UserRole.STUDENT) {
      return this.quizzesService.findOneForStudent(id);
    }
    return this.quizzesService.findOne(id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  remove(@Param('id') id: string, @Request() req: AuthRequest) {
    return this.quizzesService.remove(id, req.user.userId);
  }
}
