import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ChaptersService } from './chapters.service';
import { CreateChapterDto } from './dto/create-chapter.dto';
import { UpdateChapterDto } from './dto/update-chapter.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/schemas/user.schema';

interface AuthRequest {
  user: {
    userId: string;
    role: string;
  };
}

@Controller('chapters')
@UseGuards(JwtAuthGuard)
export class ChaptersController {
  constructor(private readonly chaptersService: ChaptersService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  create(@Body() createChapterDto: CreateChapterDto, @Request() req: AuthRequest) {
    return this.chaptersService.create(createChapterDto, req.user.userId);
  }

  @Get('book/:bookId')
  findByBook(@Param('bookId') bookId: string) {
    return this.chaptersService.findByBook(bookId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.chaptersService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() updateChapterDto: UpdateChapterDto,
    @Request() req: AuthRequest,
  ) {
    return this.chaptersService.update(id, updateChapterDto, req.user.userId);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  remove(@Param('id') id: string, @Request() req: AuthRequest) {
    return this.chaptersService.remove(id, req.user.userId);
  }

  @Post(':id/generate-image')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  generateImage(
    @Param('id') id: string,
    @Body('description') description: string,
    @Request() req: AuthRequest,
  ) {
    return this.chaptersService.generateImage(id, description, req.user.userId);
  }

  @Post(':id/regenerate')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  regenerateContent(@Param('id') id: string, @Request() req: AuthRequest) {
    return this.chaptersService.regenerateContent(id, req.user.userId);
  }
}
