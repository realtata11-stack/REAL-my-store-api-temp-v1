import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { CategoryDto } from './dto/category.dto.js';
import { PaginationQueryDto } from './dto/pagination-query.dto.js';
import { ProductDetailDto } from './dto/product-detail.dto.js';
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

  @Get(':id')
  @ApiOperation({ summary: 'Get a product with its reviews' })
  @ApiParam({ name: 'id', schema: { type: 'integer' }, example: 1 })
  @ApiOkResponse({ type: ProductDetailDto })
  @ApiNotFoundResponse({ description: 'No product has this id' })
  // A string: as a number, the ValidationPipe would turn "1e1" into 10.
  findProduct(@Param('id') id: string): Promise<ProductDetailDto> {
    return this.productsService.findProduct(id);
  }
}
