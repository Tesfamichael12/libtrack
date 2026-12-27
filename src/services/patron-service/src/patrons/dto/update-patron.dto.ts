import { IsDateString, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PATRON_STATUSES, type PatronStatus } from '@libtrack/contracts';

export class UpdatePatronDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsIn(PATRON_STATUSES)
  status?: PatronStatus;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
