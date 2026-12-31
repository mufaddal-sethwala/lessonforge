import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BookDocument = Book & Document;

export enum BookStatus {
  DRAFT = 'draft',
  GENERATING = 'generating',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

@Schema({ timestamps: true })
export class Book {
  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  author: Types.ObjectId;

  @Prop({ type: String, enum: BookStatus, default: BookStatus.DRAFT })
  status: BookStatus;

  @Prop()
  coverImageUrl: string;

  @Prop()
  coverImageBase64: string;

  @Prop()
  targetAudience: string;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ default: 0 })
  chapterCount: number;

  @Prop({ default: false })
  isPublic: boolean;

  @Prop({ type: Object })
  generationSettings: {
    topic?: string;
    numChapters?: number;
    referenceText?: string;
  };

  @Prop()
  generationJobId: string;
}

export const BookSchema = SchemaFactory.createForClass(Book);

// Indexes for efficient querying
BookSchema.index({ author: 1, status: 1 });
BookSchema.index({ isPublic: 1, status: 1 });
BookSchema.index({ tags: 1 });
