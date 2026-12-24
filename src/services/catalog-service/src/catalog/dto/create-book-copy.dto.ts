import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateBookCopyDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  barcode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  shelfCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  condition?: string;
}
