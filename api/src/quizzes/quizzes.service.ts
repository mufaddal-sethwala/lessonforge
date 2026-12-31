import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Quiz, QuizDocument } from './schemas/quiz.schema';
import { Book, BookDocument } from '../books/schemas/book.schema';
import { Chapter, ChapterDocument } from '../chapters/schemas/chapter.schema';
import { CreateQuizDto, GenerateQuizDto } from './dto/create-quiz.dto';

@Injectable()
export class QuizzesService {
  private aiServiceUrl: string;

  constructor(
    @InjectModel(Quiz.name) private quizModel: Model<QuizDocument>,
    @InjectModel(Book.name) private bookModel: Model<BookDocument>,
    @InjectModel(Chapter.name) private chapterModel: Model<ChapterDocument>,
    private configService: ConfigService,
  ) {
    this.aiServiceUrl = this.configService.get<string>('AI_SERVICE_URL', 'http://localhost:8000');
  }

  async create(createQuizDto: CreateQuizDto, userId: string): Promise<QuizDocument> {
    const book = await this.bookModel.findById(createQuizDto.bookId);
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    if (book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const quiz = new this.quizModel({
      book: new Types.ObjectId(createQuizDto.bookId),
      chapter: createQuizDto.chapterId ? new Types.ObjectId(createQuizDto.chapterId) : undefined,
      title: createQuizDto.title,
      description: createQuizDto.description,
      timeLimitMinutes: createQuizDto.timeLimitMinutes,
      maxAttempts: createQuizDto.maxAttempts || 1,
    });

    return quiz.save();
  }

  async generateQuiz(generateQuizDto: GenerateQuizDto, userId: string): Promise<QuizDocument> {
    const chapter = await this.chapterModel.findById(generateQuizDto.chapterId);
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }

    const book = await this.bookModel.findById(chapter.book);
    if (!book || book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    // Generate quiz via AI service
    const response = await axios.post(`${this.aiServiceUrl}/generate/quiz`, {
      chapter_title: chapter.title,
      chapter_content: chapter.content,
      num_questions: generateQuizDto.numQuestions || 5,
      difficulty: generateQuizDto.difficulty || 'medium',
    });

    const quizData = response.data;

    const quiz = new this.quizModel({
      book: chapter.book,
      chapter: chapter._id,
      title: `Quiz: ${chapter.title}`,
      description: `Auto-generated quiz for chapter ${chapter.chapterNumber}`,
      questions: quizData.questions,
      totalPoints: quizData.total_points,
      timeLimitMinutes: quizData.time_limit_minutes,
    });

    return quiz.save();
  }

  async findByBook(bookId: string): Promise<QuizDocument[]> {
    return this.quizModel.find({ book: new Types.ObjectId(bookId) }).exec();
  }

  async findByChapter(chapterId: string): Promise<QuizDocument[]> {
    return this.quizModel.find({ chapter: new Types.ObjectId(chapterId) }).exec();
  }

  async findOne(id: string): Promise<QuizDocument> {
    const quiz = await this.quizModel.findById(id).exec();
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }
    return quiz;
  }

  async findOneForStudent(id: string): Promise<Partial<QuizDocument>> {
    const quiz = await this.quizModel.findById(id).exec();
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    // Remove correct answers for student view
    const sanitizedQuestions = quiz.questions.map((q) => ({
      questionNumber: q.questionNumber,
      questionText: q.questionText,
      questionType: q.questionType,
      options: q.options,
      points: q.points,
    }));

    return {
      _id: quiz._id,
      book: quiz.book,
      chapter: quiz.chapter,
      title: quiz.title,
      description: quiz.description,
      questions: sanitizedQuestions as any,
      totalPoints: quiz.totalPoints,
      timeLimitMinutes: quiz.timeLimitMinutes,
    };
  }

  async remove(id: string, userId: string): Promise<void> {
    const quiz = await this.quizModel.findById(id).exec();
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    const book = await this.bookModel.findById(quiz.book);
    if (!book || book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    await this.quizModel.findByIdAndDelete(id).exec();
  }
}
