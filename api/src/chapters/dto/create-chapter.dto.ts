import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateChapterDto {
  @IsNotEmpty()
  @IsString()
  bookId: string;

  @IsNumber()
  @Min(1)
  chapterNumber: number;

  @IsNotEmpty()
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  content?: string;
}
