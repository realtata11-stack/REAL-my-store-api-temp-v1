import { readFileSync } from 'node:fs';
import { HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { seed } from '../src/seed/seed.js';
import { createTestApp } from './create-test-app.js';

const categoriesInFile = JSON.parse(
  readFileSync('prisma/seed-data/categories.json', 'utf8'),
) as unknown[];

describe('Categories - /products/categories', () => {
  let app: INestApplication<App>;
  let httpServer: App;

  beforeAll(async () => {
    app = await createTestApp();
    httpServer = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('Lists the 24 categories of the file in its order [GET /products/categories]', async () => {
    const { body } = await request(httpServer)
      .get('/products/categories')
      .expect(HttpStatus.OK);

    expect(body).toHaveLength(24);
    expect(body).toEqual(categoriesInFile);
  });

  it('Documents the request and its response [GET /api-json]', async () => {
    const { body } = await request(httpServer)
      .get('/api-json')
      .expect(HttpStatus.OK);

    expect(body).toMatchObject({
      paths: {
        '/products/categories': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    schema: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/CategoryDto' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          CategoryDto: {
            properties: {
              slug: { type: 'string' },
              name: { type: 'string' },
              url: { type: 'string' },
            },
            required: ['slug', 'name', 'url'],
          },
        },
      },
    });
  });

  describe('When the categories in the database were changed', () => {
    let prisma: PrismaService;

    beforeAll(() => {
      prisma = app.get(PrismaService);
    });

    afterEach(async () => {
      await seed(prisma);
    });

    it('Orders them by their stored position, not by name', async () => {
      // The file happens to be in alphabetical order, so move its first
      // category to the end.
      await prisma.category.update({
        where: { slug: 'beauty' },
        data: { position: 1000 },
      });

      const { body } = await request(httpServer).get('/products/categories');

      expect(body).toEqual([...categoriesInFile.slice(1), categoriesInFile[0]]);
    });

    it('Matches the file again after another seed', async () => {
      await prisma.category.update({
        where: { slug: 'beauty' },
        data: { name: 'Changed', url: 'https://example.com', position: 1000 },
      });
      await prisma.category.update({
        where: { slug: 'groceries' },
        data: { slug: 'changed' },
      });
      await prisma.product.deleteMany({
        where: { categorySlug: 'furniture' },
      });
      await prisma.category.delete({ where: { slug: 'furniture' } });

      await seed(prisma);

      const { body } = await request(httpServer).get('/products/categories');
      expect(body).toEqual(categoriesInFile);
    });
  });
});
