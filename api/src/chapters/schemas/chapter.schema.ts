import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ChapterDocument = Chapter & Document;

export enum ChapterStatus {
  DRAFT = 'draft',
  GENERATING = 'generating',
  PUBLISHED = 'published',
}

@Schema({ timestamps: true })
export class Chapter {
  @Prop({ type: Types.ObjectId, ref: 'Book', required: true })
  book: Types.ObjectId;

  @Prop({ required: true })
  chapterNumber: number;

  @Prop({ required: true })
  title: string;

  @Prop({ type: String, default: '' })
  content: string;

  @Prop({ type: String, enum: ChapterStatus, default: ChapterStatus.DRAFT })
  status: ChapterStatus;

  @Prop({ type: [Object], default: [] })
  images: Array<{
    description: string;
    imageBase64: string;
    placement: string;
  }>;

  @Prop({ type: [String], default: [] })
  keyTakeaways: string[];

  @Prop({ default: 0 })
  wordCount: number;
}

export const ChapterSchema = SchemaFactory.createForClass(Chapter);

// Compound index for efficient chapter lookups
ChapterSchema.index({ book: 1, chapterNumber: 1 }, { unique: true });
