import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Book, BookDocument, BookStatus } from './schemas/book.schema';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { GenerateBookDto } from './dto/generate-book.dto';
import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class BooksService {
  private aiServiceUrl: string;

  constructor(
    @InjectModel(Book.name) private bookModel: Model<BookDocument>,
    private configService: ConfigService,
    private eventsGateway: EventsGateway,
  ) {
    this.aiServiceUrl = this.configService.get<string>('AI_SERVICE_URL', 'http://localhost:8000');
  }

  async create(createBookDto: CreateBookDto, authorId: string): Promise<BookDocument> {
    const book = new this.bookModel({
      ...createBookDto,
      author: new Types.ObjectId(authorId),
    });
    return book.save();
  }

  async findAll(userId: string, role: string): Promise<BookDocument[]> {
    if (role === 'admin') {
      return this.bookModel.find().populate('author', 'name email').exec();
    }

    // Teachers see their own books, students see public books
    if (role === 'teacher') {
      return this.bookModel
        .find({ author: new Types.ObjectId(userId) })
        .populate('author', 'name email')
        .exec();
    }

    return this.bookModel
      .find({ isPublic: true, status: BookStatus.PUBLISHED })
      .populate('author', 'name email')
      .exec();
  }

  async findOne(id: string, userId: string, role: string): Promise<BookDocument> {
    const book = await this.bookModel
      .findById(id)
      .populate('author', 'name email')
      .exec();

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    // Check access
    const isOwner = book.author._id.toString() === userId;
    const isPublic = book.isPublic && book.status === BookStatus.PUBLISHED;

    if (!isOwner && !isPublic && role !== 'admin') {
      throw new ForbiddenException('Access denied');
    }

    return book;
  }

  async update(id: string, updateBookDto: UpdateBookDto, userId: string, role: string): Promise<BookDocument> {
    const book = await this.bookModel.findById(id).exec();

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    // Only owner or admin can update
    if (book.author.toString() !== userId && role !== 'admin') {
      throw new ForbiddenException('Access denied');
    }

    Object.assign(book, updateBookDto);
    return book.save();
  }

  async remove(id: string, userId: string, role: string): Promise<void> {
    const book = await this.bookModel.findById(id).exec();

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    if (book.author.toString() !== userId && role !== 'admin') {
      throw new ForbiddenException('Access denied');
    }

    await this.bookModel.findByIdAndDelete(id).exec();
  }

  async generateBook(generateBookDto: GenerateBookDto, authorId: string): Promise<BookDocument> {
    // Create the book in draft status
    const book = new this.bookModel({
      title: `Generating: ${generateBookDto.topic}`,
      description: 'Book is being generated...',
      author: new Types.ObjectId(authorId),
      status: BookStatus.GENERATING,
      targetAudience: generateBookDto.targetAudience,
      generationSettings: {
        topic: generateBookDto.topic,
        numChapters: generateBookDto.numChapters || 5,
        referenceText: generateBookDto.referenceText,
      },
    });

    await book.save();

    // Start async generation
    this.generateBookAsync(book._id.toString(), generateBookDto, authorId);

    return book;
  }

  private async generateBookAsync(bookId: string, generateBookDto: GenerateBookDto, authorId: string) {
    try {
      // Emit progress event
      this.eventsGateway.emitToUser(authorId, 'book:generation:started', { bookId });

      // Generate outline
      this.eventsGateway.emitToUser(authorId, 'book:generation:progress', {
        bookId,
        stage: 'outline',
        progress: 10,
        message: 'Generating book outline...',
      });

      const outlineResponse = await axios.post(`${this.aiServiceUrl}/generate/outline`, {
        topic: generateBookDto.topic,
        target_audience: generateBookDto.targetAudience,
        num_chapters: generateBookDto.numChapters || 5,
        reference_text: generateBookDto.referenceText,
      });

      const outline = outlineResponse.data;

      // Update book with outline info
      await this.bookModel.findByIdAndUpdate(bookId, {
        title: outline.title,
        description: outline.description,
        targetAudience: outline.target_audience,
        chapterCount: outline.chapters.length,
      });

      this.eventsGateway.emitToUser(authorId, 'book:generation:progress', {
        bookId,
        stage: 'outline',
        progress: 20,
        message: 'Outline complete. Generating chapters...',
      });

      // Generate each chapter
      const ChaptersService = await import('../chapters/chapters.service');
      const chaptersModel = this.bookModel.db.model('Chapter');

      for (let i = 0; i < outline.chapters.length; i++) {
        const chapterOutline = outline.chapters[i];
        const progress = 20 + Math.floor((i / outline.chapters.length) * 60);

        this.eventsGateway.emitToUser(authorId, 'book:generation:progress', {
          bookId,
          stage: 'chapter',
          chapterNumber: i + 1,
          progress,
          message: `Generating chapter ${i + 1}: ${chapterOutline.title}...`,
        });

        // Generate chapter content
        const chapterResponse = await axios.post(`${this.aiServiceUrl}/generate/chapter`, {
          book_title: outline.title,
          chapter_number: chapterOutline.chapter_number,
          chapter_title: chapterOutline.title,
          chapter_description: chapterOutline.description,
        });

        // Save chapter
        const chapter = new chaptersModel({
          book: new Types.ObjectId(bookId),
          chapterNumber: chapterOutline.chapter_number,
          title: chapterOutline.title,
          content: chapterResponse.data.content,
          status: 'draft',
        });
        await chapter.save();
      }

      // Generate cover image
      this.eventsGateway.emitToUser(authorId, 'book:generation:progress', {
        bookId,
        stage: 'cover',
        progress: 85,
        message: 'Generating cover image...',
      });

      const coverResponse = await axios.post(`${this.aiServiceUrl}/generate/image`, {
        description: `Book cover for "${outline.title}" - ${outline.description}`,
        style: 'professional book cover',
        width: 600,
        height: 800,
      });

      // Update book as complete
      await this.bookModel.findByIdAndUpdate(bookId, {
        status: BookStatus.DRAFT,
        coverImageBase64: coverResponse.data.image_base64,
      });

      this.eventsGateway.emitToUser(authorId, 'book:generation:complete', {
        bookId,
        progress: 100,
        message: 'Book generation complete!',
      });

    } catch (error) {
      console.error('Book generation error:', error);

      await this.bookModel.findByIdAndUpdate(bookId, {
        status: BookStatus.DRAFT,
        description: 'Generation failed. You can edit the book manually.',
      });

      this.eventsGateway.emitToUser(authorId, 'book:generation:error', {
        bookId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async exportBook(id: string, format: 'pdf' | 'slides', userId: string, role: string) {
    const book = await this.findOne(id, userId, role);

    // Get chapters
    const chaptersModel = this.bookModel.db.model('Chapter');
    const chapters = await chaptersModel.find({ book: new Types.ObjectId(id) }).sort({ chapterNumber: 1 }).exec();

    // Get quizzes
    const quizzesModel = this.bookModel.db.model('Quiz');
    const quizzes = await quizzesModel.find({ book: new Types.ObjectId(id) }).exec();

    const bookData = {
      title: book.title,
      description: book.description,
      author: (book.author as any).name || 'Unknown',
    };

    const chaptersData = chapters.map((ch: any) => ({
      title: ch.title,
      content: ch.content,
      images: ch.images,
      key_takeaways: [],
    }));

    const quizzesData = quizzes.map((q: any) => ({
      chapter_title: q.chapterTitle || 'Quiz',
      questions: q.questions,
    }));

    if (format === 'pdf') {
      const response = await axios.post(`${this.aiServiceUrl}/export/pdf`, {
        book: bookData,
        chapters: chaptersData,
        quizzes: quizzesData,
      });
      return response.data;
    } else {
      const response = await axios.post(`${this.aiServiceUrl}/export/slides`, {
        book: bookData,
        chapters: chaptersData,
      });
      return response.data;
    }
  }

  async updateChapterCount(bookId: string, count: number): Promise<void> {
    await this.bookModel.findByIdAndUpdate(bookId, { chapterCount: count });
  }
}
