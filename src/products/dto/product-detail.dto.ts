import { ApiProperty } from '@nestjs/swagger';
import { ListedProductDto } from './listed-product.dto.js';

// A product as it appears on its own page.
export class ProductDetailDto extends ListedProductDto {
  @ApiProperty({
    example: 'A mascara known for its volumizing and lengthening effects.',
  })
  description: string;

  @ApiProperty({ type: 'integer', example: 99 })
  stock: number;

  @ApiProperty({ example: 'BEA-ESS-ESS-001' })
  sku: string;

  @ApiProperty({ example: 'In Stock' })
  availabilityStatus: string;

  @ApiProperty({ example: 'Ships in 3-5 business days' })
  shippingInformation: string;

  @ApiProperty({ example: '1 week warranty' })
  warrantyInformation: string;

  @ApiProperty({
    type: [String],
    example: [
      'https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/1.webp',
    ],
  })
  images: string[];
}
