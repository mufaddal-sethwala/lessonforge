import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Attempt, AttemptDocument } from './schemas/attempt.schema';
import { Quiz, QuizDocument } from '../quizzes/schemas/quiz.schema';
import { CreateAttemptDto } from './dto/create-attempt.dto';
import { SubmitAnswersDto } from './dto/submit-answer.dto';

@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(Attempt.name) private attemptModel: Model<AttemptDocument>,
    @InjectModel(Quiz.name) private quizModel: Model<QuizDocument>,
  ) {}

  async startAttempt(createAttemptDto: CreateAttemptDto, studentId: string): Promise<AttemptDocument> {
    const quiz = await this.quizModel.findById(createAttemptDto.quizId);
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    if (!quiz.isActive) {
      throw new BadRequestException('Quiz is not active');
    }

    // Check max attempts
    const existingAttempts = await this.attemptModel.countDocuments({
      quiz: quiz._id,
      student: new Types.ObjectId(studentId),
    });

    if (existingAttempts >= quiz.maxAttempts) {
      throw new BadRequestException('Maximum attempts reached');
    }

    // Check for incomplete attempt
    const incompleteAttempt = await this.attemptModel.findOne({
      quiz: quiz._id,
      student: new Types.ObjectId(studentId),
      isCompleted: false,
    });

    if (incompleteAttempt) {
      return incompleteAttempt;
    }

    const attempt = new this.attemptModel({
      quiz: quiz._id,
      student: new Types.ObjectId(studentId),
      startedAt: new Date(),
      attemptNumber: existingAttempts + 1,
      totalPoints: quiz.totalPoints,
    });

    return attempt.save();
  }

  async submitAnswers(
    attemptId: string,
    submitAnswersDto: SubmitAnswersDto,
    studentId: string,
  ): Promise<AttemptDocument> {
    const attempt = await this.attemptModel.findById(attemptId);
    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    if (attempt.student.toString() !== studentId) {
      throw new ForbiddenException('Access denied');
    }

    if (attempt.isCompleted) {
      throw new BadRequestException('Attempt already completed');
    }

    const quiz = await this.quizModel.findById(attempt.quiz);
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    // Grade the answers
    let score = 0;
    const gradedAnswers = submitAnswersDto.answers.map((answer) => {
      const question = quiz.questions.find((q) => q.questionNumber === answer.questionNumber);
      if (!question) {
        return {
          questionNumber: answer.questionNumber,
          selectedAnswer: answer.selectedAnswer,
          isCorrect: false,
          pointsEarned: 0,
        };
      }

      const isCorrect = question.correctAnswer === answer.selectedAnswer;
      const pointsEarned = isCorrect ? question.points : 0;
      score += pointsEarned;

      return {
        questionNumber: answer.questionNumber,
        selectedAnswer: answer.selectedAnswer,
        isCorrect,
        pointsEarned,
      };
    });

    attempt.answers = gradedAnswers;
    attempt.score = score;
    attempt.percentage = quiz.totalPoints > 0 ? Math.round((score / quiz.totalPoints) * 100) : 0;
    attempt.completedAt = new Date();
    attempt.isCompleted = true;

    return attempt.save();
  }

  async findByStudent(studentId: string): Promise<AttemptDocument[]> {
    return this.attemptModel
      .find({ student: new Types.ObjectId(studentId) })
      .populate('quiz', 'title totalPoints')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findByQuiz(quizId: string, teacherId: string): Promise<AttemptDocument[]> {
    // Verify quiz belongs to teacher's book
    const quiz = await this.quizModel.findById(quizId).populate('book');
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    return this.attemptModel
      .find({ quiz: new Types.ObjectId(quizId), isCompleted: true })
      .populate('student', 'name email')
      .sort({ completedAt: -1 })
      .exec();
  }

  async findOne(id: string, userId: string, role: string): Promise<AttemptDocument> {
    const attempt = await this.attemptModel
      .findById(id)
      .populate('quiz')
      .populate('student', 'name email')
      .exec();

    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    // Students can only see their own attempts
    if (role === 'student' && attempt.student._id.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return attempt;
  }

  async getQuizStats(quizId: string): Promise<{
    totalAttempts: number;
    averageScore: number;
    highestScore: number;
    passRate: number;
  }> {
    const attempts = await this.attemptModel
      .find({ quiz: new Types.ObjectId(quizId), isCompleted: true })
      .exec();

    if (attempts.length === 0) {
      return {
        totalAttempts: 0,
        averageScore: 0,
        highestScore: 0,
        passRate: 0,
      };
    }

    const scores = attempts.map((a) => a.percentage);
    const passThreshold = 60;

    return {
      totalAttempts: attempts.length,
      averageScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      highestScore: Math.max(...scores),
      passRate: Math.round((scores.filter((s) => s >= passThreshold).length / scores.length) * 100),
    };
  }
}
