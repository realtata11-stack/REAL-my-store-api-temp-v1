import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoryDto } from './dto/category.dto.js';
import { PaginationQueryDto } from './dto/pagination-query.dto.js';
import { ProductDetailDto } from './dto/product-detail.dto.js';
import { ProductListDto } from './dto/product-list.dto.js';

// The highest id that fits in the INTEGER column.
const MAX_ID = 2_147_483_647;

const LISTED_PRODUCT = {
  id: true,
  title: true,
  brand: true,
  price: true,
  discountPercentage: true,
  rating: true,
  thumbnail: true,
  reviews: {
    select: { rating: true, comment: true, date: true, reviewerName: true },
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.ProductSelect;

const PRODUCT_DETAIL = {
  ...LISTED_PRODUCT,
  description: true,
  stock: true,
  sku: true,
  availabilityStatus: true,
  shippingInformation: true,
  warrantyInformation: true,
  images: true,
} satisfies Prisma.ProductSelect;

type ListedProductRow = Prisma.ProductGetPayload<{
  select: typeof LISTED_PRODUCT;
}>;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  findCategories(): Promise<CategoryDto[]> {
    return this.prisma.category.findMany({
      select: { slug: true, name: true, url: true },
      orderBy: { position: 'asc' },
    });
  }

  async findProducts(
    { limit, skip }: PaginationQueryDto,
    categorySlug?: string,
  ): Promise<ProductListDto> {
    const where = { categorySlug };
    const total = await this.prisma.product.count({ where });
    const rows = await this.prisma.product.findMany({
      where,
      select: LISTED_PRODUCT,
      orderBy: { id: 'asc' },
      take: limit,
      // PostgreSQL refuses an offset that does not fit in 64 bits.
      skip: Math.min(skip, total),
    });
    return { products: rows.map((row) => toProduct(row)), total, skip, limit };
  }

  // Takes the id as it was sent. One that could not belong to any product is
  // not found, like one that belongs to none.
  async findProduct(id: string): Promise<ProductDetailDto> {
    const row = isProductId(id)
      ? await this.prisma.product.findUnique({
          where: { id: Number(id) },
          select: PRODUCT_DETAIL,
        })
      : null;
    if (!row) {
      throw new NotFoundException('Product not found');
    }
    return toProduct(row);
  }
}

function isProductId(id: string): boolean {
  return /^[1-9]\d*$/.test(id) && Number(id) <= MAX_ID;
}

// Turns a row of a list or of a detail into what the API answers.
function toProduct<Row extends ListedProductRow>(row: Row) {
  return {
    ...row,
    // JSON leaves an undefined field out, and the storefront expects no brand
    // rather than null.
    brand: row.brand ?? undefined,
    price: row.price.toNumber(),
  };
}
