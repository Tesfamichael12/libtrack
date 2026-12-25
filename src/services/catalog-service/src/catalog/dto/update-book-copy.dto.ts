import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { COPY_STATUSES, type CopyStatus } from '@libtrack/contracts';

export class UpdateBookCopyDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  shelfCode?: string;

  @IsOptional()
  @IsIn(COPY_STATUSES)
  status?: CopyStatus;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  condition?: string;
}
