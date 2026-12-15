import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { CategoryDto } from './dto/category.dto.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('categories')
  @ApiOperation({ summary: 'List the categories of the shop' })
  @ApiOkResponse({ type: [CategoryDto] })
  findCategories(): Promise<CategoryDto[]> {
    return this.productsService.findCategories();
  }
}
