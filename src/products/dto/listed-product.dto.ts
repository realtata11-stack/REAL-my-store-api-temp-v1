import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReviewDto } from './review.dto.js';

// A product as it appears in a list.
export class ListedProductDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id: number;

  @ApiProperty({ example: 'Essence Mascara Lash Princess' })
  title: string;

  @ApiPropertyOptional({
    example: 'Essence',
    description: 'Left out when the product has no brand.',
  })
  brand?: string;

  @ApiProperty({
    example: 9.99,
    description: 'The price to pay: the discount is already taken off.',
  })
  price: number;

  @ApiProperty({ example: 10.48 })
  discountPercentage: number;

  @ApiProperty({ example: 2.56 })
  rating: number;

  @ApiProperty({
    example:
      'https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp',
  })
  thumbnail: string;

  @ApiProperty({ type: [ReviewDto] })
  reviews: ReviewDto[];
}
