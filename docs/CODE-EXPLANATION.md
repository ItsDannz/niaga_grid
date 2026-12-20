# Penjelasan Lengkap Source Code & Alur Setiap File — NiagaGrid

Dokumen ini menjelaskan **seluruh file source code** proyek NiagaGrid (backend,
frontend, Prisma, seed, dan konfigurasi) beserta **alur kerja tiap file**:
dari request masuk, pemrosesan, sampai response atau tampilan UI.

Cakupan:
- **Backend** — semua file di `backend/src/**` (kecuali kode generate Prisma
  `src/generated/**`), `backend/prisma/schema.prisma`, `seed.ts`, JSON seed,
  migrasi, `backend/test/**`.
- **Frontend** — semua file di `frontend/src/**` (komponen, fitur, halaman,
  lib, style), konfigurasi Next/Jest/ESLint.
- **Root/scripts** — `package.json`, `next.config.ts`, script layanan Podman,
  dan file konfigurasi pendukung.
- **Test** — daftar seluruh suite dan apa yang diuji.

Cara membaca: pahami dulu bagian **Arsitektur & Alur Besar** di bawah, lalu
gunakan tabel per modul sebagai referensi. Setiap entri berisi **Peran** dan
**Alur** file tersebut.

---

## 1. Gambaran Arsitektur

```text
Browser (Next.js :3001)
  │  fetch /api/... (rewrites Next.js)  ──▶  NestJS :3000 /api/...
  │                                             │
  │                                       Controller (HTTP, DTO)
  │                                             │
  │                                       Service (aturan bisnis, transaksi)
  │                                             │
  │                                       Prisma ORM ──▶ PostgreSQL 16
  │                                             │
  │                                             ├─▶ Upload disk (backend/uploads)
  │                                             └─▶ Nodemailer ──▶ Mailpit (dev)
  ▼
React halaman + komponen
  ├─ TanStack Query (server state: cache, refetch, invalidasi)
  ├─ React Hook Form + Zod (form & validasi klien)
  └─ lib/api.ts (access token di memori, auto refresh, credentials)
```

### 1.1 Layer Backend

| Lapisan | Tanggung jawab | Contoh |
|---|---|---|
| **main / app.setup / app.module** | Bootstrap, konfigurasi global, registrasi modul & guard | `main.ts`, `app.setup.ts`, `app.module.ts` |
| **Controller** | Menerima request, membaca parameter/user, memanggil service, mengatur cookie/status | `orders.controller.ts`, `auth.controller.ts` |
| **DTO + ValidationPipe** | Validasi & transformasi input di batas HTTP (`whitelist`, `forbidNonWhitelisted`, `transform`) | `create-order.dto.ts`, `query-products.dto.ts` |
| **Guard / Middleware / Decorator** | Autentikasi, RBAC, rate limit, CSRF, penanda route publik | `jwt-auth.guard.ts`, `roles.guard.ts`, `csrf.middleware.ts` |
| **Service** | Aturan bisnis, kepemilikan resource, transaksi database, pemanggilan mail/upload | `orders.service.ts`, `products.service.ts` |
| **Mapper** | Mengubah entitas Prisma menjadi bentuk response yang aman & konsisten | `order.mapper.ts`, `user.mapper.ts` |
| **Prisma** | Akses database, relasi, transaksi, agregasi | `prisma.service.ts`, `schema.prisma` |
| **Filter** | Menyeragamkan format error & menyembunyikan detail internal | `all-exceptions.filter.ts` |

### 1.2 Alur Besar Request Backend

1. Request masuk → middleware global (`cookieParser`, `helmet`, CORS, CSRF).
2. `JwtAuthGuard` global memeriksa token kecuali route `@Public()`.
   Token diverifikasi oleh `JwtStrategy` → user ditempel ke `request.user`.
3. `RolesGuard` memeriksa `@Roles(...)` pada handler/class (401 bila belum
   login, 403 bila peran salah).
4. `ValidationPipe` mengubah & memvalidasi body/query/param sesuai DTO.
5. Controller memanggil service dengan `user.id`/`user.role` dari JWT.
6. Service menjalankan aturan bisnis, query Prisma/transaksi, memanggil
   service lain (mail, upload, shipping), lalu mengembalikan data.
7. Mapper mengubah data menjadi response (tanpa field sensitif).
8. Jika error → `AllExceptionsFilter` membentuk
   `{ statusCode, message, error, path, timestamp }`.

### 1.3 Alur Autentikasi (Login → Akses → Refresh → Logout)

```text
POST /api/auth/register ──▶ cek email unik → hash Argon2id → buat user
                            → access token (15m) + refresh token acak (7h)
                            → simpan sha256(refresh) di RefreshToken
                            → set cookie refresh_token (HttpOnly, SameSite=Lax,
                              Path=/api/auth) → respons user + accessToken

POST /api/auth/login ──▶ cari user by email
                         → jika tidak ada: verifikasi hash dummy (timing sama)
                         → verifikasi Argon2 → terbitkan token + cookie

Request terproteksi ──▶ Authorization: Bearer <accessToken>
                        → JwtStrategy.verify → req.user
                        → RolesGuard + service ownership check

POST /api/auth/refresh (cookie) ──▶ hash cookie → cari RefreshToken
    ├─ tidak ada / dicabut / kedaluwarsa → 401
    ├─ token bekas rotasi dipakai ulang → cabut semua token keluarga → 401
    └─ valid → rotasi (revoke lama, buat baru + cookie baru) → accessToken baru

POST /api/auth/logout ──▶ revoke refresh token di DB → hapus cookie
PATCH /api/auth/me → ubah nama/email
PATCH /api/auth/me/password → verifikasi sandi lama, hash baru, cabut refresh
                               token sesi lain, pertahankan sesi aktif
```

### 1.4 Alur Checkout

```text
Frontend /checkout
  ├─ isi alamat + peta (Leaflet; geocoding Geoapify/Nominatim)
  ├─ POST /api/shipping/estimate (kota)  ─▶ tarif per toko → ongkir & estimasi hari
  ├─ pilih voucher (opsional)           ─▶ diskon dibatasi ongkir/subtotal
  └─ POST /api/orders
         │  Service membuka transaksi Prisma
         ├─ ambil cart + item (harus tidak kosong)
         ├─ validasi ulang stok setiap produk
         ├─ hitung subtotal, ongkir per toko, diskon, total
         ├─ validasi & tandai voucher terpakai
         ├─ buat order (orderNumber ORD-YYYYMMDD-XXXXXX, status PENDING, UNPAID)
         ├─ buat order item (snapshot nama & harga)
         ├─ conditional update stok (-qty) & soldCount (+qty)
         ├─ kosongkan cart
         └─ commit → kirim email konfirmasi + notifikasi seller (best-effort)
```

### 1.5 Alur Status Order

```text
PENDING ──▶ PROCESSING ──▶ SHIPPED ──▶ DELIVERED
   │              │
   └──────────────┴──▶ CANCELLED
Aturan: customer hanya bisa cancel PENDING; seller bisa cancel PENDING/PROCESSING.
Cancel mengembalikan stok, mengurangi soldCount, mengembalikan voucher, kirim email.
Transisi di luar matriks → 409 Conflict.
Scheduler auto-cancel: order PENDING + UNPAID lebih dari 24 jam dibatalkan.
```

### 1.6 Alur Besar Frontend

```text
pages/_app.tsx
  └─ QueryClientProvider + AuthProvider + Toaster
       │
pages/<route>.tsx  ── memakai hook dari features/**
       │
       ├─ hook useQuery/useMutation (TanStack Query)
       │      └─ fungsi fetch di features/**/queries.ts
       │             └─ apiFetch() di lib/api.ts
       │                    ├─ Authorization Bearer accessToken (memori)
       │                    ├─ credentials: include
       │                    └─ 401 → refreshSession() → ulangi request
       │
       └─ komponen presentasi di components/** (props + state UI)
```

`AuthProvider` menyimpan `user`, `status`, dan `accessToken` di memori.
Saat aplikasi dimuat, ia mencoba memulihkan sesi lewat cookie refresh
(`POST /api/auth/refresh`), lalu memanggil `GET /api/auth/me`.

---

## 2. Peta Route Frontend

| Route | File halaman | Akses |
|---|---|---|
| `/` | `pages/index.tsx` | Publik |
| `/login` | `pages/login.tsx` | Guest |
| `/register` | `pages/register.tsx` | Guest |
| `/catalog` | `pages/catalog.tsx` | Publik |
| `/products/[slug]` | `pages/products/[slug].tsx` | Publik |
| `/sellers/[id]` | `pages/sellers/[id].tsx` | Publik |
| `/cart` | `pages/cart.tsx` | Customer |
| `/checkout` | `pages/checkout.tsx` | Customer |
| `/checkout/success` | `pages/checkout/success.tsx` | Customer |
| `/orders`, `/orders/[id]` | `pages/orders/*` | Customer |
| `/customer` | `pages/customer/index.tsx` | Customer |
| `/vouchers` | `pages/vouchers.tsx` | Customer |
| `/wishlist` | `pages/wishlist.tsx` | Customer |
| `/chat`, `/chat/[id]` | `pages/chat/*` | Customer |
| `/seller` | `pages/seller/index.tsx` | Seller |
| `/seller/dashboard` | `pages/seller/dashboard.tsx` | Seller |
| `/seller/products`, `/new`, `/edit` | `pages/seller/products/*` | Seller |
| `/seller/orders`, `/orders/[id]` | `pages/seller/orders/*` | Seller |
| `/seller/inventory` | `pages/seller/inventory.tsx` | Seller |

---

## 3. Peta Endpoint Backend (ringkas)

| Prefix | Method & path | Modul |
|---|---|---|
| `/api/health` | `GET` (publik) | Health |
| `/api/auth` | `POST register`, `POST login`, `POST refresh`, `POST logout`, `GET me`, `PATCH me`, `PATCH me/password`, `GET seller-check`, `GET customer-check` | Auth |
| `/api/categories` | `GET` (publik) | Categories |
| `/api/products` | `GET` (publik), `GET :slug` (publik), `POST`, `PATCH :id`, `DELETE :id` (seller) | Products |
| `/api/seller/products` | `GET`, `GET :id` (seller) | Products |
| `/api/products/:id/images` | `POST` (seller) | Uploads |
| `/api/products/:id/images/:imageId` | `DELETE` (seller) | Uploads |
| `/api/uploads/:filename` | `GET` (publik, file terkontrol) | Uploads |
| `/api/seller/profile` | `GET`, `PATCH`, `POST avatar` (seller) | Users |
| `/api/cart` | `GET`, `POST items`, `PATCH items/:itemId`, `DELETE items/:itemId` (customer) | Cart |
| `/api/orders` | `POST`, `GET`, `GET :id`, `PATCH :id/pay`, `PATCH :id/cancel` (customer) | Orders |
| `/api/seller/orders` | `GET`, `GET :id`, `PATCH :id/status` (seller) | Orders |
| `/api/seller/inventory` | `GET`, `PATCH :id/stock` (seller) | Inventory |
| `/api/seller/dashboard` | `GET`, `GET trend` (seller) | Dashboard |
| `/api/seller/reports` | `POST weekly-summary` (seller) | Reports |
| `/api/shipping` | `POST estimate` (customer) | Shipping |
| `/api/vouchers` | `GET`, `POST daily-claim`, `POST redeem` (customer) | Vouchers |
| `/api/wishlist` | `GET`, `POST :productId`, `DELETE :productId` (customer) | Wishlist |
| `/api/products/:slug/reviews` | `GET` (publik), `GET eligibility` (customer), `POST` (customer) | Reviews |
| `/api/sellers/:id` | `GET` (publik) | Sellers |
| `/api/chat` | `GET conversations`, `POST conversations`, `GET conversations/:id/messages`, `POST conversations/:id/messages` | Chat |

---

## 4. Backend — Entry, Konfigurasi, dan Common

### 4.1 File inti aplikasi

