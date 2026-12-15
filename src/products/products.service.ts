import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoryDto } from './dto/category.dto.js';
import { ListedProductDto } from './dto/listed-product.dto.js';
import { PaginationQueryDto } from './dto/pagination-query.dto.js';
import { ProductListDto } from './dto/product-list.dto.js';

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
    return { products: rows.map(toListedProduct), total, skip, limit };
  }
}

function toListedProduct(row: ListedProductRow): ListedProductDto {
  return {
    ...row,
    // JSON leaves an undefined field out, and the storefront expects no brand
    // rather than null.
    brand: row.brand ?? undefined,
    price: row.price.toNumber(),
  };
}
