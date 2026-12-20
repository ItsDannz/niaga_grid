# Arsitektur Sistem — E-Commerce Dashboard

> **Riwayat Perubahan (M1 → M2 → M3 → M4 → M5 → M6):**
> - Fondasi M1 (versi library, skema Prisma penuh, modul auth, ADR-01 s.d. ADR-04, format error, CORS/CSRF) **dipertahankan tanpa perubahan**.
> - M2 **menambah** modul `categories`, `products`, `uploads` + ADR-05/06.
> - M3 **menambah** modul `cart`, `orders`, `mail` + ADR-07/08/09 (checkout atomik, `orderNumber`, email non-blocking).
> - M4 **memperluas** `orders` (order seller), **menambah** `inventory`, **memperluas** `mail` + ADR-10 s.d. ADR-13.
> - M5 **menambah** modul `dashboard` (read-only) + ADR-14/15.
> - **M6 (AKTIF)** **tidak menambah** modul/endpoint/migrasi/dependensi. M6 (a) menambah **satu guard rate-limit login** in-memory di `common/guards` (ADR-16) + dua env baru, (b) memperbarui metadata Swagger ke `1.0.0`/Milestone 6, dan (c) mempertegas daftar periksa hardening + deliverable README. Skema Prisma, kontrak endpoint M1–M5, dan seluruh ADR lama **tidak berubah**.

---

## 1. Stack Teknologi & Matriks Versi Terverifikasi

Seluruh nomor versi merujuk pada `.workflow/research.md` (diakses **2026-12-06**). Gunakan **exact version**; jangan memasang `latest` (khususnya `prisma@latest` = `8.0.0-rc.40`, `typescript@latest` = TS 7). **M6 tidak menambah dependensi baru**; rate limit memakai guard in-memory tanpa package tambahan (lihat ADR-16).

### 1.1 Runtime, Package Manager, & Layanan Lokal
| Komponen | Versi Terkunci | Catatan |
|---|---|---|
| **Node.js** | `26.14.0` (Node 26 LTS) | Memenuhi Nest CLI 12, Prisma 7, Next 16, Jest 30, Argon2, Multer, Nodemailer, Recharts. |
| **pnpm** | `12.26.0` | Dukung Node 26 + `allowBuilds`. |
| **TypeScript** | `6.0.3` | Kompatibel `@nestjs/schematics` 12, Swagger, ts-jest. Jangan TS 7. |
| **PostgreSQL** | `16` (`docker.io/library/postgres:16`) | Podman rootless `127.0.0.1:5432`. |
| **Mailpit** | `v1.34` (`docker.io/axllent/mailpit:v1.34`) | SMTP `127.0.0.1:1025`, Web UI `127.0.0.1:8025`. |

### 1.2 Backend (`backend/` — CommonJS)
| Paket | Versi | Peran |
|---|---|---|
| `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/testing` | `12.6.3` | Kerangka HTTP & pengujian. |
| `@nestjs/cli` | `12.0.15` | Build/dev. |
| `@nestjs/config` | `12.1.1` | Konfigurasi & validasi `.env`. |
| `@nestjs/swagger` | `12.1.3` | OpenAPI `/api/docs` (metadata diperbarui ke 1.0.0 di M6). |
| `@nestjs/jwt` | `12.0.5` | JWT. |
| `@nestjs/passport`, `passport`, `passport-jwt` | `12.0.2`, `0.7.0`, `4.0.1` | Strategi Bearer JWT. |
| `prisma`, `@prisma/client`, `@prisma/adapter-pg` | `7.10.1` | ORM, generator `prisma-client` (`moduleFormat = "cjs"`), adapter. |
| `pg` | `8.23.1` | Driver PostgreSQL. |
| `argon2` | `0.45.2` | Hash password Argon2id. |
| `class-validator`, `class-transformer` | `0.15.1`, `0.5.1` | DTO. |
| `cookie-parser`, `@types/cookie-parser` | `1.4.7`, `1.4.10` | Cookie `HttpOnly`. |
| `helmet` | `8.3.0` | Header keamanan (termasuk `nosniff` untuk upload). |
| `nodemailer` | `10.6.3` | SMTP ke Mailpit. |
| `multer`, `@types/multer` | `2.5.0` | Upload gambar. |
| `rxjs`, `reflect-metadata` | `7.8.2`, `0.2.2` | Peer inti NestJS. |
| `jest`, `@types/jest`, `ts-jest` | `30.5.2`, `30.0.0`, `29.4.15` | Pengujian. |
| `supertest`, `@types/supertest` | `7.3.2`, `7.2.1` | e2e. |
| `tsx` | `4.23.15` | `prisma.config.ts` & seed. |

