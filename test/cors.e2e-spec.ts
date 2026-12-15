import { HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './create-test-app.js';

const LOCAL_STOREFRONT = 'http://localhost:5173';
const DEPLOYED_STOREFRONT = 'https://my-store.example.com';
const OTHER_ORIGIN = 'https://other.example.com';

describe('CORS', () => {
  let app: INestApplication<App>;
  let httpServer: App;

  beforeAll(async () => {
    vi.stubEnv('CORS_ORIGIN', ` ${LOCAL_STOREFRONT} , ${DEPLOYED_STOREFRONT} `);
    app = await createTestApp();
    httpServer = app.getHttpServer();
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  // What a browser asks before it sends a JSON POST to another origin.
  function preflightJsonPost(origin: string) {
    return request(httpServer)
      .options('/carts/add')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
  }

  it.each([LOCAL_STOREFRONT, DEPLOYED_STOREFRONT])(
    'Lets the allowed origin %s read a response',
    async (origin) => {
      const { headers } = await request(httpServer)
        .get('/health')
        .set('Origin', origin)
        .expect(HttpStatus.OK);

      expect(headers['access-control-allow-origin']).toBe(origin);
    },
  );

  it.each([LOCAL_STOREFRONT, DEPLOYED_STOREFRONT])(
    'Lets the allowed origin %s send a JSON POST [preflight]',
    async (origin) => {
      const { headers } = await preflightJsonPost(origin).expect(
        HttpStatus.NO_CONTENT,
      );

      expect(headers['access-control-allow-origin']).toBe(origin);
      expect(headers['access-control-allow-methods']).toContain('POST');
      expect(headers['access-control-allow-headers']).toBe('content-type');
    },
  );

  it('Does not let another origin read a response', async () => {
    const { headers } = await request(httpServer)
      .get('/health')
      .set('Origin', OTHER_ORIGIN);

    expect(headers).not.toHaveProperty('access-control-allow-origin');
  });

  it('Does not let another origin send a JSON POST [preflight]', async () => {
    const { headers } = await preflightJsonPost(OTHER_ORIGIN);

    expect(headers).not.toHaveProperty('access-control-allow-origin');
  });
});

describe('Start without CORS_ORIGIN', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '  '],
    ['only commas', ' , '],
  ])('Does not start when it is %s', async (_case, value) => {
    vi.stubEnv('CORS_ORIGIN', value);

    await expect(createTestApp()).rejects.toThrow('CORS_ORIGIN');
  });
});
