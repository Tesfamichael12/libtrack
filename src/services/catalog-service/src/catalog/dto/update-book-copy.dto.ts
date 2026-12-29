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

  /**
   * Optimistic-concurrency guard: when supplied, the update succeeds only if
   * the copy still has this status (atomic compare-and-set).
   */
  @IsOptional()
  @IsIn(COPY_STATUSES)
  expectedStatus?: CopyStatus;
}
