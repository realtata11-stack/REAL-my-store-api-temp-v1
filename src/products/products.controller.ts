import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { CategoryDto } from './dto/category.dto.js';
import { PaginationQueryDto } from './dto/pagination-query.dto.js';
import { ProductListDto } from './dto/product-list.dto.js';
import { ProductsService } from './products.service.js';

const INVALID_PAGE = 'limit or skip is not a whole number in its range';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'List the products of the shop' })
  @ApiOkResponse({ type: ProductListDto })
  @ApiBadRequestResponse({ description: INVALID_PAGE })
  findProducts(@Query() query: PaginationQueryDto): Promise<ProductListDto> {
    return this.productsService.findProducts(query);
  }

  @Get('categories')
  @ApiOperation({ summary: 'List the categories of the shop' })
  @ApiOkResponse({ type: [CategoryDto] })
  findCategories(): Promise<CategoryDto[]> {
    return this.productsService.findCategories();
  }

  @Get('category/:slug')
  @ApiOperation({
    summary: 'List the products of a category',
    description: 'A category that does not exist gives an empty list.',
  })
  @ApiParam({ name: 'slug', example: 'groceries' })
  @ApiOkResponse({ type: ProductListDto })
  @ApiBadRequestResponse({ description: INVALID_PAGE })
  findProductsInCategory(
    @Param('slug') slug: string,
    @Query() query: PaginationQueryDto,
  ): Promise<ProductListDto> {
    return this.productsService.findProducts(query, slug);
  }
}
