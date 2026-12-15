import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsObject,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MAX_INT } from '../../prisma/max-int.js';

// The rules for the address, email and phone are those of the storefront's
// form. Stricter ones would refuse a customer who filled it in correctly. Only
// \0 is refused on top, because PostgreSQL cannot store it.
const NOT_BLANK = /^\s*[^\s\0][^\0]*$/;

// The storefront uses /^[^\s@]+@[^\s@]+\.[^\s@]+$/. The lookahead accepts the
// same emails, but without it a long invalid one takes seconds to refuse.
const EMAIL = /^(?=[^\s@\0]+@[^\s@\0]+$)[^@]+@[^@]+\.[^@]+$/;

const PHONE = /^\d{9,10}$/;

// An id or quantity too large for the database is not malformed: the shop has no
// such product or stock, so the service refuses it.
export class OrderLineDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    example: 1,
    description: 'The id of the product.',
  })
  @IsInt()
  @Min(1)
  id: number;

  @ApiProperty({ type: 'integer', minimum: 1, example: 2 })
  @IsInt()
  @Min(1)
  quantity: number;
}

export class DeliveryAddressDto {
  @ApiProperty({ example: '99 Sukhumvit Road, Bangkok 10110' })
  @Matches(NOT_BLANK, { message: 'address must not be blank' })
  address: string;

  @ApiProperty({ example: 'customer@example.com' })
  @Matches(EMAIL, { message: 'email must be an email address' })
  email: string;

  @ApiProperty({ example: '0812345678' })
  @Matches(PHONE, { message: 'phone must be 9 or 10 digits' })
  phone: string;
}

// @ValidateNested() also accepts a list where an object belongs, so @IsObject()
// goes with it.
export class PlaceOrderDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 1 })
  @IsInt()
  @Min(1)
  @Max(MAX_INT)
  userId: number;

  @ApiProperty({ type: [OrderLineDto] })
  @IsArray()
  @ArrayNotEmpty()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  products: OrderLineDto[];

  @ApiProperty({ type: DeliveryAddressDto })
  @IsObject()
  @ValidateNested()
  @Type(() => DeliveryAddressDto)
  address: DeliveryAddressDto;
}
