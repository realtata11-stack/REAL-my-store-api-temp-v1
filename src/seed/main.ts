import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { seed } from './seed.js';

// The command behind `npx prisma db seed`.
const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  await seed(app.get(PrismaService));
  console.log('The database matches prisma/seed-data.');
} finally {
  await app.close();
}
