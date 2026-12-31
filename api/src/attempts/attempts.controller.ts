import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AttemptsService } from './attempts.service';
import { CreateAttemptDto } from './dto/create-attempt.dto';
import { SubmitAnswersDto } from './dto/submit-answer.dto';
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

@Controller('attempts')
@UseGuards(JwtAuthGuard)
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Post('start')
  startAttempt(@Body() createAttemptDto: CreateAttemptDto, @Request() req: AuthRequest) {
    return this.attemptsService.startAttempt(createAttemptDto, req.user.userId);
  }

  @Post(':id/submit')
  submitAnswers(
    @Param('id') id: string,
    @Body() submitAnswersDto: SubmitAnswersDto,
    @Request() req: AuthRequest,
  ) {
    return this.attemptsService.submitAnswers(id, submitAnswersDto, req.user.userId);
  }

  @Get('my')
  findMyAttempts(@Request() req: AuthRequest) {
    return this.attemptsService.findByStudent(req.user.userId);
  }

  @Get('quiz/:quizId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  findByQuiz(@Param('quizId') quizId: string, @Request() req: AuthRequest) {
    return this.attemptsService.findByQuiz(quizId, req.user.userId);
  }

  @Get('quiz/:quizId/stats')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  getQuizStats(@Param('quizId') quizId: string) {
    return this.attemptsService.getQuizStats(quizId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthRequest) {
    return this.attemptsService.findOne(id, req.user.userId, req.user.role);
  }
}