| File | Peran | Alur |
|---|---|---|
| `backend/src/main.ts` | Titik masuk aplikasi | `NestFactory.create(AppModule)` → `setupApp(app)` → baca `PORT` dari `ConfigService` → `app.listen(port)` → log URL API & Swagger. |
| `backend/src/app.setup.ts` | Konfigurasi global yang dipakai bersama `main.ts` dan test e2e | Memasang prefix `/api`, `cookieParser`, `helmet`, CORS (`origin: resolveTrustedOrigins()`, `credentials: true`), `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`), `AllExceptionsFilter`, dan Swagger di `/api/docs`. |
| `backend/src/app.module.ts` | Modul akar | Mengimpor `ConfigModule.forRoot` (validasi env) + seluruh modul domain; mendaftarkan `JwtAuthGuard` lalu `RolesGuard` sebagai `APP_GUARD` global; `configure()` memasang `CsrfMiddleware` untuk semua route. |
| `backend/src/health/health.module.ts` | Modul health | Mendaftarkan `HealthController`. |
| `backend/src/health/health.controller.ts` | Cek kesiapan | `GET /api/health` (publik): menjalankan query ringan ke Prisma/DB lalu mengembalikan status server. |

### 4.2 Common — decorator, guard, middleware, filter

| File | Peran | Alur |
|---|---|---|
| `backend/src/common/decorators/public.decorator.ts` | Menandai route publik | `@Public()` men-set metadata `IS_PUBLIC_KEY=true`; dibaca `JwtAuthGuard` untuk melewati verifikasi JWT. |
| `backend/src/common/decorators/roles.decorator.ts` | Menandai peran yang diizinkan | `@Roles(...roles)` men-set metadata `ROLES_KEY`; dibaca `RolesGuard` di level handler/class. |
| `backend/src/common/decorators/current-user.decorator.ts` | Mengambil user login di handler | `@CurrentUser()` membuat parameter decorator yang mengambil `request.user` (hasil `JwtStrategy`) sehingga controller tidak mengakses `req` mentah. |
| `backend/src/common/guards/jwt-auth.guard.ts` | Guard autentikasi global | Extends `AuthGuard('jwt')`; mengecek metadata `@Public()` lewat `Reflector`. Route publik dilewati, route lain menjalankan verifikasi JWT Passport. |
| `backend/src/common/guards/roles.guard.ts` | Guard otorisasi peran | Membaca `@Roles()` (handler menimpa class). Tanpa user → 401; peran tidak cocok → `false` sehingga Nest menghasilkan 403; tanpa metadata peran → lolos. |
| `backend/src/common/guards/login-rate-limit.guard.ts` | Rate limit login/register | Fixed-window in-memory dengan kunci `IP:email` (email dinormalisasi lowercase). Setiap request menaikkan hitungan; jika `>= LOGIN_RATE_LIMIT_MAX` dalam jendela waktu, set header `Retry-After` dan lempar 429. Prune entri kedaluwarsa saat jendela baru dibuka. |
| `backend/src/common/middleware/csrf.middleware.ts` | Perlindungan CSRF | Untuk method state-changing (`POST/PUT/PATCH/DELETE`): tolak 403 jika `Sec-Fetch-Site: cross-site` atau `Origin` ada tetapi tidak ada di daftar origin tepercaya. `GET/HEAD/OPTIONS` dilewati; klien non-browser tanpa Origin/Sec-Fetch-Site tetap diizinkan. |
| `backend/src/common/filters/all-exceptions.filter.ts` | Format error seragam | Menangkap semua exception: `HttpException` (pesan string/array dipertahankan), Prisma `P2002` → 409 Conflict, `P2025` → 404, lainnya → 500 dengan pesan generik; detail error dicatat di log server; respons `{statusCode, message, error, path, timestamp}`. |
| `backend/src/common/cookies.ts` | Opsi cookie refresh token | Konstanta nama `refresh_token`, opsi set (`httpOnly`, `sameSite: 'lax'`, `secure` hanya production, `path: '/api/auth'`, `maxAge` 7 hari, tanpa `domain`), dan opsi clear (tanpa `maxAge`). |

### 4.3 Config dan Prisma

| File | Peran | Alur |
|---|---|---|
| `backend/src/config/env.validation.ts` | Validasi environment | `validateEnv()` memvalidasi variabel env dengan `class-validator` + `class-transformer`: tipe numerik dikonversi, default diterapkan, `JWT_ACCESS_SECRET` minimal 32 karakter, rentang `PORT`/rate limit, `NODE_ENV` yang dikenal, `DATABASE_URL` wajib. Gagal → aplikasi menolak start. |
| `backend/src/config/cors-origins.ts` | Daftar origin CORS | `resolveTrustedOrigins()` selalu memuat origin dev (`localhost:3001`, dll.), menambahkan isi `CORS_ORIGIN` yang dipisah koma, membuang kosong/duplikat. |
| `backend/src/prisma/prisma.module.ts` | Modul database global | Menyediakan `PrismaService` untuk seluruh modul. |
| `backend/src/prisma/prisma.service.ts` | Koneksi Prisma | Extends PrismaClient dengan adapter `@prisma/adapter-pg`; `onModuleInit` membuka koneksi, `onModuleDestroy` menutup koneksi saat shutdown. |

### 4.4 Auth

| File | Peran | Alur |
|---|---|---|
| `backend/src/auth/auth.module.ts` | Modul auth | Mendaftarkan controller, service, `JwtStrategy`, `JwtModule` (secret/expiry dari env), dan `LoginRateLimitGuard`. |
| `backend/src/auth/auth.controller.ts` | Endpoint `/api/auth` | `register`/`login` (public + rate limit guard) memanggil service lalu men-set cookie refresh + mengembalikan `{accessToken, user}`; `refresh` membaca cookie lalu memanggil service dan menulis cookie baru; `logout` revoke token + hapus cookie; `me`/`updateMe`/`changePassword` memakai `@CurrentUser()`; `seller-check`/`customer-check` untuk uji RBAC. |
| `backend/src/auth/auth.service.ts` | Inti autentikasi | `register`: cek email unik → hash Argon2id → buat user → terbitkan access + refresh. `login`: cari user; jika tidak ada verifikasi hash dummy (timing), jika ada verifikasi Argon2 → token. `refresh`: hash cookie → cari token; deteksi reuse (revoke keluarga token), cek kedaluwarsa, rotasi dalam transaksi (revoke lama, buat baru). `logout`: update `revokedAt`. `updateProfile`: validasi email unik. `changePassword`: verifikasi sandi lama, hash baru, cabut refresh token sesi lain. Helper `issueAccessToken`, `createRefreshToken`, `generateRefreshToken`, `hashToken`, `refreshTtlMs`, `getDummyHash`. |
| `backend/src/auth/strategies/jwt.strategy.ts` | Verifikasi JWT | `JwtStrategy` memvalidasi payload, memetakan `{sub, email, role}` ke `JwtAuthPayload` yang menjadi `request.user`. |
| `backend/src/auth/dto/login.dto.ts` | DTO login | `email` (IsEmail + lowercase/trim via transform), `password` wajib string. |
| `backend/src/auth/dto/register.dto.ts` | DTO register | `name` (trim, 2–100), `email` (unik divalidasi di service), `password` (minimal 8, huruf besar/kecil/angka), `role` enum `CUSTOMER`/`SELLER`. |
| `backend/src/auth/dto/update-account.dto.ts` | DTO akun | `UpdateAccountDto`: nama/email baru dengan validasi; `ChangePasswordDto`: `currentPassword`, `newPassword` (aturan kuat), `confirmPassword`/validasi kecocokan. |

### 4.5 Users (profil seller)

| File | Peran | Alur |
|---|---|---|
| `backend/src/users/users.module.ts` | Modul user | Mengimpor `UploadsModule`; mendaftarkan `UsersService` dan `SellerProfileController`. |
| `backend/src/users/users.service.ts` | Data user & profil toko | `findById`: ambil user. `getSellerProfile`: ambil field toko seller. `updateSellerProfile`: update `name`/`storeAddress`/`storeDescription`/`storeCity`/`storeProvince`. `updateSellerAvatar`: validasi file lewat `UploadsService.saveStandaloneImage`, hapus avatar lama, update kolom `avatar`. |
| `backend/src/users/seller-profile.controller.ts` | Endpoint `/api/seller/profile` | `GET`: profil seller login; `PATCH`: update profil; `POST avatar`: upload foto (`FileInterceptor`) → service → respons profil terbaru. Semua `@Roles(SELLER)`. |
| `backend/src/users/dto/seller-profile.dto.ts` | DTO profil toko | Validasi `name`, `storeAddress`, `storeDescription`, `storeCity`, `storeProvince` (string, panjang wajar; opsional sesuai form). |
| `backend/src/users/dto/user-public.dto.ts` | Bentuk aman user | Interface `UserPublicDto` berisi field publik (id, name, email, role, avatar, field toko bila ada) tanpa `passwordHash`. |
| `backend/src/users/mappers/user.mapper.ts` | Mapper user | `toUserPublic(user)` memilih field aman dari entitas Prisma → `UserPublicDto`. Dipakai auth & user lain agar hash password tidak pernah keluar. |

### 4.6 Categories

| File | Peran | Alur |
|---|---|---|
| `backend/src/categories/categories.module.ts` | Modul kategori | Mendaftarkan controller & service. |
| `backend/src/categories/categories.controller.ts` | `GET /api/categories` publik | Memanggil `CategoriesService.findAll()` lalu memetakan dengan `toCategoryDto`. |
| `backend/src/categories/categories.service.ts` | Query kategori | `findAll()` mengambil semua kategori dari Prisma (urut nama) dan memetakannya. |
| `backend/src/categories/category.mapper.ts` | Mapper kategori | `toCategoryDto` → `{id, name, slug}`. |
---

## 5. Backend — Products, Uploads, Cart

### 5.1 Products

| File | Peran | Alur |
|---|---|---|
| `products/products.module.ts` | Modul produk | Mengimpor `UploadsModule`; mendaftarkan `ProductsController`, `SellerProductsController`, `ProductsService`. |
| `products/products.controller.ts` | Route publik & seller | `ProductsController` (`/products`): `GET` publik daftar katalog, `GET :slug` publik detail, `POST`, `PATCH :id`, `DELETE :id` khusus seller. `SellerProductsController` (`/seller/products`): `GET` daftar produk milik seller dan `GET :id` detail untuk edit. Semua meneruskan `user.id` dari JWT ke service. |
| `products/products.service.ts` | Aturan bisnis produk | `listPublic(query)`: menyusun `where` (aktif, q, kategori, harga, stok) + sort whitelist → `paginate`. `findBySlug`: hanya produk aktif + relasi → mapper detail. `listSeller`/`findSellerProduct`: filter `sellerId`, cek kepemilikan (403) atau tidak ada (404). `create`: validasi kategori → buat slug/SKU unik (retry saat bentrok P2002) → simpan. `update`: cek kepemilikan → validasi kategori → regenerate slug bila nama berubah (retry unik). `remove`: cek kepemilikan → kumpulkan path gambar → hapus produk (cascade DB) → hapus file via `UploadsService`. Helper `buildWhere`, `paginate` (findMany + count dalam `$transaction`), `isUniqueViolation`. |
| `products/dto/create-product.dto.ts` | DTO buat produk | `name`, `description`, `price` (integer > 0), `stock` (integer ≥ 0), `categoryId`/kategori sesuai kontrak; validasi tipe & batas. |
| `products/dto/update-product.dto.ts` | DTO edit produk | Versi opsional (`PartialType`) dari field yang boleh diubah; validasi sama saat field dikirim. |
| `products/dto/query-products.dto.ts` | DTO query katalog | `q`, `category`, `minPrice`, `maxPrice`, `inStock` (transform boolean), `sort` enum `price_asc/price_desc/newest/popular`, `page ≥ 1`, `limit` 1–50; `QuerySellerProductsDto` untuk pencarian seller; validasi silang `minPrice ≤ maxPrice` di service. |
| `products/product-identity.ts` | Pembuat slug & SKU | `slugify(text)` → kebab-case; `randomSuffix()` → 4 hex acak; `buildSku(categoryCode, slug)` → `KAT-SLUG8-XXXX`. |
| `products/mappers/product.mapper.ts` | Mapper produk | `productSummaryInclude` (kategori, gambar utama, seller ringkas) & `productDetailInclude` (semua gambar, kategori, seller); `toProductSummary`/`toProductDetail` membentuk response konsisten (harga integer, gambar via `toProductImageDto`, info toko). |

### 5.2 Uploads

