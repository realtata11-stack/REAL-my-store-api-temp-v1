import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { PlaceOrderDto } from './dto/place-order.dto.js';
import { PlacedOrderDto } from './dto/placed-order.dto.js';
import { RefusedOrderDto } from './dto/refused-order.dto.js';
import { OrdersService } from './orders.service.js';

// The storefront sends its orders to /carts/add. Everywhere else they are
// called orders.
@Controller('carts')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('add')
  @ApiOperation({ summary: 'Place an order' })
  @ApiCreatedResponse({ type: PlacedOrderDto })
  @ApiBadRequestResponse({
    description: 'The body is malformed or has a field it should not have',
  })
  @ApiUnprocessableEntityResponse({
    description: 'The shop does not have a product, or not enough of it',
    type: RefusedOrderDto,
  })
  placeOrder(@Body() order: PlaceOrderDto): Promise<PlacedOrderDto> {
    return this.ordersService.placeOrder(order);
  }
}
