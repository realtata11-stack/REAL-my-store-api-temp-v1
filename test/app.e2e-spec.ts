import { HttpStatus, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Health - /health', () => {
  let app: INestApplication<App>;
  let httpServer: App;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // A test app does not go through main.ts, so the pipe is set again here
    // with the same options.
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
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
});
