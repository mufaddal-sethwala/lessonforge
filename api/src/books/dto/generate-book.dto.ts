import { IsNotEmpty, IsOptional, IsString, IsNumber, Min, Max } from 'class-validator';

export class GenerateBookDto {
  @IsNotEmpty()
  @IsString()
  topic: string;

  @IsOptional()
  @IsString()
  targetAudience?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(20)
  numChapters?: number;

  @IsOptional()
  @IsString()
  referenceText?: string;
}