> `@nestjs/schedule` (`12.0.4`) dan `@nestjs/throttler` **tidak diinstal**. Cron mingguan tetap opsional/tidak dikerjakan; rate limit memakai guard in-memory agar **tidak** menambah dependensi yang belum terverifikasi riset (lihat §9).

### 1.3 Frontend (`frontend/` — Next.js Pages Router)
| Paket | Versi | Peran |
|---|---|---|
| `next` | `16.5.0` | **Pages Router** (`src/pages/`), tanpa `app/`. |
| `react`, `react-dom` | `19.3.1` | UI inti. |
| `@tanstack/react-query` | `5.108.5` | Server state/cache/mutasi. |
| `tailwindcss`, `@tailwindcss/postcss` | `4.3.5` | Styling. |
| `shadcn` (CLI) | `4.24.1` | Komponen UI aksesibel. |
| `react-hook-form`, `@hookform/resolvers`, `zod` | `7.93.0`, `7.0.12`, `4.6.7` | Form & validasi. |
| `sonner` | `2.0.8` | Toast. |
| `recharts` | `3.11.3` | Grafik tren dashboard (aktif M5). |

---

## 2. Struktur Direktori Target (Penambahan M6 dicetak **tebal**)

```text
backend/
├── prisma/{migrations/, schema.prisma, seed.ts}   # idempoten; TIDAK ada migrasi baru M6
├── src/
│   ├── generated/prisma/                          # output generate (ignore git & coverage)
│   ├── config/{env.validation.ts, cors-origins.ts}  # + LOGIN_RATE_LIMIT_MAX/WINDOW di M6
│   ├── prisma/{prisma.module.ts, prisma.service.ts}
│   ├── common/
│   │   ├── decorators/  guards/  middleware/  filters/
│   │   └── guards/login-rate-limit.guard.ts       # M6 (baru): rate limit login in-memory
│   ├── health/ users/ auth/                       # M1
│   ├── categories/ products/ uploads/             # M2
│   ├── cart/                                      # M3
│   ├── orders/                                    # M3 + M4
│   ├── inventory/                                 # M4
│   ├── dashboard/                                 # M5 (read-only)
│   └── mail/                                      # M3 + M4
│   ├── app.module.ts                              # + LoginRateLimitGuard (auth) di M6
│   ├── app.setup.ts                               # metadata Swagger 1.0.0 (M6)
│   └── main.ts
├── test/
│   ├── auth.e2e-spec.ts                           # M1 + M6 (assert cookie flags, rate limit 429)
│   ├── security.e2e-spec.ts                       # M6 (opsional/pengelompokan): CORS/CSRF/helmet/no-secret
│   └── (products/uploads/cart/orders/seller-orders/inventory/dashboard e2e — regresi)
└── uploads/                                       # (M2, tetap)

frontend/src/                                       # TIDAK ADA perubahan fungsional di M6
```

**Catatan M6**: tidak ada file frontend baru; perubahan frontend terbatas pada (bila perlu) penyesuaian copy/aksesibilitas kecil dari temuan `[MINOR]` M5 — bukan fitur.

---

## 3. Komponen / Modul dan Tanggung Jawabnya

