# Architecture Essentials — Milestone 6 (Wajib Dibaca Executor)

> **Fokus Eksekusi Saat Ini: Milestone 6 (Hardening, Coverage, Deliverable).**
> Seluruh fitur M1–M5 **sudah ada dan wajib dipertahankan**; jangan dirombak. M6 **bukan** fitur baru — kerjakan **hanya**:
> 1) hardening keamanan (rate limit login + verifikasi CORS/cookie/helmet/CSRF/upload/error), 2) rapikan pesan validasi & error, 3) lengkapi coverage ≥ 70% + seluruh skenario wajib, 4) `pnpm build` kedua sisi lulus, 5) dokumentasi deliverable (README + `.env.example` + skrip demo).
> **JANGAN** menambah endpoint/halaman/fitur baru, jangan cron mingguan (`@nestjs/schedule`), jangan dependensi baru. Satu-satunya penambahan perilaku: **rate limit login** (guard in-memory, ADR-16).

## 1. Stack Inti & Perintah Utama

- **Runtime**: Node `26.14.0`, `pnpm@12.26.0`, TypeScript `6.0.3`, Podman rootless (`postgres:16` di `:5432`, `axllent/mailpit:v1.34` di `:1025`/`:8025`).
- **Backend** (`backend/`, CommonJS, `:3000`): NestJS `12.6.3`, Prisma `7.10.1`, `@prisma/adapter-pg@7.10.1`, `pg@8.23.1`. **Tidak ada dependensi baru di M6.**
- **Frontend** (`frontend/`, Pages Router, `:3001`): `next@16.5.0` (**WAJIB Pages Router**, tanpa `app/`), `react@19.3.1`, `@tanstack/react-query@5.108.5`, `recharts@3.11.3`, `sonner@2.0.8`.

```bash
bash scripts/services-up.sh          # PostgreSQL + Mailpit
# Backend (dari backend/)
pnpm prisma generate && pnpm prisma migrate deploy && pnpm prisma db seed
pnpm build && pnpm test && pnpm test:e2e && pnpm test:cov
# Frontend (dari frontend/)
pnpm dev        # http://localhost:3001
pnpm build && pnpm lint
```

## 2. Batas Kepemilikan Direktori

| Agent | Milik | Larangan |
|---|---|---|
| **backend** | `backend/**`, `scripts/services-up.sh`, `scripts/services-down.sh`, `README.md`, `.gitignore` (root) | Dilarang edit `frontend/**` atau `docs/specs/**`. |
| **frontend** | `frontend/**` | Dilarang edit `backend/**`, `scripts/**`, `docs/specs/**`, `README.md` (root). |

## 3. Kontrak API Final (Global Prefix `/api`) — TIDAK BERUBAH di M6

M6 **tidak** mengubah path/method/field/status sukses. Hanya menambah `429` pada `POST /api/auth/login` & `/register` saat rate limit tercapai. Ringkasan endpoint final:

| Method | Path | Guard/Role | Error utama |
|---|---|---|---|
| `POST` | `/api/auth/register` | `@Public()` + rate limit | `400`, `409`, `429` |
| `POST` | `/api/auth/login` | `@Public()` + rate limit | `401`, `429` |
| `POST` | `/api/auth/refresh` | `@Public()` (cookie) | `401` |
| `POST` | `/api/auth/logout` | `@Public()` (cookie) | `200` |
| `GET` | `/api/auth/me` | `JwtAuthGuard` | `401` |
| `GET` | `/api/categories` | `@Public()` | `200` |
| `GET` | `/api/products` | `@Public()` | `200`, `400` |
| `GET` | `/api/products/:slug` | `@Public()` | `200`, `404` |
| `GET/POST` | `/api/seller/products` | `SELLER` | `401`, `403`, `400` |
| `GET/PATCH/DELETE` | `/api/seller/products/:id` | `SELLER` | `401`, `403`, `404` |
| `POST` | `/api/products/:id/images` | `SELLER` | `400`, `403`, `413` |
| `DELETE` | `/api/products/:id/images/:imageId` | `SELLER` | `404`, `403` |
| `GET` | `/api/uploads/:filename` | `@Public()` | `200`, `404` |
| `GET/POST` | `/api/cart`, `/api/cart/items` | `CUSTOMER` | `401`, `400` |
| `PATCH/DELETE` | `/api/cart/items/:id` | `CUSTOMER` | `401`, `404` |
| `POST/GET` | `/api/orders` | `CUSTOMER` | `401`, `400` |
| `GET` | `/api/orders/:id` | `CUSTOMER` | `403`, `404` |
| `POST` | `/api/orders/:id/cancel` | `CUSTOMER` | `409`, `403` |
| `GET` | `/api/seller/orders` (+`:id`) | `SELLER` | `401`, `403` |
| `PATCH` | `/api/seller/orders/:id/status` | `SELLER` | `409`, `403` |
| `GET` | `/api/seller/inventory` | `SELLER` | `401`, `403` |
| `PATCH` | `/api/seller/inventory/:id/stock` | `SELLER` | `400`, `403` |
| `GET` | `/api/seller/dashboard` (+`/trend`) | `SELLER` | `401`, `403`, `400` |

