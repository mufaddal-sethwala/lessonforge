import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import { ChapterStatus } from '../schemas/chapter.schema';

export class UpdateChapterDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsEnum(ChapterStatus)
  status?: ChapterStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keyTakeaways?: string[];
}