### 3.1 Penambahan M6 (hardening, non-fungsional)
- **`LoginRateLimitGuard`** (`common/guards/`, M6): guard in-memory fixed-window per kunci `IP + email`; diterapkan **hanya** pada `POST /api/auth/login` (dan `POST /api/auth/register`). Melewati batas → `HttpException 429` + header `Retry-After`. Konfigurasi: `LOGIN_RATE_LIMIT_MAX` (default `10`), `LOGIN_RATE_LIMIT_WINDOW_SECONDS` (default `900`). Data disimpan di `Map` dengan pembersihan berkala; reset saat restart server (diterima untuk aplikasi single-instance akademik — ADR-16).
- **`app.setup.ts`** (M6): metadata Swagger diperbarui (deskripsi "Milestone 6", `.setVersion('1.0.0')`); sisanya tidak berubah (CORS, helmet, pipe, filter, CSRF sudah ada sejak M1/M2).

### 3.2 Modul Backend M1–M5 (tidak berubah kontrak)
Auth (M1), categories/products/uploads (M2), cart/orders/mail (M3/M4), inventory (M4), dashboard read-only (M5). Semua kontrak endpoint & DTO dipertahankan; M6 hanya menambah lapisan proteksi pada endpoint auth.

### 3.3 Modul Frontend M1–M5 (tidak berubah)
Pages Router, `lib/api.ts`, `lib/auth.tsx`, feature folders, komponen dashboard (M5). M6 tidak menambah halaman/komponen.

---

## 4. Model Data & Relasi (Skema Prisma — tidak berubah di M6)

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

### 4.1 Aturan Data Penting (dipertahankan)
1. **Uang sebagai Integer (Rupiah utuh)** — semua field moneter `Int`; hasil agregasi integer. Alasan: float biner tidak merepresentasikan pecahan rupiah secara eksak dan rawan galat pembulatan; integer menjamin aritmetika deterministik untuk harga/`lineTotal`/revenue.
2. **Stok** dikurangi dalam transaksi saat checkout (conditional `updateMany where stock >= qty`) dan dikembalikan saat cancel — mencegah oversell.
3. **`orderNumber`** `ORD-YYYYMMDD-XXXXXX` unik dengan retry collision `P2002`; **SKU** auto-generate `KAT-SLUG-XXXX` unik.
4. **Low-stock threshold `10`** tunggal (ADR-12) dipakai ulang di dashboard dan inventory.
5. **Revenue seller** = Σ `OrderItem.lineTotal` item seller dari order **bukan `CANCELLED`** (ADR-14); breakdown status menyertakan kelima status (termasuk `CANCELLED`).
6. Index untuk kolom sering difilter/urut sudah ada: `OrderItem[sellerId]`, `Order[status, createdAt]`, `Order[customerId, createdAt]`, unique email/slug/sku/orderNumber, dll.

---

## 5. Spesifikasi Endpoint API

Global prefix `/api`. **M6 tidak menambah/mengubah path/method/field respons**; perubahan perilaku hanya berupa status `429` tambahan pada endpoint auth saat rate limit tercapai.

### 5.1 Ringkasan Seluruh Endpoint (final, semua milestone)

