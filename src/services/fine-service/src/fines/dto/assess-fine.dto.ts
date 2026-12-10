import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class AssessFineDto {
  @IsString()
  @IsNotEmpty()
  loanId!: string;

  @IsString()
  @IsNotEmpty()
  patronId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  overdueDays!: number;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  reason?: string;
}
