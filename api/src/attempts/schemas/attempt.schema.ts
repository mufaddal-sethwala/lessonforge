import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AttemptDocument = Attempt & Document;

@Schema()
export class Answer {
  @Prop({ required: true })
  questionNumber: number;

  @Prop({ required: true })
  selectedAnswer: number;

  @Prop({ required: true })
  isCorrect: boolean;

  @Prop({ required: true })
  pointsEarned: number;
}

@Schema({ timestamps: true })
export class Attempt {
  @Prop({ type: Types.ObjectId, ref: 'Quiz', required: true })
  quiz: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  student: Types.ObjectId;

  @Prop({ type: [Answer], default: [] })
  answers: Answer[];

  @Prop({ default: 0 })
  score: number;

  @Prop({ default: 0 })
  totalPoints: number;

  @Prop()
  percentage: number;

  @Prop()
  startedAt: Date;

  @Prop()
  completedAt: Date;

  @Prop({ default: false })
  isCompleted: boolean;

  @Prop({ default: 1 })
  attemptNumber: number;
}

export const AttemptSchema = SchemaFactory.createForClass(Attempt);

// Indexes for efficient querying
AttemptSchema.index({ quiz: 1, student: 1 });
AttemptSchema.index({ student: 1, isCompleted: 1 });