| Method | Path | Guard/Role | Ringkas |
|---|---|---|---|
| `GET` | `/api/health` | `@Public()` | Kesiapan server. |
| `POST` | `/api/auth/register` | `@Public()` + rate limit | Daftar akun (`CUSTOMER`/`SELLER`). |
| `POST` | `/api/auth/login` | `@Public()` + rate limit | Login (access di memori + refresh cookie). |
| `POST` | `/api/auth/refresh` | `@Public()` | Rotasi refresh (cookie). |
| `POST` | `/api/auth/logout` | `@Public()` | Revoke refresh + clear cookie. |
| `GET` | `/api/auth/me` | `JwtAuthGuard` | Profil pengguna login. |
| `GET` | `/api/categories` | `@Public()` | Daftar kategori. |
| `GET` | `/api/products` | `@Public()` | Katalog publik (search/filter/sort/pagination). |
| `GET` | `/api/products/:slug` | `@Public()` | Detail produk. |
| `GET` | `/api/seller/products` | `SELLER` | Produk milik seller. |
| `POST` | `/api/seller/products` | `SELLER` | Buat produk. |
| `GET/PATCH/DELETE` | `/api/seller/products/:id` | `SELLER` | Baca/edit/hapus produk sendiri. |
| `POST` | `/api/products/:id/images` | `SELLER` | Upload gambar (≤5, magic bytes). |
| `DELETE` | `/api/products/:id/images/:imageId` | `SELLER` | Hapus gambar. |
| `GET` | `/api/uploads/:filename` | `@Public()` | Penyajian file terkontrol. |
| `GET` | `/api/cart` | `CUSTOMER` | Lihat cart + total server. |
| `POST` | `/api/cart/items` | `CUSTOMER` | Tambah item. |
| `PATCH/DELETE` | `/api/cart/items/:id` | `CUSTOMER` | Ubah qty/hapus item. |
| `POST` | `/api/orders` | `CUSTOMER` | Checkout atomik dari cart. |
| `GET` | `/api/orders` | `CUSTOMER` | Riwayat order (filter status/tanggal). |
| `GET` | `/api/orders/:id` | `CUSTOMER` | Detail order miliknya. |
| `POST` | `/api/orders/:id/cancel` | `CUSTOMER` | Cancel `PENDING` (kembalikan stok). |
| `GET` | `/api/seller/orders` | `SELLER` | Order yang memuat produk seller. |
| `GET` | `/api/seller/orders/:id` | `SELLER` | Detail order seller. |
| `PATCH` | `/api/seller/orders/:id/status` | `SELLER` | Ubah status sesuai matriks. |
| `GET` | `/api/seller/inventory` | `SELLER` | List stok produk. |
| `PATCH` | `/api/seller/inventory/:id/stock` | `SELLER` | Update stok (tidak negatif). |
| `GET` | `/api/seller/dashboard` | `SELLER` | Ringkasan penjualan (M5). |
| `GET` | `/api/seller/dashboard/trend` | `SELLER` | Tren penjualan (M5). |

### 5.2 Perubahan Perilaku M6 pada Auth
- `POST /api/auth/login` & `/register`: menambah `429 Too Many Requests` (rate limit, `Retry-After`) selain `400`/`409`/`401` yang sudah ada. Kontrak respons sukses tidak berubah (tidak ada `passwordHash`/raw refresh di JSON; refresh hanya cookie).

### 5.3 Format Error Standar
`{ statusCode, message, error, path, timestamp }` untuk semua status termasuk `429` (error = `"Too Many Requests"`). Error tidak membocorkan stack trace/`passwordHash`/`tokenHash`.

---

## 6. Alur Utama (Sequence) & Alur Error

### 6.1 Alur Rate Limit Login (M6)
```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant G as LoginRateLimitGuard
    participant A as AuthService
    C->>G: POST /api/auth/login {email, password}
    G->>G: hitung kunci IP+email dalam jendela waktu
    alt melebihi batas
        G-->>C: 429 + Retry-After
    else di bawah batas
        G->>A: lanjutkan login
        A-->>C: 200/401 (sesuai kredensial)
    end
```

### 6.2 Alur Fungsional (dipertahankan M1–M5)
Auth (login/refresh/logout), checkout atomik, transisi status order (matriks `order-status.ts`), dashboard — semua alur tidak berubah. Rujuk `archive-m1..m5` bila perlu.

### 6.3 Alur Error Umum (Backend)
- `401` tanpa token; `403` role salah / non-owner / CSRF cross-site; `400` validasi/query liar/transisi invalid-input; `404` resource tidak ada; `409` konflik (unik/transisi status tidak valid); `413` upload oversize; `429` rate limit login. Semua dibungkus `AllExceptionsFilter`.

---

## 7. Keputusan Arsitektur (ADR)

