import { ApiProperty } from '@nestjs/swagger';

export class RefusedProductDto {
  @ApiProperty({
    type: 'integer',
    example: 999999,
    description: 'The id of the product, as it was sent.',
  })
  id: number;

  @ApiProperty({ example: 'The shop has no such product' })
  reason: string;
}

// A well-formed order that the shop cannot accept.
export class RefusedOrderDto {
  @ApiProperty({ type: 'integer', example: 422 })
  statusCode: number;

  @ApiProperty({ example: 'Unprocessable Entity' })
  error: string;

  @ApiProperty({
    example: 'The shop cannot sell some of the products in this order',
  })
  message: string;

  @ApiProperty({
    type: [RefusedProductDto],
    description: 'Every product that stops the order.',
  })
  products: RefusedProductDto[];
}