| File | Peran | Alur |
|---|---|---|
| `uploads/uploads.module.ts` | Modul upload | Mendaftarkan controller & service; mengekspor `UploadsService` untuk produk & user. |
| `uploads/uploads.controller.ts` | Route upload & penyajian | `POST /api/products/:id/images` (seller, `FileInterceptor('image', createImageMulterOptions())`): kirim file ke `addImage`. `DELETE /api/products/:id/images/:imageId` (seller). `GET /api/uploads/:filename` publik: validasi nama file lalu `resolvePublicFile`, kirim file dengan `Content-Type` sesuai ekstensi dan `X-Content-Type-Options: nosniff`. |
| `uploads/uploads.service.ts` | Logika file & gambar produk | `addImage`: cek pemilik produk, ukuran, jumlah gambar maks 5, magic bytes, lalu simpan file dengan nama acak + buat `ProductImage` (hapus file jika DB gagal). `saveStandaloneImage`: validasi & simpan file avatar. `deleteImage`: cek pemilik, hapus baris gambar, hapus file. `removeProductFiles(paths)`: hapus banyak file. `removeStoredFile`: hapus file tertentu. `resolvePublicFile`: tolak path traversal/nama tidak valid, pastikan file ada di folder upload. `assertProductOwner`: 404/403. Helper `removeFile`/`discardFile`. |
| `uploads/upload-options.ts` | Konfigurasi Multer | `uploadDir()` resolve folder uploads; `maxUploadBytes()` dari env `MAX_UPLOAD_MB`; `maxImagesPerProduct()`; `createImageMulterOptions()` disk storage dengan nama file acak dan filter tipe awal. |
| `uploads/magic-bytes.ts` | Deteksi tipe dari isi file | `sniffImageType(buffer)` memeriksa signature JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), WebP (`RIFF....WEBP`); `extensionFor(type)` mengembalikan ekstensi aman. |
| `uploads/product-image.mapper.ts` | Mapper gambar | `toProductImageDto(image)` → `{id, path, alt, order}`; URL publik dibentuk frontend lewat `/api/uploads/<path>`. |

### 5.3 Cart

| File | Peran | Alur |
|---|---|---|
| `cart/cart.module.ts` | Modul cart | Mendaftarkan controller & service. |
| `cart/cart.controller.ts` | Endpoint `/api/cart` (customer) | `GET` ambil cart; `POST items` tambah item; `PATCH items/:itemId` ubah qty; `DELETE items/:itemId` hapus item. `@Roles(CUSTOMER)` + `@CurrentUser()`. |
| `cart/cart.service.ts` | Aturan bisnis cart | `ensureCart`: upsert cart per customer. `getCart`: load cart lengkap + mapper. `addItem`: cari produk aktif (404/400), cek stok terhadap qty lama + baru, upsert `CartItem`. `updateItem`: cari item milik customer (404/403), cek stok, update qty. `removeItem`: cari item milik customer lalu hapus. `loadCart`: query cart dengan include produk+gambar → `toCartResponse`. |
| `cart/dto/add-cart-item.dto.ts` | DTO tambah item | `productId` (uuid/string) dan `qty` (integer ≥ 1). |
| `cart/dto/update-cart-item.dto.ts` | DTO ubah qty | `qty` integer ≥ 1. |
| `cart/mappers/cart.mapper.ts` | Mapper cart | `cartInclude` (item + produk + gambar), `toCartResponse`: membentuk item respons (harga & subtotal dihitung server) dan total cart. |

---

## 6. Backend — Orders, Shipping, Expiry

### 6.1 Orders

| File | Peran | Alur |
|---|---|---|
| `orders/orders.module.ts` | Modul order | Mengimpor `InventoryModule`, `MailModule`, `ShippingModule`; mendaftarkan `OrdersController`, `SellerOrdersController`, `OrdersService`, `OrderExpiryScheduler`. |
| `orders/orders.controller.ts` | Endpoint customer `/api/orders` | `POST` checkout; `GET` riwayat dengan filter/pagination; `GET :id` detail; `PATCH :id/pay` simulasi bayar; `PATCH :id/cancel` batalkan. Semua `@Roles(CUSTOMER)`, meneruskan `user.id` & email. |
| `orders/seller-orders.controller.ts` | Endpoint seller `/api/seller/orders` | `GET` daftar order yang memuat produk seller; `GET :id` detail; `PATCH :id/status` ubah status. `@Roles(SELLER)`. |
| `orders/orders.service.ts` | Inti checkout & order | `create`: buat nomor order lalu `checkout` dengan retry write-conflict. `checkout`: panggil `placeOrder` dalam `prisma.$transaction`; retry jika orderNumber bentrok; `placeOrder`: ambil cart + produk + toko, validasi cart kosong, validasi voucher (ada/aktif/belum dipakai/kedaluwarsa), hitung subtotal per toko, ongkir via `ShippingService.quoteGroups`, diskon dibatasi, total; buat order + item snapshot; conditional update stok (`updateMany` dengan syarat stok cukup, gagal → 400); update soldCount; tandai voucher terpakai; hapus cart item. Setelah commit: `sendMail` konfirmasi + `notifySellersOnNewOrder`. `list`: filter status/tanggal (validasi urutan), pagination + snapshot seller? (order customer). `findOne`: `findOwnedOrder` (404/403) → mapper detail. `pay`: tolak CANCELLED/PAID, set `paymentStatus=PAID`, `paidAt`. `cancel`: hanya PENDING (409), transaksi: conditional update status → kembalikan stok & kurangi soldCount → kembalikan voucher → email pembatalan. `expireUnpaidOrders(cutoff)`: ambil order PENDING+UNPAID lama, per order transaksi conditional update ke CANCELLED + restore stok/soldCount/voucher + email. `listSellerOrders`/`findSellerOrder`: batasi pada order yang memuat produk seller (relasi `items.some.product.sellerId`); 404/403. `updateStatus`: validasi kepemilikan, `isAllowedTransition` (409), transaksi conditional update status; jika ke CANCELLED kembalikan stok/soldCount/voucher; kirim email status. Helper `notifySellersOnNewOrder`, `retryWriteConflict`, `sendMail`. |
| `orders/order-status.ts` | Matriks transisi | `ALLOWED_TRANSITIONS` mendefinisikan target sah tiap status; `isAllowedTransition(from, to)`. |
| `orders/order-number.ts` | Nomor order | `generateOrderNumber()` → `ORD-YYYYMMDD-XXXXXX` (tanggal UTC + 6 karakter acak 0-9A-Z). |
| `orders/shipping-estimate.ts` | Estimasi hari kirim | `estimateShippingDays(origin, destination)`: kota sama → 1–2 hari; provinsi sama → 2–4; beda provinsi → 4–7. |
| `orders/order-expiry.scheduler.ts` | Auto-cancel order UNPAID | Saat `onModuleInit` (kecuali test/`ORDER_EXPIRY_ENABLED=false`) menjalankan `tick()` langsung lalu tiap 5 menit; `tick` menghitung cutoff = sekarang − `UNPAID_ORDER_EXPIRY_HOURS` (default 24 jam) dan memanggil `OrdersService.expireUnpaidOrders(cutoff)`. `onModuleDestroy` membersihkan timer. |
| `orders/dto/create-order.dto.ts` | DTO checkout | Data alamat wajib (`shippingName`, `shippingPhone`, `shippingAddress`, `shippingCity`, `shippingPostalCode`, koordinat opsional), `paymentMethod` enum `BANK_TRANSFER/QRIS/COD`, `userVoucherId` opsional, field provinsi/koordinat sesuai kontrak. |
| `orders/dto/query-orders.dto.ts` | DTO riwayat customer | `status` enum opsional, `startDate`/`endDate` (ISO date), `page`, `limit`; validasi format & rentang. |
| `orders/dto/query-seller-orders.dto.ts` | DTO order seller | `status` enum opsional + pagination. |
| `orders/dto/update-order-status.dto.ts` | DTO ubah status | `status` enum `OrderStatus` (target); validasi transisi dilakukan service. |
| `orders/mappers/order.mapper.ts` | Mapper order customer | `orderInclude` (items + produk/gambar), `toOrderItemResponse`, `toOrderSummary`, `toOrderDetail`: menyertakan rincian subtotal, ongkir, diskon, total, pembayaran, alamat, estimasi, koordinat, status; tidak membocorkan data internal. |
| `orders/mappers/seller-order.mapper.ts` | Mapper order seller | Membentuk ringkasan/detail order dari sudut pandang seller: hanya item milik seller, total relevan, data customer, alamat, status pembayaran. |

### 6.2 Shipping

| File | Peran | Alur |
|---|---|---|
| `shipping/shipping.module.ts` | Modul ongkir | Mendaftarkan controller & service; mengekspor `ShippingService` untuk orders. |
| `shipping/shipping.controller.ts` | `POST /api/shipping/estimate` (customer) | Menerima `destinationCity` & provinsi (DTO), memanggil `estimateCart(customerId, ...)`, mengembalikan subtotal, ongkir, total, estimasi hari, rincian per toko. |
| `shipping/shipping.service.ts` | Perhitungan ongkir | Konstanta `SHIPPING_RATES` (sekota 10.000, seprovinsi 18.000, beda provinsi 30.000). `estimateCart`: ambil cart customer + item + produk + seller, kelompompokkan per seller (`bySeller`), panggil `quoteGroups`. `quoteGroups`: untuk tiap toko hitung subtotal, estimasi hari (`estimateShippingDays`), tarif berdasarkan kategori jarak, total per toko; gabungkan menjadi `ShippingQuote`. |
| `shipping/dto/estimate-shipping.dto.ts` | DTO estimasi | `destinationCity` dan `destinationProvince` (wajib string). |

---

## 7. Backend — Inventory, Dashboard, Mail, Reports

### 7.1 Inventory

| File | Peran | Alur |
|---|---|---|
| `inventory/inventory.module.ts` | Modul inventory | Mengimpor `MailModule`; mendaftarkan controller & service. |
| `inventory/inventory.controller.ts` | Endpoint `/api/seller/inventory` | `GET` daftar produk seller dengan filter stok/pencarian/pagination; `PATCH :id/stock` ubah stok. `@Roles(SELLER)`. |
| `inventory/inventory.service.ts` | Stok & alert low-stock | `listInventory`: susun filter (q, status stok: habis/menipis/aman) + paginate. `updateStock`: cek produk (404) & pemilik (403), update `stock`; jika stok baru `< 10` dan belum ditandai → `notifyLowStock`; jika stok kembali `≥ 10` reset flag; panggil `notifyLowStock` untuk mengirim email sekali (updateMany bersyarat `lowStockAlertSent=false` agar tidak dobel) melalui `MailService.sendLowStockAlert`. Mengembalikan produk inventory terbaru. |
| `inventory/dto/query-inventory.dto.ts` | DTO filter inventory | `q`, `filter` enum `INVENTORY_FILTERS` (semua/habis/menipis/aman), `page`, `limit`. |
| `inventory/dto/update-stock.dto.ts` | DTO ubah stok | `stock` integer ≥ 0. |
| `inventory/mappers/inventory.mapper.ts` | Mapper inventory | `LOW_STOCK_THRESHOLD = 10`; `toInventoryProduct` menghitung status stok (`OUT`, `LOW`, `OK`) dan field untuk UI. |

### 7.2 Dashboard

| File | Peran | Alur |
|---|---|---|
| `dashboard/dashboard.module.ts` | Modul dashboard | Mendaftarkan controller & service. |
| `dashboard/dashboard.controller.ts` | Endpoint `/api/seller/dashboard` | `GET` ringkasan (`summary`), `GET trend?range=...` (`trend`); `@Roles(SELLER)`. |
| `dashboard/dashboard.service.ts` | Agregasi penjualan | `summary`: menghitung revenue & jumlah order untuk hari ini, minggu ini (mulai Senin), bulan ini lewat helper `revenueSince` (aggregate `lineTotal` order non-CANCELLED milik seller) dan `orderCountSince`; ambil `topProducts` (groupBy orderItem seller, urut qty/revenue, join nama produk) → Top 5; `lowStockProducts` (< 10); `orderStatusBreakdown` (groupBy status); mapper. `trend`: ambil orderItem dalam jendela range, bucket per hari/minggu/bulan memakai helper `period.ts` (`buildTrendBuckets`, `resolveBucketKey`), isi titik nol untuk bucket kosong. |
| `dashboard/period.ts` | Helper periode & bucket | `startOfToday`, `startOfWeek` (Senin), `startOfMonth`, `formatDay`, `formatMonth`, `buildDayBuckets`/`buildWeekBuckets`/`buildMonthBuckets`/`buildTrendBuckets`, `trendWindowStart`, `resolveBucketKey`; murni fungsi tanggal agar mudah diuji. |
| `dashboard/dto/query-trend.dto.ts` | DTO trend | `range` enum `TREND_RANGES` (7d/30d/12m dst.) dengan default. |
| `dashboard/mappers/dashboard.mapper.ts` | Tipe & mapper dashboard | Mendefinisikan `PeriodMetric`, `TopProduct`, `LowStockProduct`, `OrderStatusCount`, `DashboardSummary`, `TrendPoint/Response`; `ORDER_STATUSES`, `toLowStockProduct`, `toOrderStatusBreakdown`. |

