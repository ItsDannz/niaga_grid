import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { resolveTrustedOrigins } from './config/cors-origins.js';

export function setupApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.use(helmet());
  app.enableCors({
    origin: resolveTrustedOrigins(),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  setupSwagger(app);
}

function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('E-Commerce Dashboard API')
    .setDescription('API E-Commerce Dashboard — Milestone 6: Hardening, Coverage, dan Deliverable.')
    .setVersion('1.0.0')
    .addTag('health', 'Pemeriksaan kesiapan server')
    .addTag('auth', 'Autentikasi & sesi')
    .addTag('categories', 'Kategori produk')
    .addTag('products', 'Katalog & CRUD produk seller')
    .addTag('uploads', 'Unggah dan penyajian gambar produk')
    .addTag('cart', 'Keranjang customer')
    .addTag('orders', 'Checkout, riwayat, dan pembatalan order customer')
    .addTag('seller-orders', 'Order masuk & perubahan status oleh seller')
    .addTag('seller-inventory', 'Stok produk & low-stock seller')
    .addTag('seller-dashboard', 'Ringkasan & tren penjualan seller')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
}
