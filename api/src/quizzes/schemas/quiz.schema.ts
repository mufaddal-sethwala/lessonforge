import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type QuizDocument = Quiz & Document;

@Schema()
export class QuizQuestion {
  @Prop({ required: true })
  questionNumber: number;

  @Prop({ required: true })
  questionText: string;

  @Prop({ type: String, enum: ['multiple_choice', 'true_false'], default: 'multiple_choice' })
  questionType: string;

  @Prop({ type: [String], required: true })
  options: string[];

  @Prop({ required: true })
  correctAnswer: number;

  @Prop()
  explanation: string;

  @Prop({ default: 10 })
  points: number;
}

@Schema({ timestamps: true })
export class Quiz {
  @Prop({ type: Types.ObjectId, ref: 'Book', required: true })
  book: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Chapter' })
  chapter: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop({ type: [QuizQuestion], default: [] })
  questions: QuizQuestion[];

  @Prop({ default: 0 })
  totalPoints: number;

  @Prop()
  timeLimitMinutes: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 1 })
  maxAttempts: number;
}

export const QuizSchema = SchemaFactory.createForClass(Quiz);

// Index for efficient quiz lookups
QuizSchema.index({ book: 1 });
QuizSchema.index({ chapter: 1 });