### 7.3 Mail

| File | Peran | Alur |
|---|---|---|
| `mail/mail.module.ts` | Modul email | Menyediakan `MailService`; mengekspor ke modul orders/inventory/reports. |
| `mail/mail.service.ts` | Pengiriman email | Konfigurasi transporter Nodemailer dari env (host/port/from); pada `NODE_ENV=test` transport tidak dibuat (no-op). Method: `sendOrderConfirmation`, `sendOrderCancellation`, `sendOrderStatusUpdate`, `sendNewOrderToSeller`, `sendLowStockAlert`, `sendWeeklySalesSummary`. Setiap method memanggil template HTML lalu `sendMail` best-effort (try/catch, log error, tidak melempar). `onModuleDestroy` menutup transporter. |
| `mail/mail.templates.ts` | Template HTML | Fungsi template: `orderConfirmationTemplate`, `orderCancellationTemplate`, `orderStatusTemplate`, `sellerNewOrderTemplate`, `weeklySalesSummaryTemplate`, `lowStockAlertTemplate`; helper escape HTML untuk input user; menyusun subjek + HTML berisi ringkasan item, total, status, produk low-stock, Top 5, dsb. |

### 7.4 Reports

| File | Peran | Alur |
|---|---|---|
| `reports/reports.module.ts` | Modul laporan | Mengimpor `MailModule`; mendaftarkan controller, service, scheduler. |
| `reports/reports.controller.ts` | `POST /api/seller/reports/weekly-summary` | Seller memicu `sendWeeklySummaryToSeller(user.id)` untuk mengirim ringkasan ke emailnya sendiri. |
| `reports/reports.service.ts` | Ringkasan penjualan mingguan | `buildWeeklySummary(sellerId, now)`: tentukan rentang minggu berjalan, aggregate revenue & jumlah order (non-CANCELLED), groupBy item untuk Top 5, ambil produk stok < 10, bentuk `MailWeeklySummary`. `sendWeeklySummaryToSeller`: ambil seller lalu `MailService.sendWeeklySalesSummary`. `sendWeeklySummaries(now)`: ambil semua seller, bangun & kirim per seller (dengan try/catch per seller agar satu gagal tidak menghentikan semua), kembalikan jumlah terkirim. |
| `reports/reports.scheduler.ts` | Scheduler laporan | Saat `onModuleInit` (kecuali test/`WEEKLY_REPORT_ENABLED=false`) memeriksa tiap 10 menit apakah sekarang hari Senin pukul 08.00–08.19 WIB; `weeklyReportWeekKey` mencegah pengiriman ganda pada minggu yang sama; memanggil `sendWeeklySummaries`. `onModuleDestroy` membersihkan timer. |
---

## 8. Backend — Reviews, Sellers, Wishlist, Vouchers, Chat

### 8.1 Reviews

| File | Peran | Alur |
|---|---|---|
| `reviews/reviews.module.ts` | Modul ulasan | Mendaftarkan controller & service. |
| `reviews/reviews.controller.ts` | Endpoint `/api/products/:slug/reviews` | `GET` publik daftar ulasan + ringkasan rata-rata/count; `GET eligibility` (customer) mengecek apakah user boleh mengulas; `POST` (customer) membuat ulasan. |
| `reviews/reviews.service.ts` | Aturan ulasan | `listBySlug`: cari produk aktif (404) → `findMany` ulasan (join nama customer, urut terbaru, maks 50) + aggregate rata-rata/count → response. `eligibility`: cek orderItem dengan order customer berstatus `DELIVERED` untuk produk tsb dan cek ulasan yang sudah ada → `{hasPurchased, alreadyReviewed, canReview}`. `create`: validasi produk aktif, cek pembelian `DELIVERED` (403 jika belum), cek duplikat (409), simpan rating 1–5 + komentar → response. |
| `reviews/dto/create-review.dto.ts` | DTO ulasan | `rating` integer 1–5, `comment` string dengan batas panjang. |

### 8.2 Sellers

| File | Peran | Alur |
|---|---|---|
| `sellers/sellers.module.ts` | Modul toko publik | Mendaftarkan controller & service. |
| `sellers/sellers.controller.ts` | `GET /api/sellers/:id` publik | Memanggil `SellersService.findPublicStore(id)` → profil toko publik. |
| `sellers/sellers.service.ts` | Profil toko publik | `findPublicStore`: cari user `role=SELLER` (404 jika bukan/tidak ada), hitung jumlah produk aktif, total `soldCount`, rata-rata rating dari `Review` produk seller, kembalikan field toko (nama, avatar, alamat/kota/provinsi, deskripsi) + statistik. |

### 8.3 Wishlist

| File | Peran | Alur |
|---|---|---|
| `wishlist/wishlist.module.ts` | Modul favorit | Mendaftarkan controller & service. |
| `wishlist/wishlist.controller.ts` | `/api/wishlist` | `GET` daftar favorit customer, `POST :productId` tambah, `DELETE :productId` hapus. |
| `wishlist/wishlist.service.ts` | Favorit per customer | `list`: query `WishlistItem` milik user + produk (summary mapper) → `{data, productIds}`. `add`: verifikasi produk aktif ada (404), upsert item unik `(userId, productId)`, kembalikan daftar terbaru. `remove`: `deleteMany` item milik user+produk, kembalikan daftar terbaru. |

### 8.4 Vouchers

| File | Peran | Alur |
|---|---|---|
| `vouchers/vouchers.module.ts` | Modul voucher | Mendaftarkan controller & service. |
| `vouchers/vouchers.controller.ts` | `/api/vouchers` (customer) | `GET` kupon milik user + info kupon harian, `POST daily-claim` klaim kupon harian, `POST redeem` tukar kode. |
| `vouchers/vouchers.service.ts` | Kupon & validitas | Helper batas hari WIB (`dayBoundsWib`). `getMine`: ambil definisi kupon harian aktif + hitung apakah sudah diklaim hari ini (WIB) + daftar `UserVoucher` milik user dengan status (`AVAILABLE`, `USED`, `EXPIRED` dihitung dari `usedAt`/`expiresAt`); bentuk `VouchersResponse`. `claimDaily`: cari definisi `isDaily` aktif (404), cek jumlah klaim dalam hari WIB yang sama (409 jika sudah), buat `UserVoucher` berlaku sampai akhir hari → `getMine`. `redeem`: normalisasi kode uppercase, cari definisi aktif (404), tolak kupon harian (400), cek sudah pernah ditukar (409), buat `UserVoucher` dengan masa berlaku `validDays` → `getMine`. |
| `vouchers/dto/redeem-voucher.dto.ts` | DTO redeem | `code` string wajib (di-trim, uppercase di service). |

### 8.5 Chat

| File | Peran | Alur |
|---|---|---|
| `chat/chat.module.ts` | Modul chat | Mendaftarkan controller & service. |
| `chat/chat.controller.ts` | `/api/chat` | `GET conversations` daftar percakapan; `POST conversations` mulai percakapan (customer); `GET conversations/:id/messages` ambil pesan (menandai dibaca); `POST conversations/:id/messages` kirim pesan. Meneruskan user login sebagai peserta. |
| `chat/chat.service.ts` | Percakapan & pesan | `listConversations(userId)`: ambil percakapan di mana user adalah customer atau seller (`OR`), untuk tiap percakapan hitung pesan belum dibaca (`readAt null` dan pengirim bukan user ini) + last message + konteks produk + lawan bicara → `ConversationSummary[]` (urut aktivitas terbaru). `startConversation(customerId, dto)`: tolak chat diri sendiri, validasi seller ada & role SELLER, jika ada `productId` validasi produk ada dan milik seller tsb; cari percakapan unik `(customerId, sellerId, productId)`; jika ada update `updatedAt` dan kembalikan; jika belum buat baru. `getMessages(userId, id)`: cek peserta (404/403), tandai pesan dari pihak lain di percakapan ini `readAt=now`, ambil pesan urut waktu + info percakapan/produk → `ConversationDetail`. `sendMessage`: cek peserta, buat `Message` + update `updatedAt` percakapan dalam transaksi, kembalikan view pesan. Helper `findParticipantConversation`, `toSummary`, `toMessageView`. |
| `chat/dto/chat.dto.ts` | DTO chat | `CreateConversationDto` (`sellerId`, `productId?`, mungkin pesan awal) dan `SendMessageDto` (`body`/`content` wajib, panjang wajar). |

---

## 9. Database, Seed, dan Script

### 9.1 Prisma

| File | Peran | Alur |
|---|---|---|
| `backend/prisma/schema.prisma` | Skema database | Mendefinisikan enum (`Role`, `OrderStatus`, `PaymentMethod`, `PaymentStatus`, `VoucherScope`) dan model: `User` (auth + profil toko/avatar), `RefreshToken` (hash, expiry, revokedAt, family), `Category`, `Product` (SKU unik, slug, harga int, stok, soldCount, lowStockAlertSent), `ProductImage`, `Cart`, `CartItem` (unik cart+product), `Order` (orderNumber unik, status, paymentMethod/Status/paidAt, subtotal, shippingCost, discount, total, alamat + koordinat, voucherCode/Scope), `OrderItem` (snapshot nama/harga, sellerId, qty, lineTotal), `WishlistItem` (unik user+product), `Review` (unik product+customer, rating, comment), `VoucherDefinition`, `UserVoucher`, `Conversation`, `Message` (readAt). Index pada kolom filter/sort (produk aktif+soldCount, order customer+createdAt, dll). |
| `backend/prisma/migrations/*` | Riwayat migrasi SQL | `init` membuat skema awal; migrasi berikutnya menambah wishlist, alamat/pembayaran/ongkir, review, deskripsi toko, avatar, koordinat, shipping cost, voucher, scope voucher, chat. Dijalankan `prisma migrate deploy/dev`; `migration_lock.toml` menandai provider PostgreSQL. |
| `backend/prisma/seed.ts` | Seed idempoten | Hash password `Password123` sekali. Upsert seller utama (`seller@example.com`, field toko), lalu 15 seller dummy dari `seed-sellers.json`. Upsert customer utama. Upsert 5 definisi voucher (`GRATIS-ONGKIR`, `ONGKIR5K`, `ONGKIR10K`, `BARANG10K`, `BARANG20K`). Migrasi kategori lama `fesyen`→`fashion`. Upsert 3 kategori (Elektronik, Fashion, Rumah Tangga). Salin aset gambar dari `seed-assets/` ke `uploads/`. Baca `seed-products.json` → upsert 50 produk (pemilik sesuai `sellerEmail`, soldCount, stok) + buat `ProductImage` jika belum ada. Baca `seed-reviews.json` → upsert 10 reviewer dummy, lalu untuk tiap produk buat 3–5 ulasan dummy dengan tanggal tersebar, menghitung ulasan non-dummy yang sudah ada agar total selalu `< soldCount`. |
| `backend/prisma/seed-sellers.json` | Data 15 seller dummy | Nama, email (`seller2..16@example.com`), alamat, deskripsi, kota, provinsi; dibaca `seed.ts`. |
| `backend/prisma/seed-products.json` | Data 50 produk | SKU, nama, slug, deskripsi, harga, stok, `soldCount`, kategori, `imageFile`, `sellerEmail`; dibaca `seed.ts`. |
| `backend/prisma/seed-reviews.json` | Data ulasan dummy | 10 reviewer (email + nama) dan 10 template komentar per kategori (elektronik/fashion/rumah-tangga) berisi rating + teks dengan placeholder `{product}`; dibaca `seed.ts`. |
| `backend/prisma/seed-assets/` | Aset gambar seed | 50 file JPEG 800×600 untuk produk + `CREDITS.json` (sumber lisensi Wikimedia Commons). Disalin ke `backend/uploads/` oleh seed. |

