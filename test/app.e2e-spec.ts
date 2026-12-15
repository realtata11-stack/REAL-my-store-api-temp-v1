import { HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './create-test-app.js';

describe('App', () => {
  let app: INestApplication<App>;
  let httpServer: App;

  beforeAll(async () => {
    app = await createTestApp();
    httpServer = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('Reports that the API and its database are up [GET /health]', async () => {
    const { body } = await request(httpServer)
      .get('/health')
      .expect(HttpStatus.OK);

    expect(body).toEqual({ status: 'ok', database: 'up' });
  });

  it('Serves Swagger UI [GET /api]', async () => {
    const { text } = await request(httpServer)
      .get('/api')
      .expect(HttpStatus.OK);

    expect(text).toContain('swagger-ui');
  });

  it('Documents the 5 requests of the brief [GET /api-json]', async () => {
    const { body } = await request(httpServer)
      .get('/api-json')
      .expect(HttpStatus.OK);

    expect(body).toMatchObject({
      paths: {
        '/products': { get: {} },
        '/products/categories': { get: {} },
        '/products/category/{slug}': { get: {} },
        '/products/{id}': { get: {} },
        '/carts/add': { post: {} },
      },
    });
  });
});
