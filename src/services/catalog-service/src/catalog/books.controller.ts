import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser, BookCopyProfile, BookProfile } from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { CatalogService } from './catalog.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { CreateBookCopyDto } from './dto/create-book-copy.dto';

@Controller('api/books')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BooksController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  searchBooks(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('author') author?: string,
    @Query('availableOnly') availableOnly?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<BookProfile[]> {
    return this.catalogService.searchBooks({
      q,
      category,
      author,
      availableOnly,
      limit,
      offset,
    });
  }

  @Post()
  @Roles('LIBRARIAN', 'ADMIN')
  createBook(
    @Body() dto: CreateBookDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<BookProfile> {
    return this.catalogService.createBook(dto, actor);
  }

  @Get(':id')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  getBook(@Param('id') id: string): Promise<BookProfile> {
    return this.catalogService.getBook(id);
  }

  @Patch(':id')
  @Roles('LIBRARIAN', 'ADMIN')
  updateBook(
    @Param('id') id: string,
    @Body() dto: UpdateBookDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<BookProfile> {
    return this.catalogService.updateBook(id, dto, actor);
  }

  @Get(':id/copies')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  getBookCopies(@Param('id') id: string): Promise<BookCopyProfile[]> {
    return this.catalogService.getBookCopies(id);
  }

  @Post(':id/copies')
  @Roles('LIBRARIAN', 'ADMIN')
  addCopy(
    @Param('id') id: string,
    @Body() dto: CreateBookCopyDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<BookCopyProfile> {
    return this.catalogService.addCopy(id, dto, actor);
  }
}