### 9.2 Konfigurasi & skrip proyek

| File | Peran | Alur |
|---|---|---|
| `backend/package.json` | Manifest & skrip backend | Dependency NestJS/Prisma/dll.; skrip `build` (`nest build`), `start`, `start:dev`, `test` (unit), `test:e2e` (pre: migrate deploy), `test:cov` (coverage threshold 70% di `test/jest-e2e.json`), `prisma`. |
| `backend/test/jest-e2e.json` | Konfigurasi Jest e2e | Root `test/`, setup env test, `coverageThreshold` 70% untuk statements/branches/functions/lines, collectCoverageFrom `src/**` kecuali generated. |
| `backend/test/jest.setup.js` | Setup env test | Mengatur `NODE_ENV=test`, `TEST_DATABASE_URL`/`DATABASE_URL` test, secret dummy, menonaktifkan scheduler/email nyata agar test deterministik. |
| `backend/test/esm-to-cjs.transformer.js` | Transformer Jest | Mengubah modul ESM tertentu (dependensi) menjadi CJS agar bisa dijalankan Jest. |
| `backend/scripts` (bila ada) / `scripts/fetch-seed-product-photos.py` | Pengunduh foto seed | Skrip Python mengunduh foto objek dari Wikimedia Commons ke `prisma/seed-assets/`, mendukung `--only SKU1,SKU2` untuk retry; mencatat kredit lisensi. |
| `scripts/services-up.sh` | Menyalakan layanan | Cek Podman; buat/start container `fp-postgres` (PostgreSQL 16 :5432) dan `fp-mailpit` (Mailpit :1025/:8025); menunggu ready; membuat DB `ecommerce_dev` & `ecommerce_test` bila belum ada. |
| `scripts/services-down.sh` | Mematikan layanan | Stop container Podman (opsi `--remove` untuk menghapus container). |
| `.gitignore` | Aturan ignore git | Mengabaikan `node_modules`, build (`.next`, `dist`, `coverage`), `.env`, `backend/src/generated`, `backend/uploads`, `*.log`, dll. |
| `README.md` | Dokumentasi utama | Setup, env, migrate/seed, perintah test, ERD mermaid, mapping user story→endpoint→file, trade-off, akun seed, catatan video. |
| `docs/DEMO-VIDEO-SCRIPT.md` / `.pdf` | Naskah video | Panduan rekaman, narasi per segmen, penjelasan keputusan arsitektur, bank jawaban pertanyaan. |
| `docs/specs/*` | Spesifikasi proyek | PRD, arsitektur, arsitektur esensial, desain, panduan agen, skill. |

### 9.3 Backend — Daftar Test

**Unit test (`backend/src/**/*.spec.ts`)** dijalankan `pnpm test`:

| File | Yang diuji |
|---|---|
| `auth/dto/login.dto.spec.ts` | Validasi & normalisasi email login |
| `auth/dto/register.dto.spec.ts` | Validasi nama, email, kekuatan password, role |
| `common/cookies.spec.ts` | Atribut cookie refresh token & clear |
| `common/filters/all-exceptions.filter.spec.ts` | Format error seragam, P2002→409, P2025→404, 500 generik |
| `common/guards/jwt-auth.guard.spec.ts` | Route publik dilewati, route terlindungi memakai JWT |
| `common/guards/login-rate-limit.guard.spec.ts` | 429 + Retry-After, reset window, normalisasi email, pemisahan kunci |
| `common/guards/roles.guard.spec.ts` | 401 tanpa user, 403 role salah, metadata class/handler |
| `common/middleware/csrf.middleware.spec.ts` | GET lolos, POST cross-site ditolak, origin tepercaya lolos |
| `config/cors-origins.spec.ts` | Origin dev, tambahan env, dedup |
| `config/env.validation.spec.ts` | Konversi tipe, default, batas, secret pendek gagal |
| `dashboard/period.spec.ts` | Awal hari/minggu(Senin)/bulan, bucket & label periode |
| `mail/mail.service.spec.ts` | Tidak konek SMTP saat test, isi template, escape HTML |
| `orders/order-number.spec.ts` | Format tanggal UTC + suffix 6 karakter |
| `orders/order-status.spec.ts` | Matriks transisi sah & status terminal |
| `products/product-identity.spec.ts` | slugify, SKU, suffix acak |
| `uploads/magic-bytes.spec.ts` | Sniff JPEG/PNG/WebP, tolak non-gambar/buffer pendek |
| `users/mappers/user.mapper.spec.ts` | Mapper user tidak membocorkan hash |

**E2E test (`backend/test/*.e2e-spec.ts`)** memakai app nyata + database test:

| File | Cakupan |
|---|---|
| `auth.e2e-spec.ts` | Register/login/refresh/logout, cookie flags, reuse detection, RBAC, rate limit |
| `products.e2e-spec.ts` | CRUD seller, kepemilikan 403/404, katalog search/filter/sort/pagination |
| `uploads.e2e-spec.ts` | Upload 201, tanpa auth 401, non-image 400, >5MB 413, magic bytes, serving nosniff, hapus file |
| `cart.e2e-spec.ts` | Tambah/ubah/hapus cart, validasi stok, total server, akses customer lain |
| `orders.e2e-spec.ts` | Checkout atomik, stok kurang 400, cart kosong 400, riwayat/filter, detail 403/404, cancel restore stok, status invalid 409 |
| `checkout-extras.e2e-spec.ts` | Pembayaran simulasi, ongkir, koordinat, voucher saat checkout, estimasi |
| `seller-orders.e2e-spec.ts` | Order masuk seller, matriks status, email, kepemilikan |
| `inventory.e2e-spec.ts` | Update stok, validasi non-negatif, low-stock alert sekali |
| `dashboard.e2e-spec.ts` | Ringkasan metrik, tren per range, scope seller |
| `security.e2e-spec.ts` | Header helmet, CORS, CSRF, error format, tanpa stack/hash, query whitelist |
| `account.e2e-spec.ts` | Ubah nama/email, ubah password, cabut sesi lain |
| `wishlist.e2e-spec.ts` | Tambah/hapus/daftar favorit, unik per user |
| `reviews.e2e-spec.ts` | Ulasan hanya setelah DELIVERED, eligibilitas, duplikat 409 |
| `sellers.e2e-spec.ts` | Toko publik, statistik, profil seller, avatar |
| `vouchers.e2e-spec.ts` | Klaim harian WIB, redeem kode, status kupon, penggunaan saat order |
| `chat.e2e-spec.ts` | Percakapan, kirim pesan, readAt/unread, akses non-peserta 403 |
| `reports-expiry.e2e-spec.ts` | Ringkasan mingguan & auto-cancel order UNPAID (restore stok/soldCount/voucher) |
---

## 10. Frontend — Lib, Style, dan Provider

| File | Peran | Alur |
|---|---|---|
| `frontend/src/lib/api.ts` | HTTP client terpusat | Menyimpan `accessToken` di variabel modul (memori). `apiFetch(path, options)`: menambahkan header `Authorization` bila ada token, `Credentials: include`; jika respons 401 dan bukan endpoint auth, memanggil `refreshSession()` (single-flight promise agar tidak dobel refresh), lalu mengulang request sekali; error diubah menjadi `ApiError` berisi status/pesan. `setAccessToken`, `setSessionExpiredHandler`, `refreshSession` diekspor untuk `AuthProvider`. |
| `frontend/src/lib/auth.tsx` | Context autentikasi | `AuthProvider`: saat mount mencoba `refreshSession()`; jika berhasil memanggil `fetchMe()` → set `user` & `status='authenticated'`; gagal → `status='guest'`. Menyediakan `login`, `register`, `logout`, `updateUser` (memperbarui state setelah ubah profil). `useAuth()` mengembalikan konteks; memasang handler sesi kedaluwarsa. |
| `frontend/src/lib/query-client.ts` | Konfigurasi TanStack Query | `createQueryClient()` membuat instance dengan default `staleTime`, `retry` (tidak retry error 4xx), `refetchOnWindowFocus` sesuai kebutuhan. |
| `frontend/src/lib/cn.ts` | Penggabung kelas | `cn(...classes)` menyaring nilai falsy dan menggabungkan className. |
| `frontend/src/styles/globals.css` | Tema Tailwind 4 | Import Tailwind + token desain (warna kanvas/surface/ink/espresso, radius, font) dan utilitas dasar (focus ring, dsb.) yang dipakai seluruh komponen. |

---

## 11. Frontend — `features/**` (API hooks, tipe, skema, format)

Pola umum: `types.ts` mendefinisikan bentuk data API; `queries.ts` berisi `fetch*` (memanggil `apiFetch`), `*Keys` untuk cache key, dan hook `use*` (useQuery/useMutation + invalidasi); `schemas.ts` berisi Zod untuk form/query; `messages.ts` memetakan error API menjadi pesan UI; `format.ts` untuk format angka/tanggal.

### 11.1 Auth

| File | Peran | Alur |
|---|---|---|
| `features/auth/types.ts` | Tipe auth | `Role`, `UserPublic`, `AuthResponse`, input login/register, hasil role check. |
| `features/auth/schemas.ts` | Skema Zod | `PASSWORD_PATTERN`, `PASSWORD_RULE_MESSAGE`, `loginSchema`, `registerSchema` (nama, email, sandi kuat, role, konfirmasi) + tipe nilai/form. |
| `features/auth/paths.ts` | Path ruang kerja | `workspacePathFor(role)` → seller ke `/seller`, customer ke `/customer`. |
| `features/auth/messages.ts` | Pesan error auth | `loginErrorMessage`, `registerErrorMessage` memetakan status/pesan API ke kalimat ramah pengguna. |
| `features/auth/queries.ts` | Query auth | `authKeys`, `fetchMe` (`GET /auth/me`), `roleCheckPath`, `fetchRoleCheck`. |
| `features/auth/login-form.tsx` | Form login | React Hook Form + Zod (`loginSchema`); submit → `useAuth().login` → redirect ke workspace/asal; menampilkan error per field dan error server. |
| `features/auth/register-form.tsx` | Form register | RHF + Zod; memilih role, submit `register` → auto login/redirect; menampilkan aturan sandi & error API. |
| `features/auth/role-workspace.tsx` | Ruang kerja profil seller/customer | Menampilkan kartu identitas, ringkasan (customer: order/favorit/voucher/pesan; seller: profil toko + form), form profil, ubah sandi (customer), upload avatar & profil toko (seller) memakai hook `features/seller-profile`, `features/orders`, `features/wishlist`, `features/vouchers`, `features/chat`. Setelah mutasi → `updateUser`/invalidasi query. |

### 11.2 Cart

| File | Peran | Alur |
|---|---|---|
| `features/cart/types.ts` | Tipe cart | `CartItemProduct`, `CartItemResponse`, `CartResponse`. |
| `features/cart/schemas.ts` | Skema cart | `addCartItemSchema`, `updateCartItemSchema` (qty integer ≥ 1). |
| `features/cart/messages.ts` | Pesan cart | `CART_EMPTY_MESSAGE`, `cartErrorMessage`. |
| `features/cart/queries.ts` | Query/mutasi cart | `fetchCart`, `addCartItem`, `updateCartItem`, `removeCartItem`; hook `useCart`, `useAddCartItem`, `useUpdateCartItem`, `useRemoveCartItem`; setiap mutasi meng-invalidate `cartKeys.all`. |

### 11.3 Chat

| File | Peran | Alur |
|---|---|---|
| `features/chat/queries.ts` | Tipe + query chat | `fetchConversations`, `startConversation`, `fetchConversationMessages`, `sendChatMessage`; hook `useConversations` (polling), `useConversationMessages` (polling + menandai dibaca), `useStartConversation`, `useSendMessage` (invalidate daftar & pesan). |

### 11.4 Dashboard

