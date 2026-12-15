import { readFileSync } from 'node:fs';
import { HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { seed } from '../src/seed/seed.js';
import { createTestApp } from './create-test-app.js';

interface ReviewInFile {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

interface ProductInFile {
  id: number;
  title: string;
  category: string;
  brand?: string;
  price: number;
  discountPercentage: number;
  rating: number;
  thumbnail: string;
  description: string;
  stock: number;
  sku: string;
  availabilityStatus: string;
  shippingInformation: string;
  warrantyInformation: string;
  images: string[];
  reviews: ReviewInFile[];
}

interface ProductList {
  products: ProductInFile[];
  total: number;
  skip: number;
  limit: number;
}

const { products: productsInFile } = JSON.parse(
  readFileSync('prisma/seed-data/products.json', 'utf8'),
) as { products: ProductInFile[] };

// What a list must hold for a product of the file. JSON has no undefined, so
// this also leaves brand out when the file has none.
function toListed(product: ProductInFile): unknown {
  const { id, title, brand, price, discountPercentage, rating, thumbnail } =
    product;
  const reviews = product.reviews.map(
    ({ rating, comment, date, reviewerName }) => ({
      rating,
      comment,
      date,
      reviewerName,
    }),
  );
  return JSON.parse(
    JSON.stringify({
      id,
      title,
      brand,
      price,
      discountPercentage,
      rating,
      thumbnail,
      reviews,
    }),
  );
}

// What the detail of a product of the file must hold.
function toDetail(product: ProductInFile): unknown {
  return {
    ...(toListed(product) as object),
    description: product.description,
    stock: product.stock,
    sku: product.sku,
    availabilityStatus: product.availabilityStatus,
    shippingInformation: product.shippingInformation,
    warrantyInformation: product.warrantyInformation,
    images: product.images,
  };
}

async function getAllDetails(httpServer: App): Promise<unknown[]> {
  const details: unknown[] = [];
  for (const { id } of productsInFile) {
    const response = await request(httpServer)
      .get(`/products/${id}`)
      .expect(HttpStatus.OK);
    details.push(response.body);
  }
  return details;
}

describe('Product lists', () => {
  let app: INestApplication<App>;
  let httpServer: App;

  beforeAll(async () => {
    app = await createTestApp();
    httpServer = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  async function getList(path: string): Promise<ProductList> {
    const response = await request(httpServer).get(path).expect(HttpStatus.OK);
    return response.body as ProductList;
  }

  it('Lists all 194 products as in the file, by id [GET /products]', async () => {
    const first = await getList('/products?limit=100');
    const second = await getList('/products?limit=100&skip=100');

    expect(first).toMatchObject({ total: 194, skip: 0, limit: 100 });
    expect(second).toMatchObject({ total: 194, skip: 100, limit: 100 });
    const listed = [...first.products, ...second.products];
    expect(listed).toHaveLength(194);
    // toStrictEqual also fails on a brand that is null or undefined.
    expect(listed).toStrictEqual(productsInFile.map(toListed));
  });

  it('Uses limit 30 and skip 0 when neither is sent [GET /products]', async () => {
    const list = await getList('/products');

    expect(list).toMatchObject({ total: 194, skip: 0, limit: 30 });
    expect(list.products).toHaveLength(30);
  });

  it('Splits groceries into pages of 20 and 7 [GET /products/category/groceries]', async () => {
    const first = await getList('/products/category/groceries?limit=20&skip=0');
    const second = await getList(
      '/products/category/groceries?limit=20&skip=20',
    );

    // limit is the one asked for, though the second page holds only 7.
    expect(first).toMatchObject({ total: 27, skip: 0, limit: 20 });
    expect(second).toMatchObject({ total: 27, skip: 20, limit: 20 });
    expect(first.products).toHaveLength(20);
    expect(second.products).toHaveLength(7);
    expect([...first.products, ...second.products]).toStrictEqual(
      productsInFile
        .filter(({ category }) => category === 'groceries')
        .map(toListed),
    );
  });

  it.each([194, 3_000_000_000, '9'.repeat(30)])(
    'Gives an empty page with the real total for skip=%s',
    async (skip) => {
      const all = await getList(`/products?skip=${skip}`);
      const groceries = await getList(
        `/products/category/groceries?skip=${skip}`,
      );

      expect(all).toMatchObject({ products: [], total: 194 });
      expect(groceries).toMatchObject({ products: [], total: 27 });
    },
  );

  it('Gives an empty list for a category that does not exist', async () => {
    const list = await getList('/products/category/no-such-category');

    expect(list).toEqual({ products: [], total: 0, skip: 0, limit: 30 });
  });

  describe.each(['/products', '/products/category/groceries'])(
    'Page parameters [GET %s]',
    (path) => {
      it.each(['limit=1', 'limit=100', 'skip=0'])(
        'Accepts %s',
        async (query) => {
          await request(httpServer)
            .get(`${path}?${query}`)
            .expect(HttpStatus.OK);
        },
      );

      it.each([
        'limit=0',
        'limit=101',
        'limit=-1',
        'limit=1.5',
        'limit=abc',
        'limit=',
        'limit=1e1',
        'limit=1&limit=2',
        'skip=-1',
        'skip=1.5',
        'skip=abc',
        'skip=',
        'skip=0x10',
      ])('Rejects %s', async (query) => {
        await request(httpServer)
          .get(`${path}?${query}`)
          .expect(HttpStatus.BAD_REQUEST);
      });
    },
  );

  it.each(['/products', '/products/category/{slug}'])(
    'Documents the parameters and responses [GET %s]',
    async (path) => {
      const { body } = await request(httpServer).get('/api-json');
      const { paths } = body as {
        paths: Record<string, { get: Record<string, unknown> }>;
      };

      expect(paths[path].get).toMatchObject({
        parameters: expect.arrayContaining([
          expect.objectContaining({
            name: 'limit',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 30 },
          }),
          expect.objectContaining({
            name: 'skip',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 0, default: 0 },
          }),
        ]),
        responses: {
          200: {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ProductListDto' },
              },
            },
          },
          400: {},
        },
      });
    },
  );

  it('Matches the file again after another seed', async () => {
    const prisma = app.get(PrismaService);
    await prisma.product.update({
      where: { id: 1 },
      data: {
        title: 'Changed',
        price: 1,
        categorySlug: 'groceries',
        reviews: { deleteMany: { position: 0 } },
      },
    });
    // A product without a brand in the file must lose the one it was given.
    const { id: unbranded } = productsInFile.find(({ brand }) => !brand)!;
    await prisma.product.update({
      where: { id: unbranded },
      data: { brand: 'Changed' },
    });
    await prisma.product.delete({ where: { id: 2 } });
    await prisma.product.create({
      data: {
        id: 1000,
        title: 'Not in the file',
        description: '',
        price: 1,
        discountPercentage: 0,
        rating: 0,
        stock: 0,
        sku: '',
        availabilityStatus: '',
        shippingInformation: '',
        warrantyInformation: '',
        thumbnail: '',
        categorySlug: 'beauty',
      },
    });

    await seed(prisma);

    const first = await getList('/products?limit=100');
    const second = await getList('/products?limit=100&skip=100');
    expect(first.total).toBe(194);
    expect([...first.products, ...second.products]).toStrictEqual(
      productsInFile.map(toListed),
    );
    expect(await getAllDetails(httpServer)).toStrictEqual(
      productsInFile.map(toDetail),
    );
    expect(await prisma.review.count()).toBe(582);
  });
});

