import {
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { MAX_INT } from '../prisma/max-int.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DeliveryAddressDto,
  OrderLineDto,
  PlaceOrderDto,
} from './dto/place-order.dto.js';
import { PlacedOrderDto } from './dto/placed-order.dto.js';
import { RefusedOrderDto, RefusedProductDto } from './dto/refused-order.dto.js';

interface PricedItem {
  productId: number;
  title: string;
  unitPrice: Prisma.Decimal;
  quantity: number;
}

// The log must never hold the address, email or phone of a customer.
@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async placeOrder({
    userId,
    products,
    address,
  }: PlaceOrderDto): Promise<PlacedOrderDto> {
    const items = await this.priceItems(products);
    const total = items.reduce(
      (sum, { unitPrice, quantity }) => sum.plus(unitPrice.times(quantity)),
      new Prisma.Decimal(0),
    );
    const id = await this.saveOrder(userId, address, items, total);
    this.logger.log(`Order ${id} placed`);

    return {
      id,
      total: total.toNumber(),
      products: items.map(({ productId, title, unitPrice, quantity }) => ({
        id: productId,
        title,
        price: unitPrice.toNumber(),
        quantity,
      })),
    };
  }

  // Gives each product its title and price from the database. Refuses the order
  // when the shop cannot sell all of it.
  private async priceItems(lines: OrderLineDto[]): Promise<PricedItem[]> {
    const quantities = addUpQuantities(lines);
    const rows = await this.prisma.product.findMany({
      where: {
        id: { in: [...quantities.keys()].filter((id) => id <= MAX_INT) },
      },
      select: { id: true, title: true, price: true, stock: true },
    });
    const rowsById = new Map(rows.map((row) => [row.id, row]));

    const items: PricedItem[] = [];
    const refused: RefusedProductDto[] = [];
    for (const [id, quantity] of quantities) {
      const row = rowsById.get(id);
      if (!row) {
        refused.push({ id, reason: 'The shop has no such product' });
      } else if (quantity > row.stock) {
        refused.push({ id, reason: `Only ${row.stock} in stock` });
      } else {
        const { title, price } = row;
        items.push({ productId: id, title, unitPrice: price, quantity });
      }
    }

    if (refused.length > 0) {
      const reasons = refused.map(({ id, reason }) => `${id}: ${reason}`);
      this.logger.warn(`Order refused. ${reasons.join(', ')}`);
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'Unprocessable Entity',
        message: 'The shop cannot sell some of the products in this order',
        products: refused,
      } satisfies RefusedOrderDto);
    }
    return items;
  }

  private async saveOrder(
    userId: number,
    { address, email, phone }: DeliveryAddressDto,
    items: PricedItem[],
    total: Prisma.Decimal,
  ): Promise<number> {
    try {
      // One nested create is one transaction: it saves the order with all its
      // items, or nothing.
      const { id } = await this.prisma.order.create({
        data: {
          userId,
          address,
          email,
          phone,
          total,
          items: { create: items },
        },
        select: { id: true },
      });
      return id;
    } catch (error) {
      // The message of a database error can repeat the whole row, and Nest
      // would log it. So only the kind of error goes on from here.
      this.logger.error(`An order failed to save: ${describeKind(error)}`);
      throw new InternalServerErrorException();
    }
  }
}

// The quantity of each product, in the order the products first appear. Lines
// of the same product count as one.
function addUpQuantities(lines: OrderLineDto[]): Map<number, number> {
  const quantities = new Map<number, number>();
  for (const { id, quantity } of lines) {
    quantities.set(id, (quantities.get(id) ?? 0) + quantity);
  }
  return quantities;
}

function describeKind(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return `${error.name} ${error.code}`;
  }
  return error instanceof Error ? error.name : 'unknown error';
}
