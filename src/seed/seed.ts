import { readFile } from 'node:fs/promises';
import { PrismaClient } from '../generated/prisma/client.js';

interface CategoryInFile {
  slug: string;
  name: string;
  url: string;
}

// src/seed and dist/seed are equally deep, so this path works from both.
const SEED_DATA = new URL('../../prisma/seed-data/', import.meta.url);

// Makes the categories match the file, whatever the table held before.
export async function seed(prisma: PrismaClient): Promise<void> {
  const categories = await readSeedFile<CategoryInFile[]>('categories.json');

  await prisma.$transaction([
    prisma.category.deleteMany({
      where: { slug: { notIn: categories.map(({ slug }) => slug) } },
    }),
    ...categories.map(({ slug, name, url }, position) =>
      prisma.category.upsert({
        where: { slug },
        create: { slug, name, url, position },
        update: { name, url, position },
      }),
    ),
  ]);
}

async function readSeedFile<T>(name: string): Promise<T> {
  return JSON.parse(await readFile(new URL(name, SEED_DATA), 'utf8')) as T;
}
