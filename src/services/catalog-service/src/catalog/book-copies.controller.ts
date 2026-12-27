import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser, BookCopyProfile } from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { CatalogService } from './catalog.service';
import { UpdateBookCopyDto } from './dto/update-book-copy.dto';

@Controller('api/book-copies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookCopiesController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get(':id')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  getCopy(@Param('id') id: string): Promise<BookCopyProfile> {
    return this.catalogService.getCopy(id);
  }

  @Patch(':id')
  @Roles('LIBRARIAN', 'ADMIN')
  updateCopy(
    @Param('id') id: string,
    @Body() dto: UpdateBookCopyDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<BookCopyProfile> {
    return this.catalogService.updateCopy(id, dto, actor);
  }
}
