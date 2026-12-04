import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import type { BookProfile } from '@libtrack/contracts';
import { JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { CatalogService } from './catalog.service';

@Controller('api/catalog')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CatalogSearchController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('search')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  search(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('author') author?: string,
    @Query('availableOnly') availableOnly?: string,
  ): Promise<BookProfile[]> {
    return this.catalogService.searchBooks({ q, category, author, availableOnly });
  }
}
