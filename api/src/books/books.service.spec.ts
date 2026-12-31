import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { BooksService } from './books.service';
import { EventsGateway } from '../events/events.gateway';
import { Types } from 'mongoose';

describe('BooksService', () => {
  let service: BooksService;

  const mockBook = {
    _id: new Types.ObjectId(),
    title: 'Test Book',
    description: 'Test Description',
    author: new Types.ObjectId(),
    status: 'draft',
    save: jest.fn().mockResolvedValue(this),
  };

  const mockBookModel = {
    find: jest.fn().mockReturnThis(),
    findById: jest.fn().mockReturnThis(),
    findByIdAndUpdate: jest.fn().mockReturnThis(),
    findByIdAndDelete: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    exec: jest.fn(),
    create: jest.fn(),
    new: jest.fn().mockResolvedValue(mockBook),
  };

  function MockBookModel(data: any) {
    return {
      ...data,
      save: jest.fn().mockResolvedValue({ ...data, _id: new Types.ObjectId() }),
    };
  }
  MockBookModel.find = mockBookModel.find;
  MockBookModel.findById = mockBookModel.findById;
  MockBookModel.findByIdAndUpdate = mockBookModel.findByIdAndUpdate;
  MockBookModel.findByIdAndDelete = mockBookModel.findByIdAndDelete;

  const mockEventsGateway = {
    emitToUser: jest.fn(),
    emitToBook: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BooksService,
        {
          provide: getModelToken('Book'),
          useValue: MockBookModel,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('http://localhost:8000'),
          },
        },
        {
          provide: EventsGateway,
          useValue: mockEventsGateway,
        },
      ],
    }).compile();

    service = module.get<BooksService>(BooksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new book', async () => {
      const createBookDto = {
        title: 'New Book',
        description: 'Book description',
      };
      const authorId = new Types.ObjectId().toString();

      const result = await service.create(createBookDto, authorId);

      expect(result).toBeDefined();
      expect(result.title).toBe(createBookDto.title);
    });
  });

  describe('findAll', () => {
    it('should return all books for admin', async () => {
      const books = [mockBook];
      mockBookModel.exec.mockResolvedValue(books);

      const result = await service.findAll('user-id', 'admin');

      expect(MockBookModel.find).toHaveBeenCalled();
    });

    it('should return only teacher books for teacher role', async () => {
      const userId = new Types.ObjectId().toString();
      mockBookModel.exec.mockResolvedValue([]);

      await service.findAll(userId, 'teacher');

      expect(MockBookModel.find).toHaveBeenCalled();
    });
  });
});
