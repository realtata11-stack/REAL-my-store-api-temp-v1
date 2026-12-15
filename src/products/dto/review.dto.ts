import { ApiProperty } from '@nestjs/swagger';

export class ReviewDto {
  @ApiProperty({ type: 'integer', example: 3 })
  rating: number;

  @ApiProperty({ example: 'Would not recommend!' })
  comment: string;

  @ApiProperty({ example: '2025-04-30T09:41:02.053Z' })
  date: Date;

  @ApiProperty({ example: 'Eleanor Collins' })
  reviewerName: string;
}