| File | Peran | Alur |
|---|---|---|
| `features/dashboard/types.ts` | Tipe dashboard | `TrendRange`, `TREND_RANGES`, `PeriodMetric`, `TopProduct`, `LowStockProduct`, `OrderStatusCount`, `DashboardSummary`, `TrendPoint`, `TrendResponse`. |
| `features/dashboard/format.ts` | Format dashboard | `formatRupiahCompact`, `trendBucketLabel`, `trendRangeLabel`, `percentageLabel`. |
| `features/dashboard/messages.ts` | Pesan error | `DASHBOARD_ERROR_TITLE`, `dashboardErrorMessage`. |
| `features/dashboard/queries.ts` | Query dashboard | `fetchDashboardSummary`, `dashboardTrendPath`, `fetchDashboardTrend`; hook `useDashboardSummary`, `useDashboardTrend(range)` dengan cache key per range. |

### 11.5 Inventory

| File | Peran | Alur |
|---|---|---|
| `features/inventory/types.ts` | Tipe inventory | `INVENTORY_FILTERS`, `InventoryFilter`, `InventoryProduct`, `PaginatedInventory`, `InventoryQuery`. |
| `features/inventory/schemas.ts` | Skema inventory | `inventoryQuerySchema`, `updateStockSchema` (stok ≥ 0). |
| `features/inventory/format.ts` | Format stok | `stockStatusLabel`, `stockStatusTone` untuk badge. |
| `features/inventory/messages.ts` | Pesan error | `inventoryErrorMessage`. |
| `features/inventory/queries.ts` | Query/mutasi inventory | `buildInventoryPath`, `fetchInventory`, `updateStock`; hook `useInventory`, `useUpdateStock` (invalidate inventory & produk terkait). |

### 11.6 Orders

| File | Peran | Alur |
|---|---|---|
| `features/orders/types.ts` | Tipe order | `OrderStatus`, `ORDER_STATUSES`, `PaymentMethod`, `PAYMENT_METHOD_LABELS`, `PaymentStatus`, item/summary/detail, meta pagination, query. |
| `features/orders/schemas.ts` | Skema checkout | `createOrderSchema` (alamat, telepon, kota, provinsi, kode pos, metode bayar, voucher opsional, koordinat) untuk RHF. |
| `features/orders/format.ts` | Format order | `formatOrderDate`, `formatOrderDateTime`, `startOfDayIso`, `endOfDayIso` untuk filter tanggal. |
| `features/orders/messages.ts` | Pesan error | `orderErrorMessage`, `ordersListErrorMessage`. |
| `features/orders/queries.ts` | Query/mutasi order | `buildOrdersPath`, `fetchOrders`, `fetchOrder`, `createOrder`, `cancelOrder`, `payOrder`; hook `useOrders`, `useOrder`, `useCreateOrder` (invalidate cart+orders, redirect sukses), `useCancelOrder`, `usePayOrder` (invalidate detail/daftar). |

### 11.7 Products

| File | Peran | Alur |
|---|---|---|
| `features/products/types.ts` | Tipe produk | `Category`, `ProductImage`, `ProductSummary`, `ProductDetail`, `PaginationMeta`, `PaginatedProducts`, `ProductSort`, `CatalogQuery`, `SellerProductsQuery`, input create/update. |
| `features/products/schemas.ts` | Skema form produk | `productFormSchema` (nama, deskripsi, harga > 0, stok ≥ 0, kategori) + transformasi angka. |
| `features/products/format.ts` | Format produk | `formatRupiah`, `uploadUrl` (`/api/uploads/<path>`), `stockTone`, `stockLabel`. |
| `features/products/messages.ts` | Aturan & pesan upload | `MAX_IMAGE_MB`, `MAX_IMAGES`, `ACCEPTED_IMAGE_TYPES`, `validateImageFile` (tipe/ukuran di klien), `imageErrorMessage`, `productErrorMessage`. |
| `features/products/queries.ts` | Query/mutasi produk | `buildCatalogPath`, `buildSellerProductsPath`, `fetchCatalog`, `fetchCategories`, `fetchProductDetail`, `fetchSellerProducts`, `fetchSellerProduct`, `createProduct`, `updateProduct`, `deleteProduct`, `uploadProductImage` (FormData multipart), `deleteProductImage`; hook `useCategories`, `useCatalogProducts`, `useProductDetail`, `useSellerProducts`, `useSellerProduct`, dan mutation dengan invalidasi cache produk. |
| `features/products/use-pending-images.ts` | Manajemen gambar sebelum produk ada | Menyimpan file yang dipilih (preview URL), status upload per item, menangani create produk dulu lalu upload gambar satu per satu, menghapus preview (revokeObjectURL), error per file. |

### 11.8 Reviews

| File | Peran | Alur |
|---|---|---|
| `features/reviews/queries.ts` | Tipe + query ulasan | `fetchProductReviews`, `fetchReviewEligibility`, `createReview`; hook `useProductReviews`, `useReviewEligibility`, `useCreateReview` (invalidate ulasan produk). |

### 11.9 Seller Orders

| File | Peran | Alur |
|---|---|---|
| `features/seller-orders/types.ts` | Tipe order seller | Item/summary/detail, `PaginatedSellerOrders`, query. |
| `features/seller-orders/schemas.ts` | Skema query/status | `sellerOrdersQuerySchema`, `updateOrderStatusSchema`. |
| `features/seller-orders/transitions.ts` | Aksi status di UI | `SELLER_ALLOWED_TRANSITIONS` (cermin matriks backend), `statusActions(status)` menentukan tombol aksi, `confirmStatusMessage` teks konfirmasi. |
| `features/seller-orders/messages.ts` | Pesan error | `sellerOrderErrorMessage`, `sellerOrdersListErrorMessage`. |
| `features/seller-orders/queries.ts` | Query/mutasi seller order | `buildSellerOrdersPath`, `fetchSellerOrders`, `fetchSellerOrder`, `updateSellerOrderStatus`; hook `useSellerOrders`, `useSellerOrder`, `useUpdateOrderStatus` (invalidate detail/daftar & dashboard). |

### 11.10 Seller Profile, Sellers, Shipping, Vouchers, Wishlist

| File | Peran | Alur |
|---|---|---|
| `features/seller-profile/queries.ts` | Profil toko seller login | `fetchSellerProfile`, `updateSellerProfile`, `uploadSellerAvatar` (FormData); hook `useSellerProfile`, `useUpdateSellerProfile`, `useUploadSellerAvatar` (invalidate profil publik). |
| `features/sellers/queries.ts` | Toko publik | `fetchSeller(id)`, `fetchSellerProducts(id, params)`; hook `useSeller`, `useSellerProducts`. |
| `features/shipping/queries.ts` | Estimasi ongkir | `fetchShippingEstimate({destinationCity, destinationProvince})`, hook `useShippingEstimate(payload, enabled)` (hanya jalan saat kota terisi). |
| `features/vouchers/queries.ts` | Voucher | Tipe respons; `fetchVouchers`, `claimDailyVoucher`, `redeemVoucher`; hook `useVouchers`, `useClaimDailyVoucher`, `useRedeemVoucher` (invalidate voucher). |
| `features/wishlist/queries.ts` | Wishlist | `fetchWishlist`, `addWishlistItem`, `removeWishlistItem`; hook `useWishlist`, `useAddWishlistItem`, `useRemoveWishlistItem` (invalidate wishlist + produk). |
| `features/wishlist/use-wishlist-toggle.ts` | Logika tombol hati | Menentukan status favorit dari cache wishlist; toggle: jika belum login arahkan ke `/login`, jika sudah panggil add/remove dengan state pending & error. |

### 11.11 Helper Test Frontend

| File | Peran | Alur |
|---|---|---|
| `frontend/src/test/fetch-mock.ts` | Mock `fetch` | `installFetchMock(routes)` mengganti global fetch sesuai method+path, mencatat panggilan (`MockCall`), mengembalikan respons JSON/status; helper `countCalls`. |
| `frontend/src/test/render.tsx` | Render dengan provider | `renderWithProviders(ui)` membungkus `QueryClientProvider` (client baru tanpa retry) + `AuthProvider`/router mock sesuai kebutuhan test. |
---

## 12. Frontend — Komponen (`components/**`)

### 12.1 UI primitives (`components/ui`)

| File | Peran | Alur |
|---|---|---|
| `ui/styles.ts` | Token kelas Tailwind bersama | Ekspor `focusRing`, `pageTitle`, `sectionTitle`, `microLabel` agar gaya konsisten. |
| `ui/button.tsx` | Tombol | `Button` + `buttonClasses` dengan varian (`primary`, `secondary`, `dangerSolid`, dll.); meneruskan props tombol native, memakai `focusRing`. |
| `ui/input.tsx` | Input teks | Input dengan gaya seragam + `aria-invalid`; meneruskan ref. |
| `ui/textarea.tsx` | Textarea | Sama seperti input untuk multiline. |
| `ui/select.tsx` | Dropdown | Select native bergaya seragam. |
| `ui/label.tsx` | Label form | Label aksesibel dengan styling. |
| `ui/form-field.tsx` | Pembungkus field | `FormField`, `FormTextarea`, `FormSelect`: menampilkan label, children input, hint/error (dari `error` string), dan `id` yang terhubung untuk aksesibilitas. |
| `ui/card.tsx` | Kartu | Container `Card` dengan border, radius, background surface. |
| `ui/alert.tsx` | Kotak pesan | Menampilkan `title`, children, `variant` (info/error/sukses) dan `action` opsional. |
| `ui/badge.tsx` | Badge status | `Badge` + tone (`BadgeTone`) untuk label status/kategori. |
| `ui/skeleton.tsx` | Placeholder loading | `Skeleton` animasi pulse; `LoadingPanel` membungkus beberapa skeleton. |

### 12.2 Layout

| File | Peran | Alur |
|---|---|---|
| `layout/AppLayout.tsx` | Kerangka halaman | Membungkus children dengan `Navbar`, `main` (padding & max width), dan `Footer`. |
| `layout/Navbar.tsx` | Navigasi utama | Membaca `useAuth` untuk tautan sesuai peran (customer: katalog, pesanan, voucher, ikon favorit, chat dengan badge unread dari `useConversations`, profil; seller: ruang penjual, kelola produk, order masuk, dashboard, profil). Search bar di beranda; toggle menu mobile; tombol keluar seller; highlight route aktif. |
| `layout/Footer.tsx` | Footer | Tautan dikelompokkan menurut peran login (customer: Pembeli/Akun; seller: Penjual/Akun; tamu: Jelajahi/Akun); menampilkan `BrandMark`. |
| `layout/BrandMark.tsx` | Logo aplikasi | SVG 9 titik 3×3 + garis biru sebagai identitas NiagaGrid. |

### 12.3 Auth & route guard

| File | Peran | Alur |
|---|---|---|
| `components/auth/protected-route.tsx` | Guard halaman terproteksi | Membaca `useAuth`: saat loading tampilkan skeleton; jika guest redirect `/login` (simpan tujuan); jika `roles` tidak cocok redirect ke workspace peran; jika lolos render children. |
| `components/auth/guest-route.tsx` | Guard halaman guest | Jika user sudah login, redirect ke workspace sesuai peran; jika tidak, render children (login/register). |
| `components/auth/role-badge.tsx` | Badge peran | Menampilkan label `SELLER`/`CUSTOMER` dengan warna. |
| `components/auth/role-selector.tsx` | Pilih peran register | Dua kartu pilihan Customer/Seller dengan deskripsi; mengontrol nilai role pada form register. |

### 12.4 Cart

| File | Peran | Alur |
|---|---|---|
| `components/cart/AddToCartButton.tsx` | Tambah ke keranjang | Jika guest → arahkan login; jika customer → mutasi `useAddCartItem(productId, qty)` dengan state pending/error dan toast. |
| `components/cart/CartItemRow.tsx` | Baris item cart | Menampilkan gambar/nama/harga/stok; kontrol qty (+/−) memanggil `onUpdateQty`, tombol hapus memanggil `onRemove`; qty dibatasi stok; state pending per aksi. |
| `components/cart/CartSummary.tsx` | Ringkasan cart | Menampilkan jumlah item & total (dari server) dan tombol menuju checkout (disabled jika kosong). |

### 12.5 Chat

| File | Peran | Alur |
|---|---|---|
| `components/chat/ChatSellerButton.tsx` | Mulai chat dari produk/toko | Jika guest → login; jika customer → `useStartConversation({sellerId, productId})`; sukses → router.push `/chat/<id>`; menampilkan pending/error. |

