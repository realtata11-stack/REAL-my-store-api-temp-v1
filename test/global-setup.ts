import 'dotenv/config';
import { execSync } from 'node:child_process';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { seed } from '../src/seed/seed.js';

// Runs once, before the first test file. It points the app and the Prisma CLI
// at the test database, then applies the migrations to it and
// fills it with the same seed as production.
export default async function setup() {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;
  if (!testDatabaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Copy .env.example to .env first.',
    );
  }
  // A real environment variable wins over .env, so nothing reads the dev database.
  process.env.DATABASE_URL = testDatabaseUrl;
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });

  const prisma = new PrismaService(new ConfigService());
  try {
    await seed(prisma);
  } finally {
    await prisma.$disconnect();
  }
}
