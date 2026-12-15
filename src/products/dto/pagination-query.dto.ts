import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, TransformFnParams } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

// Number() alone would also turn "", "1e1" and "0x10" into numbers. Anything
// that is not plain digits stays as it is, for @IsInt() to reject.
function toWholeNumber({ value }: TransformFnParams): unknown {
  return typeof value === 'string' && /^\d+$/.test(value)
    ? Number(value)
    : (value as unknown);
}

export class PaginationQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 30,
    description: 'How many products to return.',
  })
  @Transform(toWholeNumber)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 30;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    default: 0,
    description: 'How many products to leave out from the start of the list.',
  })
  @Transform(toWholeNumber)
  @IsInt()
  @Min(0)
  skip: number = 0;
}
