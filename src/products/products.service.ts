import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoryDto } from './dto/category.dto.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  findCategories(): Promise<CategoryDto[]> {
    return this.prisma.category.findMany({
      select: { slug: true, name: true, url: true },
      orderBy: { position: 'asc' },
    });
  }
}
