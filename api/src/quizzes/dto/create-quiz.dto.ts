import { IsNotEmpty, IsOptional, IsString, IsNumber, IsBoolean, Min } from 'class-validator';

export class CreateQuizDto {
  @IsNotEmpty()
  @IsString()
  bookId: string;

  @IsOptional()
  @IsString()
  chapterId?: string;

  @IsNotEmpty()
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  timeLimitMinutes?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxAttempts?: number;
}

export class GenerateQuizDto {
  @IsNotEmpty()
  @IsString()
  chapterId: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  numQuestions?: number;

  @IsOptional()
  @IsString()
  difficulty?: 'easy' | 'medium' | 'hard';
}
