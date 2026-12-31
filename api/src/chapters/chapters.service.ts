import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Chapter, ChapterDocument } from './schemas/chapter.schema';
import { Book, BookDocument } from '../books/schemas/book.schema';
import { CreateChapterDto } from './dto/create-chapter.dto';
import { UpdateChapterDto } from './dto/update-chapter.dto';

@Injectable()
export class ChaptersService {
  private aiServiceUrl: string;

  constructor(
    @InjectModel(Chapter.name) private chapterModel: Model<ChapterDocument>,
    @InjectModel(Book.name) private bookModel: Model<BookDocument>,
    private configService: ConfigService,
  ) {
    this.aiServiceUrl = this.configService.get<string>('AI_SERVICE_URL', 'http://localhost:8000');
  }

  async create(createChapterDto: CreateChapterDto, userId: string): Promise<ChapterDocument> {
    const book = await this.bookModel.findById(createChapterDto.bookId);
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    if (book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const chapter = new this.chapterModel({
      book: new Types.ObjectId(createChapterDto.bookId),
      chapterNumber: createChapterDto.chapterNumber,
      title: createChapterDto.title,
      content: createChapterDto.content || '',
      wordCount: (createChapterDto.content || '').split(/\s+/).length,
    });

    const savedChapter = await chapter.save();

    // Update book chapter count
    const count = await this.chapterModel.countDocuments({ book: book._id });
    await this.bookModel.findByIdAndUpdate(book._id, { chapterCount: count });

    return savedChapter;
  }

  async findByBook(bookId: string): Promise<ChapterDocument[]> {
    return this.chapterModel
      .find({ book: new Types.ObjectId(bookId) })
      .sort({ chapterNumber: 1 })
      .exec();
  }

  async findOne(id: string): Promise<ChapterDocument> {
    const chapter = await this.chapterModel.findById(id).exec();
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }
    return chapter;
  }

  async update(id: string, updateChapterDto: UpdateChapterDto, userId: string): Promise<ChapterDocument> {
    const chapter = await this.chapterModel.findById(id).exec();
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }

    const book = await this.bookModel.findById(chapter.book);
    if (!book || book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    if (updateChapterDto.content) {
      (updateChapterDto as any).wordCount = updateChapterDto.content.split(/\s+/).length;
    }

    Object.assign(chapter, updateChapterDto);
    return chapter.save();
  }

  async remove(id: string, userId: string): Promise<void> {
    const chapter = await this.chapterModel.findById(id).exec();
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }

    const book = await this.bookModel.findById(chapter.book);
    if (!book || book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    await this.chapterModel.findByIdAndDelete(id).exec();

    // Update book chapter count
    const count = await this.chapterModel.countDocuments({ book: book._id });
    await this.bookModel.findByIdAndUpdate(book._id, { chapterCount: count });
  }

  async generateImage(chapterId: string, description: string, userId: string): Promise<ChapterDocument> {
    const chapter = await this.chapterModel.findById(chapterId).exec();
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }

    const book = await this.bookModel.findById(chapter.book);
    if (!book || book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const response = await axios.post(`${this.aiServiceUrl}/generate/image`, {
      description,
      style: 'educational illustration',
      width: 800,
      height: 600,
    });

    chapter.images.push({
      description,
      imageBase64: response.data.image_base64,
      placement: 'inline',
    });

    return chapter.save();
  }

  async regenerateContent(chapterId: string, userId: string): Promise<ChapterDocument> {
    const chapter = await this.chapterModel.findById(chapterId).exec();
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }

    const book = await this.bookModel.findById(chapter.book);
    if (!book || book.author.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const response = await axios.post(`${this.aiServiceUrl}/generate/chapter`, {
      book_title: book.title,
      chapter_number: chapter.chapterNumber,
      chapter_title: chapter.title,
      chapter_description: `Chapter about ${chapter.title}`,
    });

    chapter.content = response.data.content;
    chapter.wordCount = response.data.word_count;
    chapter.keyTakeaways = response.data.key_takeaways;

    return chapter.save();
  }
}
