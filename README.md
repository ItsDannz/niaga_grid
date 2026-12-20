# E-Commerce Dashboard

Monorepo aplikasi **E-Commerce Dashboard** (Advanced Level): backend **NestJS 12 + Prisma 7 + PostgreSQL 16**, frontend **Next.js 16 (Pages Router)**. Dokumentasi spesifikasi lengkap ada di `docs/specs/`.

Aplikasi menyediakan autentikasi end-to-end (access token + refresh rotation), katalog produk seller/customer, cart, checkout atomik, pengelolaan order & inventaris seller, email transaksional (Mailpit), dan dashboard penjualan. Milestone 6 menambahkan hardening keamanan (rate limit login, CORS/cookie/helmet/CSRF terverifikasi), coverage uji ≥ 70%, dan deliverable dokumentasi.

## Prasyarat

- **Node.js** 26.14.0 LTS (minimal 20.19)
- **pnpm** 12.26.0
- **Podman rootless** (PostgreSQL 16 dan Mailpit; tanpa Docker Compose)

## Infrastruktur Lokal

```bash
bash scripts/services-up.sh    # PostgreSQL 16 (:5432) + Mailpit (:1025/:8025)
bash scripts/services-down.sh  # hentikan container (--remove untuk menghapus)
```

Script idempoten dan membuat database `ecommerce_dev` serta `ecommerce_test` otomatis.

## Backend (`backend/`)

NestJS 12 (CommonJS) + Prisma 7 + PostgreSQL, berjalan di `http://localhost:3000`. Semua endpoint memakai prefix `/api`; dokumentasi Swagger di `http://localhost:3000/api/docs`.

```bash
cd backend
cp .env.example .env          # sesuaikan bila perlu
pnpm install                  # postinstall menjalankan prisma generate
pnpm prisma generate
pnpm prisma migrate deploy    # atau: pnpm prisma migrate dev
pnpm prisma db seed           # idempoten: 16 seller, 1 customer, 3 kategori, 50 produk bergambar, 5 voucher
pnpm build                    # kompilasi TypeScript
pnpm test                     # unit test
pnpm test:e2e                 # e2e terhadap ecommerce_test (pretest:e2e: migrate deploy)
pnpm test:cov                 # e2e + laporan coverage (ambang ≥ 70%)
pnpm start:dev                # mode pengembangan
```

### Akun Seed

| Peran | Email | Password |
|---|---|---|
| Seller utama | `seller@example.com` | `Password123` |
| Seller dummy 2–16 | `seller2@example.com` … `seller16@example.com` | `Password123` |
| Customer | `customer@example.com` | `Password123` |

15 seller dummy tambahan memiliki nama, alamat toko, kota/provinsi, dan 3–4 produk masing-masing (total 50 produk tersebar di 16 seller; lihat `backend/prisma/seed-sellers.json` dan `seed-products.json`).

### Environment Backend

Salin `backend/.env.example` ke `backend/.env`. Variabel utama:

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `3000` | Port HTTP. |
| `NODE_ENV` | `development` | `production` mengaktifkan cookie `Secure`. |
| `DATABASE_URL` | dev DB | Koneksi PostgreSQL pengembangan. |
| `TEST_DATABASE_URL` | test DB | Koneksi PostgreSQL untuk e2e. |
| `JWT_ACCESS_SECRET` | placeholder ≥ 32 char | Secret JWT (jangan commit nilai produksi). |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Masa berlaku access token. |
| `REFRESH_TOKEN_TTL_DAYS` | `7` | Masa berlaku refresh token. |
| `CORS_ORIGIN` | `http://localhost:3001` | Allowlist origin tambahan (dipisah koma). |
| `LOGIN_RATE_LIMIT_MAX` | `10` | Maks percobaan login/register per IP+email per jendela. |
| `LOGIN_RATE_LIMIT_WINDOW_SECONDS` | `900` | Panjang jendela rate limit (detik). |
| `UPLOAD_DIR` | `uploads` | Direktori penyimpanan gambar. |
| `MAX_UPLOAD_MB` | `5` | Batas ukuran satu file gambar. |
| `MAX_IMAGES_PER_PRODUCT` | `5` | Batas jumlah gambar per produk. |
| `MAIL_HOST` / `MAIL_PORT` | `127.0.0.1` / `1025` | SMTP Mailpit. |
| `MAIL_FROM` / `MAIL_FROM_NAME` | `no-reply@niagagrid.local` / `NiagaGrid` | Identitas pengirim email. |