### ADR-01 s.d. ADR-15 (dipertahankan dari M1–M5)
- **ADR-01**: Backend CommonJS + Prisma `moduleFormat = "cjs"`.
- **ADR-02**: Refresh token opaque 256-bit + SHA-256 + `familyId` (rotasi + reuse detection).
- **ADR-03**: Access token di memori, refresh token cookie `HttpOnly`.
- **ADR-04**: Proxy rewrite Next.js + CORS/CSRF allowlist.
- **ADR-05**: Upload gambar: magic bytes + disk lokal (`uploads/`) + penyajian terkontrol.
- **ADR-06**: SKU/slug deterministik + retry `P2002`.
- **ADR-07**: Checkout atomik dengan conditional stock update (`updateMany where stock >= qty`).
- **ADR-08**: Generasi `orderNumber` dengan retry collision.
- **ADR-09**: Email non-blocking & setelah commit.
- **ADR-10**: Order status global + isolasi item per seller.
- **ADR-11**: Matriks transisi status sebagai sumber kebenaran tunggal (`order-status.ts`).
- **ADR-12**: Low-stock alert sekali dengan flag `lowStockAlertSent`.
- **ADR-13**: Email status/order-baru/low-stock non-blocking.
- **ADR-14**: Definisi revenue & periode dashboard (pesanan `CANCELLED` dikecualikan; breakdown menyertakan semua status).
- **ADR-15**: Dua endpoint dashboard + agregasi di lapisan service (bucketing JS).

### ADR-16: Rate Limit Login dengan Guard In-Memory (M6)
- **Konteks**: brief M6 meminta "rate limit login" sebagai bagian audit keamanan; di brief utama ini "nilai tambah". Riset M1 **tidak** memverifikasi versi `@nestjs/throttler`, dan aturan proyek melarang mengarang nomor versi.
- **Keputusan**: implementasi **guard in-memory fixed-window** (`LoginRateLimitGuard`) tanpa dependensi baru, diterapkan hanya pada `POST /api/auth/login` dan `POST /api/auth/register`. Kunci = `IP + email` (fallback ke `IP` bila email belum tersedia). Batas default `LOGIN_RATE_LIMIT_MAX=10` per `LOGIN_RATE_LIMIT_WINDOW_SECONDS=900`. Respons `429` + `Retry-After`, format error seragam.
- **Konsekuensi**: nol dependensi baru (konsisten riset); mudah dijelaskan saat presentasi; state hilang saat restart dan tidak terdistribusi (diterima karena aplikasi single-instance akademik). Jika kelak butuh `@nestjs/throttler`, versinya wajib diverifikasi dulu.

---

## 8. Strategi Auth, Validasi, Migrasi, Email, dan Observability (final)

1. **Auth** (M1, dipertahankan + M6): Argon2id; JWT `HS256` `{ sub, email, role }`, `expiresIn: 15m`; refresh cookie `HttpOnly` `Path=/api/auth` `SameSite=Lax` `Secure` (prod). Urutan guard: global `JwtAuthGuard` (401) → `RolesGuard` (403); `LoginRateLimitGuard` (429) di endpoint auth. `@Public()` hanya untuk register/login/refresh/logout/health/docs/katalog publik/upload serve.
2. **Validasi**: `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })`; semua DTO `class-validator`; query whitelist (enum) di katalog/orders/inventory/trend.
3. **CSRF**: `CsrfMiddleware` (M1) menolak state-changing request dengan `Sec-Fetch-Site: cross-site` atau `Origin` tidak tepercaya (`403`).
4. **Migrasi & DB test**: `DATABASE_URL` vs `TEST_DATABASE_URL`; `migrate deploy` di `pretest:e2e`/`pretest:cov`; e2e `--runInBand`; `beforeEach` bersihkan/seed. **Tidak ada migrasi baru di M6.**
5. **Email**: `MailService` non-blocking & setelah commit; test memakai mock/spy; dev via Mailpit. Tidak berubah di M6.
6. **Observability & keamanan log**: `AllExceptionsFilter` mencatat `[method] url` + stack **hanya** untuk `>=500` di log server, **tidak pernah** di respons; tidak pernah log/ekspos `passwordHash`/`tokenHash`/email customer non-requestor.
7. **Upload**: magic bytes (`sniffImageType`), nama acak + regex aman, penyajian `GET /api/uploads/:filename` + helmet `nosniff`, batas 5 MB/5 gambar, hapus file saat gambar/produk dihapus.