### 12.6 Dashboard

| File | Peran | Alur |
|---|---|---|
| `components/dashboard/MetricCard.tsx` | Kartu metrik | Menampilkan label, nilai (format Rupiah/angka), dan subteks. |
| `components/dashboard/RangeSwitcher.tsx` | Pemilih rentang tren | Tombol range (`7d/30d/12m` dsb.) memanggil `onChange`. |
| `components/dashboard/SalesTrendChart.tsx` | Grafik tren | Menerima `points` + range; mengubah data ke format Recharts (`ResponsiveContainer`, `AreaChart`/`LineChart`, sumbu & tooltip); `useMemo` untuk transformasi; empty state bila kosong. |
| `components/dashboard/TopProductsTable.tsx` | Tabel Top 5 produk | Menampilkan nama, qty terjual, revenue; empty state. |
| `components/dashboard/LowStockPanel.tsx` | Panel stok menipis | Daftar produk stok < 10 dari summary + tautan ke inventory. |
| `components/dashboard/OrderStatusBreakdown.tsx` | Breakdown status order | Menampilkan jumlah order per status (PENDING/PROCESSING/...) dengan bar proporsional. |

### 12.7 Home

| File | Peran | Alur |
|---|---|---|
| `components/home/CategoryHighlights.tsx` | Kategori unggulan | `useCategories()` → kartu kategori dengan gambar; loading/error state. |
| `components/home/NewArrivals.tsx` | Produk terbaru | `useCatalogProducts({sort:'newest', limit:...})` → menampilkan beberapa produk. |
| `components/home/ValueProps.tsx` | Nilai layanan | Grid statis keunggulan (pengiriman, pembayaran aman, dukungan) untuk beranda. |

### 12.8 Orders

| File | Peran | Alur |
|---|---|---|
| `components/orders/CheckoutMap.tsx` | Peta interaktif Leaflet | Memuat tile OpenStreetMap; pencarian alamat (Geoapify jika `NEXT_PUBLIC_GEOAPIFY_API_KEY` diisi, fallback Nominatim), reverse geocode saat klik/drag marker, tombol **Gunakan Lokasi Saya** (geolocation); menolak isi alamat otomatis jika akurasi > 500 m; memanggil `onSelect({address, city, province, postalCode, latitude, longitude})`. |
| `components/orders/CheckoutForm.tsx` | Form checkout lengkap | RHF + Zod (`createOrderSchema`); field penerima/telepon/alamat/kota/provinsi/kode pos; menyematkan `CheckoutMap`; saat kota berubah memicu `useShippingEstimate` untuk kartu estimasi ongkir; memilih voucher dari `useVouchers` (hitung diskon dibatasi); memilih metode pembayaran; submit → `onSubmit` (halaman checkout memanggil `useCreateOrder`). Menampilkan error per field & error server. |
| `components/orders/OrderFilters.tsx` | Filter riwayat | Input status, tanggal dari/sampai; mengirim nilai ke parent (`onChange`). |
| `components/orders/OrderStatusBadge.tsx` | Badge status order | Memetakan status → label & warna. |
| `components/orders/OrderRow.tsx` | Baris order | Menampilkan nomor, tanggal, status badge, total, ringkasan item, tautan detail. |
| `components/orders/OrderItemList.tsx` | Daftar item order | Menampilkan snapshot nama, qty, harga satuan, subtotal per item. |
| `components/orders/OrderPagination.tsx` | Pagination order | Tombol prev/next + info halaman; memanggil `onPageChange`. |

### 12.9 Products

| File | Peran | Alur |
|---|---|---|
| `components/products/ProductImage.tsx` | Gambar produk | Mengganti path menjadi URL `/api/uploads/...`; fallback placeholder bila gagal/ kosong; lazy loading & alt. |
| `components/products/ProductGrid.tsx` | Grid produk | Menampilkan daftar `ProductSummary` menjadi kartu; loading skeleton, empty state, dan error dengan tombol coba lagi. |
| `components/products/ProductCard.tsx` | Kartu produk | Gambar, nama, harga, jumlah terjual, stok, tautan detail, dan tombol `WishlistButton`. |
| `components/products/WishlistButton.tsx` | Tombol favorit | Memakai `useWishlistToggle`; ikon hati merah saat favorit, outline saat tidak; aria-label & state pending; ukuran varian. |
| `components/products/CatalogFilters.tsx` | Filter katalog | Input pencarian, pilih kategori, rentang harga, stok, sort; membentuk query string & memanggil `onChange`; chip filter aktif + reset. |
| `components/products/CatalogPagination.tsx` | Pagination katalog | Navigasi halaman dari `meta`. |
| `components/products/ProductForm.tsx` | Form produk seller | RHF + Zod (nama, deskripsi, harga, stok, kategori), mode create/edit (nilai awal), menampilkan error per field dan error server; submit mengirim nilai terformat. |
| `components/products/ImageUploader.tsx` | Upload gambar produk | Menampilkan daftar gambar tersimpan (bisa dihapus) + item pending (preview, status upload/error); input file multiple dengan validasi klien (`validateImageFile`: tipe & ukuran); memanggil callback `onAddFiles`/`onRemoveExisting`/`onRemovePending`. |
| `components/products/ImageGallery.tsx` | Galeri detail produk | Gambar utama + thumbnail; klik thumbnail mengganti gambar utama; aksesibel. |
| `components/products/ProductReviews.tsx` | Section ulasan | Publik melihat daftar ulasan + rata-rata (bintang). Customer: `useReviewEligibility` menentukan tampil form (bintang 1–5 + komentar) atau pesan sudah mengulas/belum membeli; submit `useCreateReview` lalu reset & invalidasi. |
| `components/products/RelatedProducts.tsx` | Produk terkait | `useCatalogProducts({category, limit})` mengambil produk sekategori dan menampilkan grid kecil. |

### 12.10 Seller & Sellers

| File | Peran | Alur |
|---|---|---|
| `components/seller/SellerOrderFilters.tsx` | Filter order seller | Pilih status untuk memfilter daftar. |
| `components/seller/SellerOrderRow.tsx` | Baris order seller | Menampilkan nomor, customer, status, total item seller, tautan detail. |
| `components/seller/SellerOrderItemList.tsx` | Item order seller | Menampilkan hanya item milik seller (snapshot nama, qty, harga, subtotal). |
| `components/seller/SellerOrderStatusActions.tsx` | Tombol aksi status | Memakai `statusActions(status)` untuk menampilkan tombol transisi sah; konfirmasi (`confirmStatusMessage`) lalu memanggil `onChangeStatus`; pending state. |
| `components/seller/StockBadge.tsx` | Badge stok | Warna & label berdasarkan status stok (`OUT`/`LOW`/`OK`). |
| `components/seller/StockEditor.tsx` | Editor stok inline | Input angka stok + tombol simpan; validasi ≥ 0; state pending/error; memanggil `onSave(stock)`. |
| `components/seller/WeeklyReportButton.tsx` | Kirim laporan mingguan | Tombol memanggil mutasi `POST /api/seller/reports/weekly-summary`; state loading/sukses/error + toast. |
| `components/sellers/SellerAvatar.tsx` | Avatar toko | Menampilkan gambar avatar seller (`/api/uploads/...`) atau inisial nama bila tidak ada. |
---

## 13. Frontend — Halaman (`pages/**`)

