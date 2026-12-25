import { Module } from '@nestjs/common';
import { BookCopiesController } from './book-copies.controller';
import { BooksController } from './books.controller';
import { CatalogSearchController } from './catalog-search.controller';
import { CatalogService } from './catalog.service';

@Module({
  controllers: [BooksController, BookCopiesController, CatalogSearchController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
