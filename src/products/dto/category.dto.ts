import { ApiProperty } from '@nestjs/swagger';

export class CategoryDto {
  @ApiProperty({ example: 'beauty' })
  slug: string;

  @ApiProperty({ example: 'Beauty' })
  name: string;

  @ApiProperty({ example: 'https://dummyjson.com/products/category/beauty' })
  url: string;
}