`.env` di-ignore git; hanya `.env.example` (placeholder) yang di-commit.

### Hardening Keamanan (M6)

- **Rate limit login**: `LoginRateLimitGuard` in-memory fixed-window per `IP+email` pada `POST /api/auth/login` dan `/register`; melewati batas → `429` + header `Retry-After` (tanpa dependensi baru, ADR-16). State hilang saat restart dan tidak terdistribusi — diterima untuk aplikasi single-instance.
- **CORS**: allowlist eksplisit (`resolveTrustedOrigins()`) + `credentials: true`, tanpa wildcard.
- **Cookie refresh**: `HttpOnly`, `SameSite=Lax`, `Path=/api/auth`, tanpa `Domain`, `Secure` hanya di production.
- **Helmet**: header keamanan (termasuk `X-Content-Type-Options: nosniff`) untuk semua respons, termasuk penyajian upload.
- **CSRF**: `CsrfMiddleware` menolak request state-changing lintas situs (`403`).
- **Validasi**: `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`); query memakai whitelist enum.
- **Upload**: validasi magic bytes, nama file acak + regex aman (anti path traversal), batas 5 MB/5 gambar, penyajian lewat route terkontrol.
- **Error**: format seragam `{ statusCode, message, error, path, timestamp }`; stack hanya di-log server untuk `>=500`, tidak pernah di respons maupun `passwordHash`/`tokenHash`.

### Email (Mailpit)

Email konfirmasi order, perubahan status, order baru (seller), dan low-stock dikirim non-blocking setelah commit. Lihat kotak masuk di `http://localhost:8025`. Kegagalan email tidak menggagalkan transaksi.

## Frontend (`frontend/`)