## 4. Tipe Bersama, Aturan Penamaan, & Semantik (dipertahankan)

- **`Role`**: `'CUSTOMER' | 'SELLER'`; **`OrderStatus`**: `'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'`.
- **Uang integer** (Rupiah utuh): semua field moneter `Int`; `revenue` = Σ `OrderItem.lineTotal` (item seller, order **bukan** `CANCELLED`).
- **Dashboard** (M5): `DashboardSummary` = `{ revenue, orderCount, topProducts, lowStockProducts, orderStatusBreakdown }`; `TrendPoint` = `{ bucket, revenue, orderCount }`; `TrendRange` = `'day'|'week'|'month'` (bucket `7/8/12`, celah `0`); `LOW_STOCK_THRESHOLD = 10`.
- **Format error global**: `{ statusCode, message, error, path, timestamp }` — untuk **semua** status termasuk `429`.

## 5. Aturan Error, Auth, & Hardening (M6)

1. **Auth & cookie**: JWT `15m` di memori; refresh cookie `HttpOnly`, `SameSite=Lax`, `Path=/api/auth`, tanpa `Domain`, `Secure` hanya production. `JwtAuthGuard` (401) → `RolesGuard` (403) global.
2. **CORS**: `enableCors({ origin: resolveTrustedOrigins(), credentials: true })` — tanpa wildcard.
3. **Helmet**: `app.use(helmet())` (memberi `nosniff` untuk penyajian upload).
4. **CSRF** (`CsrfMiddleware`): state-changing + `Sec-Fetch-Site: cross-site`/Origin tak tepercaya → `403`.
5. **Rate limit login** (`LoginRateLimitGuard`, M6): kunci `IP+email`, fixed-window; default `LOGIN_RATE_LIMIT_MAX=10` per `LOGIN_RATE_LIMIT_WINDOW_SECONDS=900`; melewati → `429` + `Retry-After`. **Tanpa dependensi baru.**
6. **Validasi**: `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })`; query whitelist enum (`sort`, `range`, status, dll.); field tak dikenal → `400`.
7. **Upload**: magic bytes (`sniffImageType`), nama acak + regex `^[a-f0-9]+\.(jpeg|jpg|png|webp)$`, penyajian route terkontrol + `nosniff`, batas 5 MB (`413`) & 5 gambar (`400`), hapus file saat gambar/produk dihapus.
8. **Error tanpa bocor**: stack/`passwordHash`/`tokenHash` tidak pernah di respons; stack hanya di-log server untuk `>=500`.

## 6. Definisi Selesai (Definition of Done) per Sisi — Milestone 6

- **Backend Selesai Jika**:
  - `LoginRateLimitGuard` aktif di `POST /api/auth/login` & `/register`; unit test guard + e2e membuktikan `429` + `Retry-After` setelah melewati batas; env `LOGIN_RATE_LIMIT_MAX`/`LOGIN_RATE_LIMIT_WINDOW_SECONDS` tervalidasi di `env.validation.ts` + tercantum di `.env.example`.
  - CORS allowlist + `credentials` (tanpa wildcard), cookie flags benar (e2e assert `Set-Cookie`), helmet aktif, CSRF `403` untuk cross-site — semuanya terbukti lewat test/inspeksi.
  - Tidak ada secret di repo (`.env` ignore; `.env.example` placeholder; grep tidak menemukan secret nyata).
  - Error tidak membocorkan stack/`passwordHash`/`tokenHash`; format error seragam.
  - `pnpm build`, `test`, `test:e2e`, `test:cov` (≥ 70%, di luar `src/generated/**`) lulus 100%; seluruh skenario wajib brief §9 tercakup.
  - Swagger metadata `1.0.0`/Milestone 6; README lengkap (setup, env, migrate/seed, test, ERD mermaid, mapping user story → endpoint → file, trade-off, akun seed); `.workflow/execution-backend.md` ditulis.
- **Frontend Selesai Jika**:
  - Tidak ada perubahan fungsional; Pages Router (`pages/`), tanpa `app/`; seluruh halaman M1–M5 tetap berfungsi.
  - (Opsional) perbaiki temuan `[MINOR]` M5 bila menyentuh copy/aksesibilitas (mis. token warna status `CANCELLED`, judul empty-state repetitif) — tanpa mengubah arah visual `design.md`.
  - `pnpm build` dan `pnpm lint` lulus tanpa error; `.workflow/execution-frontend.md` ditulis.
- **Validator Selesai Jika**: seluruh AC `prd.md` §4 M6 terverifikasi PASS/FAIL + bukti; `STATUS` ditulis di `.workflow/review.md`; maksimal 2 putaran.