| File / Route | Peran | Alur |
|---|---|---|
| `pages/_app.tsx` | Root aplikasi Next.js | Membungkus semua halaman dengan `QueryClientProvider` (client dari `createQueryClient`, dibuat sekali via state), `AuthProvider`, `Toaster` (sonner), dan `AppLayout`; mengimpor `globals.css`. |
| `pages/_document.tsx` | Dokumen HTML | Menetapkan `lang="id"`, meta viewport, favicon `/favicon.svg`, preconnect font, dan class dasar body. |
| `pages/index.tsx` (`/`) | Beranda | Hero dengan search bar (submit → `/catalog?q=...`), popup pencarian populer (chip), tombol CTA sesuai status login, seksi kategori/produk terbaru/value props; `useAuth` + `useRouter`. |
| `pages/login.tsx` (`/login`) | Halaman login | `GuestRoute` → kartu `LoginForm` + tautan ke register; redirect ke tujuan/workspace setelah sukses. |
| `pages/register.tsx` (`/register`) | Halaman daftar | `GuestRoute` → `RegisterForm` (pilihan peran + field) dengan layout lebar; tautan ke login. |
| `pages/catalog.tsx` (`/catalog`) | Katalog publik | Membaca query URL (`q`, `category`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`) lewat `useRouter`; memanggil `useCategories` + `useCatalogProducts(query)`; menampilkan `CatalogFilters`, `ProductGrid`, `CatalogPagination`; perubahan filter memperbarui URL. |
| `pages/products/[slug].tsx` (`/products/:slug`) | Detail produk | `useProductDetail(slug)`; breadcrumb, `ImageGallery`, info harga/stok/terjual, tombol `AddToCartButton`, `WishlistButton`, `ChatSellerButton`, deskripsi, info pengiriman, baris penjual + avatar + link toko, `ProductReviews`, `RelatedProducts`; loading/error/404 state. |
| `pages/sellers/[id].tsx` (`/sellers/:id`) | Toko publik seller | `useSeller(id)` + `useSellerProducts(id)`; profil toko, statistik (produk, terjual, rating), `ChatSellerButton` (customer), grid produk; loading/error. |
| `pages/cart.tsx` (`/cart`) | Keranjang | `ProtectedRoute role=CUSTOMER` → `useCart`; daftar `CartItemRow` + `CartSummary`; mutasi qty/hapus dengan invalidasi; loading, empty, error states. |
| `pages/checkout.tsx` (`/checkout`) | Checkout | `ProtectedRoute CUSTOMER`; membaca ringkasan cart (`useCart`); menampilkan `CheckoutForm`; submit → `useCreateOrder` → redirect `/checkout/success?order=...`; menangani cart kosong dan error server. |
| `pages/checkout/success.tsx` (`/checkout/success`) | Halaman sukses order | Membaca `order` dari query; menampilkan nomor order, total, instruksi pembayaran simulasi, tautan detail pesanan (`/orders/:id`) & lanjut belanja. |
| `pages/orders/index.tsx` (`/orders`) | Riwayat order customer | `ProtectedRoute CUSTOMER`; state filter/pagination; `useOrders`; `OrderFilters`, daftar `OrderRow`, `OrderPagination`; loading/empty/error. |
| `pages/orders/[id].tsx` (`/orders/:id`) | Detail order customer | `useOrder(id)`; status badge, item list, alamat + tautan peta koordinat, rincian subtotal/ongkir/diskon/total, kartu Pembayaran & Estimasi Pengiriman, tombol **Bayar Sekarang (Simulasi)** (`usePayOrder`) dan **Batalkan Pesanan** (`useCancelOrder`, hanya PENDING) dengan konfirmasi; refetch/invalidasi setelah aksi. |
| `pages/customer/index.tsx` (`/customer`) | Profil & pengaturan akun customer | `ProtectedRoute CUSTOMER`; kartu identitas; ringkasan (total order, favorit, voucher tersedia, pesan belum dibaca) dari `useOrders`/`useWishlist`/`useVouchers`/`useConversations`; pintasan; form ubah profil (nama/email) via `PATCH /auth/me` + `updateUser`; form ubah sandi via `PATCH /auth/me/password`; tombol keluar (`logout`) + redirect. |
| `pages/vouchers.tsx` (`/vouchers`) | Kupon & voucher | `ProtectedRoute CUSTOMER`; `useVouchers`; kartu karcis kupon harian dengan tombol klaim (`useClaimDailyVoucher`) dan kupon milik dengan status; form redeem kode (`useRedeemVoucher`); pesan sukses/error; loading/empty. |
| `pages/wishlist.tsx` (`/wishlist`) | Daftar favorit | `ProtectedRoute CUSTOMER`; `useWishlist`; grid produk favorit (bisa hapus via tombol hati) atau empty state. |
| `pages/chat/index.tsx` (`/chat`) | Inbox percakapan | `ProtectedRoute CUSTOMER`; `useConversations`; daftar percakapan dengan lawan bicara, konteks produk, pesan terakhir, badge unread, tautan `/chat/:id`; polling. |
| `pages/chat/[id].tsx` (`/chat/:id`) | Thread percakapan | `useConversationMessages(id)`; bubble pesan kiri/kanan + waktu; textarea + tombol kirim (`useSendMessage`); auto-scroll & polling; state loading/error. |
| `pages/seller/index.tsx` (`/seller`) | Ruang kerja penjual | Render `RoleWorkspace` (profil toko, avatar upload, form alamat/deskripsi, tautan fitur penjual). |
| `pages/seller/dashboard.tsx` (`/seller/dashboard`) | Dashboard penjualan | `ProtectedRoute SELLER`; `useDashboardSummary` + state range untuk `useDashboardTrend`; kartu metrik hari/minggu/bulan (`MetricCard`), `SalesTrendChart` + `RangeSwitcher`, `TopProductsTable`, `LowStockPanel`, `OrderStatusBreakdown`; loading/error. |
| `pages/seller/products/index.tsx` (`/seller/products`) | Kelola produk seller | `ProtectedRoute SELLER`; pencarian/pagination; `useSellerProducts`; daftar produk dengan aksi edit/hapus (`useDeleteProduct` + konfirmasi); tombol tambah produk; loading/empty/error. |
| `pages/seller/products/new.tsx` (`/seller/products/new`) | Tambah produk | `ProductForm` mode create + `ImageUploader`; submit: `useCreateProduct` lalu upload file pending via `useUploadProductImage` satu per satu (`usePendingImages`), redirect ke daftar/edit; error ditampilkan. |
| `pages/seller/products/[id]/edit.tsx` (`/seller/products/:id/edit`) | Edit produk | Memuat `useSellerProduct(id)` + kategori; `ProductForm` dengan nilai awal; tambah/hapus gambar existing (`useUploadProductImage`, `useDeleteProductImage`) + gambar pending; submit `useUpdateProduct`; redirect/notifikasi sukses. |
| `pages/seller/orders/index.tsx` (`/seller/orders`) | Order masuk seller | `ProtectedRoute SELLER`; filter status + pagination; `useSellerOrders`; daftar `SellerOrderRow`; loading/empty/error. |
| `pages/seller/orders/[id].tsx` (`/seller/orders/:id`) | Detail order seller | `useSellerOrder(id)`; info customer, `SellerOrderItemList`, alamat, rincian; `SellerOrderStatusActions` untuk ubah status via `useUpdateOrderStatus` dengan konfirmasi; menampilkan error 409 dan invalidasi data. |
| `pages/seller/inventory.tsx` (`/seller/inventory`) | Inventaris seller | `ProtectedRoute SELLER`; filter stok/pencarian/pagination; `useInventory`; baris produk dengan `StockBadge` + `StockEditor` (`useUpdateStock`); loading/empty/error; menyoroti low-stock. |

---

## 14. Konfigurasi Frontend, Root, dan Aset

| File | Peran | Alur |
|---|---|---|
| `frontend/package.json` | Manifest & skrip | Dependencies Next 16, React 19, TanStack Query, RHF, Zod, Recharts, sonner, Leaflet; dev: Tailwind 4, Jest, Testing Library, ESLint. Skrip `dev -p 3001`, `build`, `start`, `lint`, `typecheck`, `test`. |
| `frontend/next.config.ts` | Konfigurasi Next | `reactStrictMode`, `poweredByHeader: false`, `devIndicators: false`, dan `rewrites()`: `/api/:path*` → `${NEXT_PUBLIC_API_PROXY_TARGET || 'http://localhost:3000'}/api/:path*`. |
| `frontend/jest.config.mjs` & `jest.setup.ts` | Konfigurasi test | Jest dengan `next/jest`/jsdom, setup Testing Library (`@testing-library/jest-dom`), alias `@/` ke `src/`. |
| `frontend/eslint.config.mjs` | Lint | Konfigurasi ESLint flat untuk Next.js + TypeScript. |
| `frontend/postcss.config.mjs` | PostCSS | Plugin `@tailwindcss/postcss` untuk Tailwind 4. |
| `frontend/tsconfig.json` | TypeScript | Strict mode, path alias `@/* → src/*`, plugin Next. |
| `frontend/.env.example` | Contoh env | `NEXT_PUBLIC_API_BASE_URL=/api`, `NEXT_PUBLIC_API_PROXY_TARGET=http://localhost:3000`, `NEXT_PUBLIC_GEOAPIFY_API_KEY=` (kosong; fallback Nominatim). |
| `frontend/public/*` | Aset publik | `favicon.svg`, gambar hero/kategori (termasuk `images/home/categories/fashion.png`), dsb. |
| `frontend/AGENTS.md` | Catatan agen | Panduan internal pengembangan frontend. |
| `package.json` root (bila ada) / `WORKFLOW.md` / `SESSION-SUMMARY.md` | Dokumentasi kerja | Catatan alur kerja agen & ringkasan sesi; bukan kode runtime. |

---

## 15. Frontend — Daftar Test dan Cakupan

Dijalankan `pnpm test --runInBand` (38 suite, 138 test):

| File | Yang diuji |
|---|---|
| `components/auth/guest-route.test.tsx` | Redirect user login / render children |
| `components/auth/protected-route.test.tsx` | Loading, redirect guest, role salah, render sesuai peran |
| `components/cart/CartItemRow.test.tsx` | Tampilan item, ubah qty, hapus, batas stok |
| `components/cart/CartSummary.test.tsx` | Total & tombol checkout |
| `components/layout/navbar.test.tsx` | Navigasi seller/customer, logout seller |
| `components/layout/navbar-customer.test.tsx` | Ikon favorit/chat/profil & badge unread customer |
| `components/orders/OrderStatusBadge.test.tsx` | Label & warna tiap status |
| `components/products/ImageUploader.test.tsx` | Validasi file, tambah/hapus gambar, status upload |
| `components/products/ProductCard.test.tsx` | Render info produk + tombol favorit |
| `components/seller/SellerOrderRow.test.tsx` | Render ringkasan order seller |
| `components/seller/SellerOrderStatusActions.test.tsx` | Tombol transisi sesuai status & konfirmasi |
| `components/seller/StockBadge.test.tsx` | Label/warna stok |
| `components/seller/StockEditor.test.tsx` | Input stok, validasi non-negatif, simpan |
| `features/auth/login-form.test.tsx` | Submit login, error validasi/server, redirect |
| `features/auth/register-form.test.tsx` | Pilihan peran, validasi sandi, submit |
| `features/auth/role-workspace.test.tsx` | Form profil/sandi/toko, upload avatar |
| `features/auth/messages.test.ts` | Pemetaan pesan error auth |
| `features/auth/schemas.test.ts` | Aturan Zod login/register |
| `features/cart/schemas.test.ts` | Validasi qty cart |
| `features/dashboard/format.test.ts` | Format Rupiah, label tren/range/persentase |
| `features/inventory/schemas.test.ts` | Validasi filter & update stok |
| `features/orders/queries.test.ts` | URL builder & fetch order, mutasi invalidasi |
| `features/orders/schemas.test.ts` | Validasi form checkout |
| `features/products/queries.test.ts` | URL katalog/seller, fetch/mutasi, multipart upload |
| `features/products/schemas.test.ts` | Validasi form produk |
| `features/seller-orders/queries.test.ts` | Fetch & update status seller order |
| `features/seller-orders/transitions.test.ts` | Aksi tombol sesuai matriks transisi |
| `lib/api.test.ts` | Penambahan token, auto refresh sekali, error ApiError |
| `lib/auth.test.tsx` | Restore sesi, login/logout, updateUser |
| `__tests__/cart-page.test.tsx` | Halaman cart: loading, empty, item, mutasi |
| `__tests__/catalog-page.test.tsx` | Katalog: filter, URL query, pagination |
| `__tests__/checkout-success-page.test.tsx` | Halaman sukses: nomor order, tautan |
| `__tests__/home.test.tsx` | Beranda: hero, pencarian populer, CTA |
| `__tests__/order-detail-page.test.tsx` | Detail order: rincian, pay, cancel |
| `__tests__/orders-page.test.tsx` | Riwayat order: filter, pagination, empty |
| `__tests__/seller-dashboard-page.test.tsx` | Dashboard: metrik, tren, top produk, low stock |
| `__tests__/seller-inventory-page.test.tsx` | Inventory: filter, edit stok |
| `__tests__/seller-orders-page.test.tsx` | Order masuk seller: filter, daftar |

---

## 16. Rangkuman Alur End-to-End per Skenario

### 16.1 Customer membeli produk
1. `/catalog` → `useCatalogProducts` → `apiFetch('/products?...')` → `ProductsController.list` → `ProductsService.listPublic` → Prisma `findMany` + `count` → mapper → response.
2. `AddToCartButton` → `useAddCartItem` → `POST /api/cart/items` → `CartService.addItem` (cek stok) → `loadCart` → respons cart terbaru → invalidate cache `cartKeys`.
3. `/checkout` → `CheckoutForm` → `POST /api/shipping/estimate` → `ShippingService.estimateCart`; submit → `POST /api/orders` → `OrdersService.create` → transaksi `placeOrder` → response detail order; email dikirim best-effort.
4. `/checkout/success` → `/orders/[id]` → `useOrder` (`GET /api/orders/:id`); tombol bayar → `PATCH /api/orders/:id/pay`; tombol batal → `PATCH /api/orders/:id/cancel` (restore stok).
5. Seller `/seller/orders/[id]` → `PATCH /api/seller/orders/:id/status` → transisi tervalidasi + email status ke customer.

### 16.2 Seller menambah produk
`/seller/products/new` → `ProductForm` (Zod) → `POST /api/products` → `ProductsService.create` (kategori, slug/SKU unik) → produk dibuat → `usePendingImages` + `useUploadProductImage` → `POST /api/products/:id/images` (multipart) → `UploadsService.addImage` (magic bytes, maks 5, simpan file + DB) → daftar produk di `/seller/products`.

### 16.3 Customer menulis ulasan
`/products/[slug]` → `ProductReviews` → `GET /api/products/:slug/reviews` (publik) + `GET .../eligibility` (customer) → jika `canReview` tampil form → `POST /api/products/:slug/reviews` → `ReviewsService.create` (harus ada order DELIVERED, unik produk+customer) → invalidasi query ulasan.

### 16.4 Seller memantau penjualan
`/seller/dashboard` → `useDashboardSummary` (`GET /api/seller/dashboard`) + `useDashboardTrend(range)` (`GET /api/seller/dashboard/trend?range=`) → `DashboardService` (agregasi Prisma: revenue non-CANCELLED, jumlah order per periode, groupBy top produk & status) → mapper → kartu metrik, grafik Recharts, tabel, panel low stock.

### 16.5 Chat pembeli–penjual
Detail produk/toko → `ChatSellerButton` → `POST /api/chat/conversations` → redirect `/chat/:id`; `useConversationMessages` → `GET /api/chat/conversations/:id/messages` menandai pesan dibaca; kirim → `POST /api/chat/conversations/:id/messages`; inbox `/chat` → `GET /api/chat/conversations` dengan polling untuk badge unread di Navbar.

### 16.6 Hardening & error
Semua request melewati CSRF middleware → JWT guard → roles guard → ValidationPipe → controller/service; error apa pun ditangkap `AllExceptionsFilter` dan dikembalikan dengan format seragam tanpa stack trace/hash. Di frontend, `apiFetch` mengubah error menjadi `ApiError`; `messages.ts` per fitur memetakan status/pesan menjadi teks UI; komponen menampilkan `Alert`/pesan field. Jika access token kedaluwarsa, `apiFetch` otomatis memanggil refresh dan mengulang request sekali; jika gagal → handler sesi kedaluwarsa di `AuthProvider` mengarahkan ke login.

---

## 17. Catatan Cakupan

- File generated Prisma (`backend/src/generated/**`) tidak dijelaskan baris per baris karena dibuat otomatis oleh `prisma generate`; isinya tipe & client Prisma.
- File biner/aset (gambar `seed-assets/`, `public/images/`) disebut sebagai aset, bukan source code.
- Folder `node_modules/`, `dist/`, `.next/`, `coverage/`, `backend/uploads/`, `.workflow/` bukan source code aplikasi.
- Seluruh file source code aplikasi (backend `src` non-generated, frontend `src`, Prisma/seed, konfigurasi, dan test) sudah tercakup dalam dokumen ini.
