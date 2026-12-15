import { ApiProperty } from '@nestjs/swagger';

export class PlacedOrderItemDto {
  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'The id of the product.',
  })
  id: number;

  @ApiProperty({ example: 'Essence Mascara Lash Princess' })
  title: string;

  @ApiProperty({ example: 9.99, description: 'The price of one.' })
  price: number;

  @ApiProperty({ type: 'integer', example: 2 })
  quantity: number;
}

// An accepted order. It leaves the address, email and phone out on purpose.
export class PlacedOrderDto {
  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'The id of the order.',
  })
  id: number;

  @ApiProperty({
    example: 19.98,
    description: 'The sum of price x quantity, without shipping.',
  })
  total: number;

  @ApiProperty({ type: [PlacedOrderItemDto] })
  products: PlacedOrderItemDto[];
}
