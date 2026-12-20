
import argon2 from 'argon2';
import { copyFile, mkdir, readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient, Role } from '../src/generated/prisma/client';

try {
  process.loadEnvFile();
} catch {

}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL tidak diatur. Salin backend/.env.example ke backend/.env terlebih dahulu.');
}

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const SEED_PASSWORD = 'Password123';

async function main(): Promise<void> {
  const passwordHash = await argon2.hash(SEED_PASSWORD, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const seller = await prisma.user.upsert({
    where: { email: 'seller@example.com' },
    update: {
      avatar: 'a1b2c3d4e5f60718293a4b5c6d7e8f90.png',
      storeAddress: 'Jl. Raya Darmo No. 10',
      storeDescription: 'Elektronik, fashion, dan perlengkapan rumah pilihan dengan harga jujur dan pengiriman cepat.',
      storeCity: 'Surabaya',
      storeProvince: 'Jawa Timur',
    },
    create: {
      email: 'seller@example.com',
      name: 'Budi Santoso',
      passwordHash,
      role: Role.SELLER,
      avatar: 'a1b2c3d4e5f60718293a4b5c6d7e8f90.png',
      storeAddress: 'Jl. Raya Darmo No. 10',
      storeDescription: 'Elektronik, fashion, dan perlengkapan rumah pilihan dengan harga jujur dan pengiriman cepat.',
      storeCity: 'Surabaya',
      storeProvince: 'Jawa Timur',
    },
  });

  const sellerByEmail = new Map<string, { id: string; email: string }>([[seller.email, seller]]);
  const seedSellers = JSON.parse(
    await readFile(join(process.cwd(), 'prisma', 'seed-sellers.json'), 'utf8'),
  ) as Array<{
    email: string;
    name: string;
    storeAddress: string;
    storeDescription: string;
    storeCity: string;
    storeProvince: string;
  }>;
  for (const dummy of seedSellers) {
    const user = await prisma.user.upsert({
      where: { email: dummy.email },
      update: {
        name: dummy.name,
        storeAddress: dummy.storeAddress,
        storeDescription: dummy.storeDescription,
        storeCity: dummy.storeCity,
        storeProvince: dummy.storeProvince,
      },
      create: {
        email: dummy.email,
        name: dummy.name,
        passwordHash,
        role: Role.SELLER,
        storeAddress: dummy.storeAddress,
        storeDescription: dummy.storeDescription,
        storeCity: dummy.storeCity,
        storeProvince: dummy.storeProvince,
      },
    });
    sellerByEmail.set(user.email, user);
  }

  await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      email: 'customer@example.com',
      name: 'Siti Rahma',
      passwordHash,
      role: Role.CUSTOMER,
    },
  });

  const voucherDefinitions = [
    {
      code: 'GRATIS-ONGKIR',
      title: 'Gratis Ongkir Harian',
      description: 'Potongan ongkir hingga Rp15.000. Dapat diklaim 1 kali setiap hari dan berlaku sampai akhir hari.',
      scope: 'SHIPPING' as const,
      discountAmount: 15000,
      validDays: 1,
      isDaily: true,
    },
    {
      code: 'ONGKIR5K',
      title: 'Potongan Ongkir Rp5.000',
      description: 'Potongan ongkir Rp5.000 untuk satu pesanan. Berlaku 14 hari setelah ditukar.',
      scope: 'SHIPPING' as const,
      discountAmount: 5000,
      validDays: 14,
      isDaily: false,
    },
    {
      code: 'ONGKIR10K',
      title: 'Potongan Ongkir Rp10.000',
      description: 'Potongan ongkir Rp10.000 untuk satu pesanan. Berlaku 14 hari setelah ditukar.',
      scope: 'SHIPPING' as const,
      discountAmount: 10000,
      validDays: 14,
      isDaily: false,
    },
    {
      code: 'BARANG10K',
      title: 'Diskon Barang Rp10.000',
      description: 'Potongan harga barang Rp10.000 untuk satu pesanan. Berlaku 14 hari setelah ditukar.',
      scope: 'PRODUCT' as const,
      discountAmount: 10000,
      validDays: 14,
      isDaily: false,
    },
    {
      code: 'BARANG20K',
      title: 'Diskon Barang Rp20.000',
      description: 'Potongan harga barang Rp20.000 untuk satu pesanan. Berlaku 14 hari setelah ditukar.',
      scope: 'PRODUCT' as const,
      discountAmount: 20000,
      validDays: 14,
      isDaily: false,
    },
  ];
  for (const voucher of voucherDefinitions) {
    await prisma.voucherDefinition.upsert({
      where: { code: voucher.code },
      update: {
        title: voucher.title,
        description: voucher.description,
        scope: voucher.scope,
        discountAmount: voucher.discountAmount,
        validDays: voucher.validDays,
        isDaily: voucher.isDaily,
        isActive: true,
      },
      create: voucher,
    });
  }

  const legacyFashion = await prisma.category.findUnique({ where: { slug: 'fesyen' } });
  if (legacyFashion) {
    const fashionExists = await prisma.category.findUnique({ where: { slug: 'fashion' } });
    if (!fashionExists) {
      await prisma.category.update({ where: { slug: 'fesyen' }, data: { name: 'Fashion', slug: 'fashion' } });
    }
  }

  const [elektronik, fashion, rumahTangga] = await Promise.all([
    prisma.category.upsert({
      where: { slug: 'elektronik' },
      update: {},
      create: { name: 'Elektronik', slug: 'elektronik' },
    }),
    prisma.category.upsert({
      where: { slug: 'fashion' },
      update: {},
      create: { name: 'Fashion', slug: 'fashion' },
    }),
    prisma.category.upsert({
      where: { slug: 'rumah-tangga' },
      update: {},
      create: { name: 'Rumah Tangga', slug: 'rumah-tangga' },
    }),
  ]);

  const seedAssetsDir = join(process.cwd(), 'prisma', 'seed-assets');
  const uploadsDir = resolve(process.cwd(), process.env.UPLOAD_DIR?.trim() || 'uploads');
  await mkdir(uploadsDir, { recursive: true });
  for (const asset of await readdir(seedAssetsDir)) {
    if (asset === 'CREDITS.json') continue;
    await copyFile(join(seedAssetsDir, asset), join(uploadsDir, asset));
  }

  const categoryBySlug = new Map([
    ['elektronik', elektronik],
    ['fashion', fashion],
    ['rumah-tangga', rumahTangga],
  ]);
  const products = JSON.parse(
    await readFile(join(process.cwd(), 'prisma', 'seed-products.json'), 'utf8'),
  ) as Array<{
    sku: string;
    name: string;
    slug: string;
    description: string;
    price: number;
    stock: number;
    soldCount: number;
    category: string;
    imageFile: string;
    sellerEmail: string;
  }>;

  const seededProducts: Array<{
    id: string;
    name: string;
    category: string;
    soldCount: number;
    index: number;
  }> = [];

  for (const [index, product] of products.entries()) {
    const category = categoryBySlug.get(product.category);
    if (!category) {
      throw new Error(`Kategori seed tidak dikenal: ${product.category}`);
    }
    const owner = sellerByEmail.get(product.sellerEmail) ?? seller;
    const saved = await prisma.product.upsert({
      where: { sku: product.sku },
      update: {
        sellerId: owner.id,
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        soldCount: product.soldCount,
        categoryId: category.id,
        isActive: true,
      },
      create: {
        sku: product.sku,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: product.price,
        stock: product.stock,
        soldCount: product.soldCount,
        categoryId: category.id,
        sellerId: owner.id,
      },
    });
    const existingImage = await prisma.productImage.findFirst({
      where: { productId: saved.id, path: product.imageFile },
      select: { id: true },
    });
    if (!existingImage) {
      const imageCount = await prisma.productImage.count({ where: { productId: saved.id } });
      await prisma.productImage.create({
        data: { productId: saved.id, path: product.imageFile, alt: product.name, order: imageCount },
      });
    }
    seededProducts.push({
      id: saved.id,
      name: product.name,
      category: product.category,
      soldCount: product.soldCount,
      index,
    });
  }

  const seedReviews = JSON.parse(
    await readFile(join(process.cwd(), 'prisma', 'seed-reviews.json'), 'utf8'),
  ) as {
    reviewers: Array<{ email: string; name: string }>;
    comments: Record<string, Array<{ rating: number; text: string }>>;
  };
  const reviewerByEmail = new Map<string, { id: string }>();
  for (const reviewer of seedReviews.reviewers) {
    const user = await prisma.user.upsert({
      where: { email: reviewer.email },
      update: { name: reviewer.name },
      create: {
        email: reviewer.email,
        name: reviewer.name,
        passwordHash,
        role: Role.CUSTOMER,
      },
    });
    reviewerByEmail.set(user.email, user);
  }
  const reviewerEmails = [...reviewerByEmail.keys()];
  const reviewBaseDate = new Date();
  let seededReviewCount = 0;
  for (const product of seededProducts) {
    if (product.soldCount <= 1) continue;
    const maxTotal = product.soldCount - 1;
    const existingNonDummyCount = await prisma.review.count({
      where: { productId: product.id, customer: { email: { notIn: reviewerEmails } } },
    });
    const desiredDummyCount = Math.min(maxTotal, 3 + (product.index % 3));
    const dummyCount = Math.min(desiredDummyCount, maxTotal - existingNonDummyCount);
    if (dummyCount <= 0) continue;
    const templates = seedReviews.comments[product.category];
    if (!templates || templates.length === 0) {
      throw new Error(`Template ulasan seed tidak tersedia untuk kategori: ${product.category}`);
    }
    for (let j = 0; j < dummyCount; j += 1) {
      const reviewer = seedReviews.reviewers[(product.index * 2 + j) % seedReviews.reviewers.length];
      const customer = reviewerByEmail.get(reviewer.email);
      const template = templates[(product.index + j) % templates.length];
      if (!customer) continue;
      const comment = template.text
        .replaceAll('{product}', product.name)
        .replaceAll('{Product}', product.name.charAt(0).toUpperCase() + product.name.slice(1));
      const createdAt = new Date(
        reviewBaseDate.getTime() - (product.index * 2 + j * 3 + 1) * 24 * 60 * 60 * 1000,
      );
      await prisma.review.upsert({
        where: { productId_customerId: { productId: product.id, customerId: customer.id } },
        update: { rating: template.rating, comment, createdAt },
        create: {
          productId: product.id,
          customerId: customer.id,
          rating: template.rating,
          comment,
          createdAt,
        },
      });
      seededReviewCount += 1;
    }
  }

  console.log(
    `Seed selesai: 16 seller (1 utama + 15 dummy), 1 customer, ${reviewerEmails.length} reviewer dummy, 3 kategori, 50 produk bergambar tersebar, 5 voucher, ${seededReviewCount} ulasan dummy.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
