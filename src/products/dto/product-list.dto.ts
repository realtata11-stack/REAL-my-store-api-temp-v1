import { ApiProperty } from '@nestjs/swagger';
import { ListedProductDto } from './listed-product.dto.js';

export class ProductListDto {
  @ApiProperty({ type: [ListedProductDto] })
  products: ListedProductDto[];

  @ApiProperty({
    type: 'integer',
    example: 194,
    description: 'The number of products in the whole list, not on this page.',
  })
  total: number;

  @ApiProperty({ type: 'integer', example: 0 })
  skip: number;

  @ApiProperty({ type: 'integer', example: 30 })
  limit: number;
}