Next.js 16 (Pages Router) + Tailwind CSS 4, berjalan di `http://localhost:3001`. Request `/api/*` di-rewrite ke backend `:3000`.

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev                      # http://localhost:3001
pnpm build && pnpm lint
```

`frontend/.env.example`:

```env
NEXT_PUBLIC_API_BASE_URL=/api
NEXT_PUBLIC_API_PROXY_TARGET=http://localhost:3000
```

## ERD (Skema Prisma)

```mermaid
erDiagram
    User ||--o{ RefreshToken : "memiliki"
    User ||--o{ Product : "menjual (SELLER)"
    User ||--o{ Order : "memesan (CUSTOMER)"
    Category ||--o{ Product : "mengelompokkan"
    Product ||--o{ ProductImage : "memiliki"
    User ||--o{ Cart : "memiliki (CUSTOMER)"
    Cart ||--o{ CartItem : "memuat"
    Product ||--o{ CartItem : "tercatat di"
    Order ||--o{ OrderItem : "memuat"
    Product ||--o{ OrderItem : "tercatat di"
    User ||--o{ OrderItem : "menjual (sellerId)"
```

Uang disimpan sebagai integer Rupiah utuh. Stok dikurangi dalam transaksi checkout (conditional update) dan dikembalikan saat cancel. Revenue seller = Σ `OrderItem.lineTotal` untuk order yang bukan `CANCELLED`.

## Mapping User Story → Endpoint → File Kunci

| User Story | Endpoint Utama | File Kunci |
|---|---|---|
| **Fondasi** — Autentikasi, refresh rotation, RBAC | `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `GET /api/auth/me` | `backend/src/auth/auth.service.ts`, `backend/src/common/guards/*`, `backend/src/common/middleware/csrf.middleware.ts`, `frontend/src/lib/api.ts`, `frontend/src/lib/auth.tsx` |
| **US-1** — Seller CRUD produk + upload gambar | `GET/POST /api/seller/products`, `GET/PATCH/DELETE /api/seller/products/:id`, `POST /api/products/:id/images`, `DELETE /api/products/:id/images/:imageId` | `backend/src/products/*`, `backend/src/uploads/*`, `frontend/src/features/products/`, `frontend/src/pages/seller/products/*` |
| **US-2** — Katalog browse/search/filter/sort/pagination | `GET /api/categories`, `GET /api/products`, `GET /api/products/:slug` | `backend/src/products/dto/query-products.dto.ts`, `backend/src/products/products.service.ts`, `frontend/src/pages/catalog.tsx`, `frontend/src/features/products/queries.ts` |
| **US-3** — Customer mengelola cart | `GET/POST /api/cart`, `/api/cart/items`, `PATCH/DELETE /api/cart/items/:id` | `backend/src/cart/cart.service.ts`, `frontend/src/features/cart/`, `frontend/src/pages/cart.tsx` |
| **US-4** — Checkout / place order | `POST /api/orders` | `backend/src/orders/orders.service.ts` (`$transaction`), `frontend/src/pages/checkout.tsx` |
| **US-5** — Seller mengelola order | `GET /api/seller/orders` (+`:id`), `PATCH /api/seller/orders/:id/status` | `backend/src/orders/seller-orders.controller.ts`, `backend/src/orders/orders.service.ts`, `frontend/src/pages/seller/orders/*` |
| **US-6** — Customer melihat riwayat order | `GET /api/orders`, `GET /api/orders/:id` | `backend/src/orders/orders.controller.ts`, `frontend/src/pages/orders/*` |
| **US-7** — Dashboard penjualan | `GET /api/seller/dashboard`, `GET /api/seller/dashboard/trend` | `backend/src/dashboard/*`, `backend/src/dashboard/period.ts`, `frontend/src/features/dashboard/`, `frontend/src/pages/seller/dashboard.tsx` |
| **US-8** — Inventory & low-stock alert | `GET /api/seller/inventory`, `PATCH /api/seller/inventory/:id/stock` | `backend/src/inventory/*`, `backend/src/mail/*`, `frontend/src/pages/seller/inventory.tsx` |
| **US-9** — Cancel order (stok kembali) | `POST /api/orders/:id/cancel` | `backend/src/orders/orders.service.ts` |
| **US-10** — Email status/order-baru/low-stock | dipicu oleh endpoint order/inventory | `backend/src/mail/mail.service.ts`, `backend/src/mail/mail.templates.ts` |
| **M6** — Hardening | `POST /api/auth/login` & `/register` (+`429`) | `backend/src/common/guards/login-rate-limit.guard.ts`, `backend/src/app.setup.ts`, `backend/src/common/filters/all-exceptions.filter.ts` |

## Trade-off Keputusan Teknis

1. **Penyimpanan JWT** — Access token disimpan di memori (React state), bukan `localStorage`, sehingga tidak dapat dibaca skrip XSS yang persisten. Konsekuensinya sesi hilang saat reload dan dipulihkan lewat refresh token di cookie `HttpOnly` (rotasi + reuse detection). Alternatif `localStorage` lebih mudah tetapi rentan XSS.
2. **Upload gambar** — Disimpan di disk lokal (`backend/uploads/`) dengan nama acak + validasi magic bytes dan disajikan lewat route terkontrol. Sederhana dan cukup untuk single-instance; alternatif object storage (S3) lebih tahan skala tetapi menambah dependensi/konfigurasi.
3. **Prisma vs TypeORM** — Prisma memberi type-safety hasil generate, migrasi deklaratif, dan API transaksi yang jelas (`$transaction`), cocok untuk aturan stok atomik. TypeORM lebih dekat ke pola repository/decorator klasik tetapi type-safety dan migrasinya lebih rawan drift.
4. **Next.js Pages Router vs App Router** — Pages Router dipilih karena struktur route sederhana (`src/pages/`), tanpa kompleksitas Server Components/streaming, dan sesuai kebutuhan aplikasi dashboard client-heavy. App Router lebih modern untuk SSR/RSC tetapi menambah beban konseptual yang tidak dibutuhkan proyek ini.

## Struktur Utama

```
backend/    API NestJS + Prisma (schema, migrasi, seed, test unit & e2e)
frontend/   Aplikasi Next.js Pages Router
scripts/    Pengelolaan container Podman (services-up/down)
docs/       Spesifikasi proyek (arsitektur, PRD, SOP, desain)
.workflow/  Rencana, log eksekusi, dan review antar-agent
```

## Catatan Video Demo

`youtube.link` **diisi manual** setelah video demo diunggah (unlisted). Jangan mengisi placeholder palsu di repositori. Skrip demo per user story dan file kode yang dijelaskan tersedia di `docs/specs/prd.md` §5.

## Deploy (Vercel + Render + Neon)

Panduan langkah demi langkah ada di [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md): frontend Next.js dan backend NestJS (serverless, `backend/vercel.json`) di Vercel, serta PostgreSQL di Neon — tanpa perlu kartu kredit. Alternatif backend di Render tersedia lewat [`render.yaml`](render.yaml).