---

## 9. Risiko & Asumsi (Hasil Verifikasi Riset vs Lingkungan)

Dipertahankan M1–M5, ditambah M6:
1. **Kompilasi native `argon2` pada Node 26 + pnpm 12** (M1) — sudah terbukti PASS di M1–M5.
2. **Ketersediaan versi registry** (M1).
3. **`shadcn` pada Pages Router** (M1) — tanpa `app/`.
4. **CSRF untuk Supertest** (M1) — request non-browser diizinkan (desain).
5. **Penyimpanan upload e2e** (M2).
6. **Anti path traversal `GET /api/uploads/:filename`** (M2).
7. **Konkurensi checkout** (M3) — conditional `updateMany` + retry `P2034`.
8. **Email di test** (M3/M4) — `MailService` di-mock/spy.
9. **Model status order global** (M4).
10. **Ambang low-stock tunggal** (M4).
11. **Waktu server vs timezone** (M5) — periode dashboard memakai waktu server (WIB/UTC+7).
12. **`research.md` tidak di-regenerasi untuk M6** (aturan hemat biaya); seluruh versi mengikuti riset M1 (2026-12-06). M6 **tidak menambah dependensi**, sehingga tidak ada klaim versi baru yang perlu diverifikasi.
13. **Rate limit in-memory** (M6) — tidak terdistribusi & hilang saat restart; diterima untuk single-instance akademik. `@nestjs/throttler` **tidak diverifikasi risetnya**, jadi dihindari (ADR-16).
14. **Seed tanpa order** — seed M1 hanya membuat seller/customer/kategori/produk (tanpa order). Untuk verifikasi e2e M6, order dibuat lewat alur nyata (atau e2e membuat data sendiri). Perluasan seed dengan sample order diperbolehkan **bila** tetap idempoten (opsional, bukan syarat DoD).

---

## 10. Konfigurasi Environment (final)

`backend/.env.example` final (M6 menambah 2 var; `SMTP_HOST`/`SMTP_PORT` yang tersasar dihapus karena tidak divalidasi `env.validation.ts`):
```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/ecommerce_dev?schema=public
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/ecommerce_test?schema=public

# Auth
JWT_ACCESS_SECRET=dev_jwt_access_secret_minimum_32_characters_long
JWT_ACCESS_EXPIRES_IN=15m
REFRESH_TOKEN_TTL_DAYS=7

# CORS
CORS_ORIGIN=http://localhost:3001

# Rate limit login (M6)
LOGIN_RATE_LIMIT_MAX=10
LOGIN_RATE_LIMIT_WINDOW_SECONDS=900

# Upload
UPLOAD_DIR=uploads
MAX_UPLOAD_MB=5
MAX_IMAGES_PER_PRODUCT=5

# Email (Mailpit dev)
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
MAIL_FROM=no-reply@niagagrid.local
MAIL_FROM_NAME=NiagaGrid
```

`frontend/.env.example`:
```env
NEXT_PUBLIC_API_BASE_URL=/api
NEXT_PUBLIC_API_PROXY_TARGET=http://localhost:3000
```

`env.validation.ts` M6 menambah: `LOGIN_RATE_LIMIT_MAX` (`@IsInt @Min(1) @Max(1000)`, default `10`) dan `LOGIN_RATE_LIMIT_WINDOW_SECONDS` (`@IsInt @Min(1) @Max(86400)`, default `900`), keduanya `@IsOptional`.
