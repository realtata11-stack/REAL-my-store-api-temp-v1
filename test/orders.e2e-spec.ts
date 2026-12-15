import { ConsoleLogger, HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { seed } from '../src/seed/seed.js';
import { createTestApp } from './create-test-app.js';

// The body in the client's brief.
const BRIEF_ORDER = {
  userId: 1,
  products: [{ id: 1, quantity: 2 }],
  address: {
    address: '99 Sukhumvit Road, Bangkok 10110',
    email: 'customer@example.com',
    phone: '0812345678',
  },
};

describe('Orders - /carts/add', () => {
  let app: INestApplication<App>;
  let httpServer: App;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    httpServer = app.getHttpServer();
    prisma = app.get(PrismaService);
    // A test app logs only errors. The real one logs everything.
    app.useLogger(new ConsoleLogger());
  });

  // The other test files delete products, which an order would not allow.
  afterEach(async () => {
    await prisma.order.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  function placeOrder(body: object) {
    return request(httpServer).post('/carts/add').send(body);
  }

  function orderOf(...products: { id: unknown; quantity: unknown }[]) {
    return { ...BRIEF_ORDER, products };
  }

  function orderTo(address: object) {
    return {
      ...BRIEF_ORDER,
      address: { ...BRIEF_ORDER.address, ...address },
    };
  }

  async function expectNothingSaved() {
    expect(await prisma.order.count()).toBe(0);
    expect(await prisma.orderItem.count()).toBe(0);
  }

  function findOrders() {
    return prisma.order.findMany({
      include: { items: { orderBy: { id: 'asc' } } },
      orderBy: { id: 'asc' },
    });
  }

  describe('Accepted', () => {
    it('Answers 201 with the order and no contact details', async () => {
      const { body } = await placeOrder(BRIEF_ORDER).expect(HttpStatus.CREATED);

      expect(body).toStrictEqual({
        id: expect.any(Number),
        total: 19.98,
        products: [
          {
            id: 1,
            title: 'Essence Mascara Lash Princess',
            price: 9.99,
            quantity: 2,
          },
        ],
      });
    });

    it('Saves everything the shop needs to ship the order', async () => {
      const before = Date.now();
      const { body } = await placeOrder(BRIEF_ORDER);

      const orders = await findOrders();
      expect(orders).toHaveLength(1);
      const [{ total, createdAt, items, ...order }] = orders;
      expect(order).toEqual({
        id: (body as { id: number }).id,
        userId: 1,
        address: '99 Sukhumvit Road, Bangkok 10110',
        email: 'customer@example.com',
        phone: '0812345678',
      });
      expect(total.toFixed(2)).toBe('19.98');
      // The database has its own clock, so allow for some difference.
      expect(Math.abs(createdAt.getTime() - before)).toBeLessThan(60_000);
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        productId: 1,
        title: 'Essence Mascara Lash Princess',
        quantity: 2,
      });
      expect(items[0].unitPrice.toFixed(2)).toBe('9.99');
    });

    it('Adds up the total to the exact cent', async () => {
      // 19.99 x 5 + 89.99 x 3. As floats, 19.99 x 5 is 99.94999999999999 and
      // 89.99 x 3 is 269.96999999999997.
      const { body } = await placeOrder(
        orderOf({ id: 2, quantity: 5 }, { id: 8, quantity: 3 }),
      ).expect(HttpStatus.CREATED);

      expect(body).toMatchObject({ total: 369.92 });
      const [{ total }] = await findOrders();
      expect(total.toFixed(2)).toBe('369.92');
    });

    it('Joins the lines of one product into one item', async () => {
      const { body } = await placeOrder(
        orderOf(
          { id: 1, quantity: 2 },
          { id: 2, quantity: 1 },
          { id: 1, quantity: 3 },
        ),
      ).expect(HttpStatus.CREATED);

      expect(body).toMatchObject({
        total: 69.94,
        products: [
          { id: 1, quantity: 5 },
          { id: 2, quantity: 1 },
        ],
      });
      const [{ items }] = await findOrders();
      expect(items).toMatchObject([
        { productId: 1, quantity: 5 },
        { productId: 2, quantity: 1 },
      ]);
    });

    it('Keeps an order as it was when its product changes, also after a seed', async () => {
      await placeOrder(BRIEF_ORDER).expect(HttpStatus.CREATED);
      const before = await findOrders();

      try {
        await prisma.product.update({
          where: { id: 1 },
          data: { title: 'Changed', price: 500 },
        });
        expect(await findOrders()).toEqual(before);
      } finally {
        await seed(prisma);
      }

      expect(await findOrders()).toEqual(before);
    });

    it('Stops a seed that would delete an ordered product, and changes nothing', async () => {
      const product = await prisma.product.findUniqueOrThrow({
        where: { id: 1 },
      });
      await prisma.product.create({
        data: { ...product, id: 1000, title: 'Not in the file' },
      });

      try {
        await placeOrder(orderOf({ id: 1000, quantity: 1 })).expect(
          HttpStatus.CREATED,
        );
        const before = await findOrders();

        await expect(seed(prisma)).rejects.toThrow();

        expect(await findOrders()).toEqual(before);
        expect(await prisma.product.count()).toBe(195);
        expect(await prisma.review.count()).toBe(582);
      } finally {
        await prisma.order.deleteMany();
        await prisma.product.delete({ where: { id: 1000 } });
      }
    });

    it('Accepts the whole stock, and leaves the stock as it is', async () => {
      await placeOrder(orderOf({ id: 1, quantity: 99 })).expect(
        HttpStatus.CREATED,
      );
      await placeOrder(orderOf({ id: 1, quantity: 99 })).expect(
        HttpStatus.CREATED,
      );

      const { body } = await request(httpServer).get('/products/1');
      expect(body).toMatchObject({ stock: 99 });
    });
  });

  describe('Contact details', () => {
    it.each([
      'a@b.c',
      'a@b..c',
      '.@...',
      'a.b+c@sub.example.co.th',
      'ลูกค้า@ร้าน.ไทย',
      '"<>"@[1.2.3.4]',
      `${'a'.repeat(300)}@example.com`,
    ])('Accepts the email %s, like the storefront', async (email) => {
      await placeOrder(orderTo({ email })).expect(HttpStatus.CREATED);

      const [order] = await findOrders();
      expect(order.email).toBe(email);
    });

    it.each(['021234567', '0812345678'])(
      'Accepts the phone number %s',
      async (phone) => {
        await placeOrder(orderTo({ phone })).expect(HttpStatus.CREATED);

        const [order] = await findOrders();
        expect(order.phone).toBe(phone);
      },
    );

    it.each([
      ['an empty address', { address: '' }],
      ['a blank address', { address: ' \n\t ' }],
      ['an address that is not text', { address: 99 }],
      ['an address the database cannot hold', { address: 'a\u0000b' }],
      ['no address', { address: undefined }],
      ['an email without @', { email: 'customer.example.com' }],
      ['an email with two @', { email: 'a@b@example.com' }],
      ['an email without a dot', { email: 'customer@example' }],
      ['an email with the dot first', { email: 'customer@.com' }],
      ['an email with the dot last', { email: 'customer@example.' }],
      ['an email with a space', { email: 'a b@example.com' }],
      ['an email with a space after it', { email: 'customer@example.com ' }],
      ['an email the database cannot hold', { email: 'a\u0000@b.c' }],
      ['an email that is not text', { email: ['customer@example.com'] }],
      ['no email', { email: undefined }],
      ['a phone number of 8 digits', { phone: '08123456' }],
      ['a phone number of 11 digits', { phone: '08123456789' }],
      ['a phone number with dashes', { phone: '081-234-567' }],
      ['a phone number with a new line', { phone: '0812345678\n' }],
      ['a phone number that is a number', { phone: 812345678 }],
      ['no phone number', { phone: undefined }],
      ['an unknown field', { country: 'Thailand' }],
    ])('Rejects %s', async (_case, address) => {
      await placeOrder(orderTo(address)).expect(HttpStatus.BAD_REQUEST);

      await expectNothingSaved();
    });

    it('Rejects a long invalid email without holding up the API', async () => {
      const email = `a@${'.'.repeat(90_000)} `;
      const start = performance.now();

      await placeOrder(orderTo({ email })).expect(HttpStatus.BAD_REQUEST);

      expect(performance.now() - start).toBeLessThan(1000);
    });
  });

  describe('Malformed: 400', () => {
    const line = { id: 1, quantity: 1 };

    it.each<[string, object]>([
      ['no products', { ...BRIEF_ORDER, products: undefined }],
      ['an empty list of products', orderOf()],
      ['products that are not a list', { ...BRIEF_ORDER, products: line }],
      ['a product that is null', { ...BRIEF_ORDER, products: [null] }],
      ['a product that is a list', { ...BRIEF_ORDER, products: [[line]] }],
      ['a good and a malformed product', orderOf(line, { ...line, id: 0 })],
      [
        'a product without an id',
        { ...BRIEF_ORDER, products: [{ quantity: 1 }] },
      ],
      [
        'a product without a quantity',
        { ...BRIEF_ORDER, products: [{ id: 1 }] },
      ],
      ['a product with a price', orderOf({ ...line, price: 1 } as typeof line)],
      ['a total', { ...BRIEF_ORDER, total: 1 }],
      ['no user', { ...BRIEF_ORDER, userId: undefined }],
      ['the user 0', { ...BRIEF_ORDER, userId: 0 }],
      ['a user that is text', { ...BRIEF_ORDER, userId: '1' }],
      ['a user too large to save', { ...BRIEF_ORDER, userId: 2147483648 }],
      ['no address', { ...BRIEF_ORDER, address: undefined }],
      ['an address that is null', { ...BRIEF_ORDER, address: null }],
      [
        'an address that is a list',
        { ...BRIEF_ORDER, address: [BRIEF_ORDER.address] },
      ],
      ['an empty body', {}],
      ['a body that is a list', [BRIEF_ORDER]],
      ['a body that is an empty list', []],
    ])('Rejects %s', async (_case, body) => {
      await placeOrder(body).expect(HttpStatus.BAD_REQUEST);

      await expectNothingSaved();
    });

    it.each([0, -1, 1.5, '1', null, true])(
      'Rejects %j as an id and as a quantity',
      async (value) => {
        await placeOrder(orderOf({ id: value, quantity: 1 })).expect(
          HttpStatus.BAD_REQUEST,
        );
        await placeOrder(orderOf({ id: 1, quantity: value })).expect(
          HttpStatus.BAD_REQUEST,
        );

        await expectNothingSaved();
      },
    );

    it('Rejects a request without a body', async () => {
      await request(httpServer)
        .post('/carts/add')
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('Refused by the shop: 422', () => {
    it('Names every product it cannot sell, and why', async () => {
      const { body } = await placeOrder(
        orderOf(
          { id: 999999, quantity: 1 },
          { id: 3, quantity: 1 },
          { id: 1, quantity: 100 },
          { id: 2, quantity: 100000 },
        ),
      ).expect(HttpStatus.UNPROCESSABLE_ENTITY);

      expect(body).toEqual({
        statusCode: 422,
        error: 'Unprocessable Entity',
        message: 'The shop cannot sell some of the products in this order',
        products: [
          { id: 999999, reason: 'The shop has no such product' },
          { id: 1, reason: 'Only 99 in stock' },
          { id: 2, reason: 'Only 34 in stock' },
        ],
      });
      await expectNothingSaved();
    });

    it('Counts the lines of one product together', async () => {
      const { body } = await placeOrder(
        orderOf({ id: 1, quantity: 50 }, { id: 1, quantity: 50 }),
      ).expect(HttpStatus.UNPROCESSABLE_ENTITY);

      expect(body).toMatchObject({
        products: [{ id: 1, reason: 'Only 99 in stock' }],
      });
      await expectNothingSaved();
    });

    it.each([2147483647, 2147483648, 1e30])(
      'Refuses %d as an id and as a quantity',
      async (value) => {
        for (const line of [
          { id: value, quantity: 1 },
          { id: 1, quantity: value },
        ]) {
          const { body } = await placeOrder(orderOf(line)).expect(
            HttpStatus.UNPROCESSABLE_ENTITY,
          );
          expect(body).toMatchObject({ products: [{ id: line.id }] });
        }

        await expectNothingSaved();
      },
    );
  });

  describe('Log', () => {
    let logged: string;

    beforeEach(() => {
      logged = '';
      for (const stream of [process.stdout, process.stderr]) {
        vi.spyOn(stream, 'write').mockImplementation((text) => {
          logged += String(text);
          return true;
        });
      }
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    function expectNoContactDetails(text: string) {
      expect(text).not.toContain('Sukhumvit');
      expect(text).not.toContain('customer@');
      expect(text).not.toContain('0812345678');
    }

    it('Holds the id of an accepted order, without contact details', async () => {
      const { body } = await placeOrder(BRIEF_ORDER);

      expect(logged).toContain(`Order ${(body as { id: number }).id} placed`);
      expectNoContactDetails(logged);
    });

    it('Holds the reasons of a refused order, without contact details', async () => {
      await placeOrder(orderOf({ id: 999999, quantity: 1 }));

      expect(logged).toContain('999999: The shop has no such product');
      expectNoContactDetails(logged);
    });

    it('Holds no contact details of a malformed order', async () => {
      await placeOrder({ ...BRIEF_ORDER, total: 1 });
      await request(httpServer)
        .post('/carts/add')
        .type('json')
        .send(`${JSON.stringify(BRIEF_ORDER)}}`)
        .expect(HttpStatus.BAD_REQUEST);

      expectNoContactDetails(logged);
    });

    // PostgreSQL repeats the whole row when a check fails.
    it.each(['Order', 'OrderItem'])(
      'Holds no contact details when saving the %s fails, and nothing is saved',
      async (table) => {
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "${table}" ADD CONSTRAINT always_fails CHECK (false) NOT VALID`,
        );
        try {
          const { text } = await placeOrder(BRIEF_ORDER).expect(
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
          expectNoContactDetails(text);
        } finally {
          await prisma.$executeRawUnsafe(
            `ALTER TABLE "${table}" DROP CONSTRAINT always_fails`,
          );
        }

        expect(logged).toContain('An order failed to save');
        expectNoContactDetails(logged);
        await expectNothingSaved();
      },
    );
  });

  describe('Swagger', () => {
    interface Schema {
      $ref?: string;
      type?: string;
      example?: unknown;
      items?: Schema;
      properties?: Record<string, Schema>;
    }
    interface OpenApi {
      paths: Record<string, Record<string, unknown>>;
      components: { schemas: Record<string, Schema> };
    }

    async function getDocument(): Promise<OpenApi> {
      const { body } = await request(httpServer).get('/api-json');
      return body as OpenApi;
    }

    it('Documents the body and the responses', async () => {
      const { paths } = await getDocument();

      const json = (name: string) => ({
        content: {
          'application/json': {
            schema: { $ref: `#/components/schemas/${name}` },
          },
        },
      });
      expect(paths['/carts/add'].post).toMatchObject({
        requestBody: { required: true, ...json('PlaceOrderDto') },
        responses: {
          201: json('PlacedOrderDto'),
          400: {},
          422: json('RefusedOrderDto'),
        },
      });
    });

    it('Offers the body of the brief, ready to send', async () => {
      const { components } = await getDocument();

      // Puts the example together from the schema, as Swagger UI does.
      function toExample(schema: Schema): unknown {
        if (schema.$ref) {
          return toExample(components.schemas[schema.$ref.split('/').at(-1)!]);
        }
        if (schema.example !== undefined) return schema.example;
        if (schema.items) return [toExample(schema.items)];
        return Object.fromEntries(
          Object.entries(schema.properties ?? {}).map(([name, property]) => [
            name,
            toExample(property),
          ]),
        );
      }
      const example = toExample(components.schemas.PlaceOrderDto);

      expect(example).toEqual(BRIEF_ORDER);
      await placeOrder(example as object).expect(HttpStatus.CREATED);
    });
  });
});