describe('Product detail - /products/{id}', () => {
  let app: INestApplication<App>;
  let httpServer: App;

  beforeAll(async () => {
    app = await createTestApp();
    httpServer = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('Gives all 194 products as in the file [GET /products/{id}]', async () => {
    const details = await getAllDetails(httpServer);

    expect(details).toHaveLength(194);
    // toStrictEqual also fails on a brand that is null and on any extra field.
    expect(details).toStrictEqual(productsInFile.map(toDetail));
  });

  it.each([
    '0',
    '195',
    '-1',
    '1.5',
    '1.0',
    'abc',
    '1abc',
    '1e1',
    '0x10',
    '%20',
    '%201',
    '-2147483649',
    '2147483647',
    '2147483648',
    '9'.repeat(30),
    '9'.repeat(400),
  ])('Answers 404 for id %s', async (id) => {
    await request(httpServer)
      .get(`/products/${id}`)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('Documents the parameter and responses', async () => {
    const { body } = await request(httpServer).get('/api-json');
    const { paths, components } = body as {
      paths: Record<string, { get: Record<string, unknown> }>;
      components: { schemas: Record<string, { required: string[] }> };
    };

    expect(paths['/products/{id}'].get).toMatchObject({
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'integer' },
        },
      ],
      responses: {
        200: {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ProductDetailDto' },
            },
          },
        },
        404: {},
      },
    });
    // Every field but brand, which some products do not have.
    expect(components.schemas.ProductDetailDto.required.toSorted()).toEqual([
      'availabilityStatus',
      'description',
      'discountPercentage',
      'id',
      'images',
      'price',
      'rating',
      'reviews',
      'shippingInformation',
      'sku',
      'stock',
      'thumbnail',
      'title',
      'warrantyInformation',
    ]);
  });
});
