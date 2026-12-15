import { readFile } from 'node:fs/promises';
import { PrismaClient } from '../generated/prisma/client.js';

interface CategoryInFile {
  slug: string;
  name: string;
  url: string;
}

// The fields of a product that the shop uses. The file holds more.
interface ProductInFile {
  id: number;
  title: string;
  description: string;
  category: string;
  brand?: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  sku: string;
  availabilityStatus: string;
  shippingInformation: string;
  warrantyInformation: string;
  images: string[];
  thumbnail: string;
  reviews: ReviewInFile[];
}

interface ReviewInFile {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

// src/seed and dist/seed are equally deep, so this path works from both.
const SEED_DATA = new URL('../../prisma/seed-data/', import.meta.url);

// The seed sends hundreds of statements one after another. Prisma's default of
// 5 seconds is too short for that when the database is not on this machine.
const SEED_TIMEOUT_MS = 120_000;

// Makes the categories, products and reviews match the files, whatever the
// tables held before. Orders stay as they are: if a product that is not in the
// files was ordered, the seed fails and changes nothing.
export async function seed(prisma: PrismaClient): Promise<void> {
  const categories = await readSeedFile<CategoryInFile[]>('categories.json');
  const { products } = await readSeedFile<{ products: ProductInFile[] }>(
    'products.json',
  );

  await prisma.$transaction(
    [
      ...categories.map(({ slug, name, url }, position) =>
        prisma.category.upsert({
          where: { slug },
          create: { slug, name, url, position },
          update: { name, url, position },
        }),
      ),
      ...products.map((product) => {
        const { id, ...data } = toProductRow(product);
        return prisma.product.upsert({
          where: { id },
          create: { id, ...data },
          update: data,
        });
      }),
      prisma.review.deleteMany(),
      prisma.review.createMany({ data: products.flatMap(toReviewRows) }),
      // Rows that are not in the files go last: a category can only go once no
      // product is in it.
      prisma.product.deleteMany({
        where: { id: { notIn: products.map(({ id }) => id) } },
      }),
      prisma.category.deleteMany({
        where: { slug: { notIn: categories.map(({ slug }) => slug) } },
      }),
    ],
    { timeout: SEED_TIMEOUT_MS },
  );
}

function toProductRow(product: ProductInFile) {
  return {
    id: product.id,
    title: product.title,
    description: product.description,
    categorySlug: product.category,
    // Without the null, an update would keep a brand the file does not have.
    brand: product.brand ?? null,
    price: product.price,
    discountPercentage: product.discountPercentage,
    rating: product.rating,
    stock: product.stock,
    sku: product.sku,
    availabilityStatus: product.availabilityStatus,
    shippingInformation: product.shippingInformation,
    warrantyInformation: product.warrantyInformation,
    images: product.images,
    thumbnail: product.thumbnail,
  };
}

function toReviewRows({ id, reviews }: ProductInFile) {
  return reviews.map(({ rating, comment, date, reviewerName }, position) => ({
    productId: id,
    position,
    rating,
    comment,
    date,
    reviewerName,
  }));
}

async function readSeedFile<T>(name: string): Promise<T> {
  return JSON.parse(await readFile(new URL(name, SEED_DATA), 'utf8')) as T;
}
