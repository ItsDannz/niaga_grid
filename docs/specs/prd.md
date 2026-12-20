# Product Requirements Document (PRD) — E-Commerce Dashboard

> **Riwayat Perubahan (M1 → M2 → M3 → M4 → M5 → M6):**
> - **M1 (Fondasi):** skema Prisma penuh, autentikasi end-to-end (Argon2id, access+refresh rotation, deteksi reuse), RBAC, CORS/CSRF, seed — **selesai dan dipertahankan** sebagai fondasi regresi.
> - **M2 (Produk & Katalog):** US-1 (seller CRUD produk + upload gambar) dan US-2 (katalog publik browse/search/filter/sort/pagination) — **selesai dan dipertahankan**.
> - **M3 (Cart, Checkout, Riwayat Order):** US-3 (cart), US-4 (checkout/place order), US-6 (riwayat & detail order customer), bagian *cancel order* dari US-9, serta email konfirmasi order dari US-10 — **selesai dan dipertahankan**.
> - **M4 (Order Seller, Inventory, Email Status):** US-5 (seller mengelola order), US-8 (inventory + low-stock alert), bagian *cancel order oleh seller* dari US-9, email status/order-baru/low-stock dari US-10 — **selesai dan dipertahankan**.
> - **M5 (Dashboard Penjualan):** **US-7** (dashboard penjualan) — **selesai dan dipertahankan** sebagai fitur read-only (tanpa migrasi).
> - **M6 (Hardening, Coverage, Deliverable — AKTIF SEKARANG):** **tanpa fitur baru**. Fokus pada audit & perbaikan keamanan, rapi-kan error/validasi, lengkapi coverage ≥ 70% dan seluruh skenario wajib, pastikan `pnpm build` kedua sisi lulus, serta lengkapi deliverable dokumentasi (README + ERD + mapping user story → endpoint → file + trade-off, skrip demo, `.env.example`, catatan `youtube.link`). Satu-satunya penambahan perilaku backend adalah **rate limit endpoint login** (nilai tambah; lihat ADR-16) tanpa dependensi baru.
> - **Restyle (Desain — bukan fitur/milestone):** seluruh aplikasi di-retemakan ke **tema terang hangat editorial "Warm Editorial Minimal"** (kanvas putih, surface putih, krem `#F4F2EF`, sand `#ECE6DE`, ink `#151311`, espresso `#2E2824`; heading/nav Lexend sentence case + body/tombol Outfit; tombol pill hitam, kartu krem radius 16px, footer espresso radius 28px) yang mereferensikan *BEETLE PRO* sesuai `design.md` §2. **Tanpa perubahan** route, kontrak API, *acceptance criteria* fungsional, struktur data, atau fitur; seluruh AC M1–M6 tetap berlaku.

---

## 1. Ringkasan Eksekutif & Konteks Proyek

### 1.1 Latar Belakang Masalah
Seluruh sepuluh user story fungsional sudah selesai (M1–M5). Yang tersisa sebelum penyerahan adalah memastikan aplikasi **aman, teruji, dan terdokumentasi** untuk presentasi: menutup celah keamanan yang tersisa (terutama *rate limit* login), memastikan tidak ada kebocoran data sensitif/stack trace, mencapai *coverage* uji ≥ 70% untuk seluruh skenario wajib, lulus `pnpm build` di kedua sisi, dan melengkapi deliverable dokumentasi agar video demo dapat direkam dan dijelaskan per baris kode.

### 1.2 Tujuan Produk
Membangun aplikasi web **E-Commerce Dashboard (Advanced Level)** monorepo sederhana (**Next.js Pages Router** + **NestJS + Prisma + PostgreSQL 16**) yang menyediakan:
1. Autentikasi end-to-end yang aman — **selesai (M1)**.
2. Katalog produk (CRUD seller + upload gambar + katalog publik) — **selesai (M2)**.
3. Alur belanja customer (cart, checkout atomik, riwayat, cancel) — **selesai (M3)**.
4. Alur penjual (order masuk, ubah status, inventory, email) — **selesai (M4)**.
5. Dashboard penjualan analitik — **selesai (M5)**.
6. **Kualitas & deliverable (AKTIF di M6)**: keamanan ter-hardening, coverage ≥ 70%, build hijau, dokumentasi lengkap, siap rekaman video.

### 1.3 Target Pengguna & Peran (Personas)
| Peran | Deskripsi | Hak Akses Utama |
|---|---|---|
| **Pengunjung Publik** | Calon pembeli belum login. | Beranda, register/login, katalog publik & detail produk. |
| **Customer (`CUSTOMER`)** | Pembeli terdaftar. | Cart, checkout, riwayat & detail order, cancel `PENDING`. |
| **Seller (`SELLER`)** | Penjual terdaftar. | CRUD produk + upload; order masuk + status; inventory + low-stock; dashboard penjualan. |

> **Aturan Peran:** Satu akun tepat satu peran (`CUSTOMER`/`SELLER`), dipilih saat register. Tidak ada `ADMIN`. Akses resource milik orang lain → `403`; resource tidak ada → `404`.

---

## 2. Ruang Lingkup Milestone 6 vs Peta Jalan

**Fokus eksekusi & validasi saat ini hanya pada Milestone 6 (Hardening, Coverage, Deliverable).**

### 2.1 Ruang Lingkup Aktif — Milestone 6 (Wajib Dikerjakan Sekarang)

**Audit keamanan & perbaikan (backend, tanpa fitur baru):**
- **CORS allowlist + `credentials: true`** — tanpa wildcard; origin tidak tepercaya ditolak.
- **Cookie flags** refresh token: `HttpOnly`, `SameSite=Lax`, `Secure` (hanya production), `Path=/api/auth`, tanpa `Domain`.
- **Helmet** tetap aktif (termasuk `X-Content-Type-Options: nosniff` untuk upload).
- **Rate limit endpoint login** — penambahan perilaku satu-satunya: guard in-memory tanpa dependensi baru (ADR-16); `429 Too Many Requests` + `Retry-After`.
- **Validasi semua DTO** + `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`); query whitelist (enum) pada katalog/orders/inventory/trend.
- **Tanpa secret di repo**: `.env` di-ignore, hanya `.env.example` (placeholder), tanpa secret hardcode.
- **Upload tidak dapat dieksekusi/diakses sembarangan**: magic bytes, nama file acak + regex aman (anti path-traversal), penyajian lewat route terkontrol + `nosniff`, batas 5 MB/5 gambar.
- **Error tidak membocorkan** stack trace atau `passwordHash`/`tokenHash` (stack hanya di-log server, bukan di respons).

**Rapikan error handling & pesan validasi:**
- Format error seragam `{ statusCode, message, error, path, timestamp }`; pesan validasi `class-validator` disajikan ringkas (array/string) tanpa detail internal.

**Pengujian & build:**
- Coverage ≥ 70% (di luar `src/generated/**`) dengan bukti output; seluruh skenario wajib brief §9 tercakup; `pnpm test:e2e` lulus.
- `pnpm build` backend dan frontend lulus tanpa error TypeScript; `pnpm lint` frontend hijau.

**Dokumentasi deliverable:**
- **README**: setup, env, migrate/seed, perintah test, **ERD (mermaid)**, **mapping user story → endpoint → file**, **trade-off** (JWT storage, upload, Prisma vs TypeORM, Next.js Pages Router vs App Router), akun seed, catatan `youtube.link`.
- **`docs/specs/prd.md`**: skrip demo per user story + file kode untuk dijelaskan saat video (lihat §5).
- **`.env.example`** backend & frontend lengkap (termasuk `LOGIN_RATE_LIMIT_*`), tanpa secret nyata.
- **Catatan manual**: isi `youtube.link` setelah rekaman (jangan placeholder palsu).

**Verifikasi ulang end-to-end dengan data seed** (seluruh perintah DoD brief §12).

### 2.2 Di Luar Lingkup Milestone 6 (Jangan Dikerjakan di M6)
- Fitur baru apa pun (export CSV, filter tanggal bebas, drill-down, dll.).
- Cron ringkasan mingguan (`@nestjs/schedule`) — tetap opsional, **tidak diimplementasikan** (bukan syarat DoD).
- Payment gateway, ongkir eksternal, multi-currency, chat/real-time.

### 2.3 Non-Goals Proyek Secara Keseluruhan
Payment gateway pihak ketiga, API kurir/ongkir, chat/real-time, multi-mata uang, microservice/CQRS/event-sourcing/GraphQL/Docker Compose/Kubernetes, mobile app, SSR/SEO kompleks.

---

## 3. Daftar Fitur & Prioritas (MoSCoW)

### 3.1 Fitur Milestone 6 (Target Saat Ini)
| ID | Fitur | Prioritas | Status |
|---|---|---|---|
| **F-M6-01** | Audit & perbaikan keamanan (CORS, cookie flags, helmet, CSRF, rate limit login, DTO/whitelist, upload aman, tanpa secret) | **Must** | **M6 (Aktif)** |
| **F-M6-02** | Rapikan error handling & pesan validasi (format seragam, tanpa bocor stack/`passwordHash`) | **Must** | **M6 (Aktif)** |
| **F-M6-03** | Coverage ≥ 70% + seluruh skenario wajib brief §9 + `test:e2e` lulus | **Must** | **M6 (Aktif)** |
| **F-M6-04** | `pnpm build` backend & frontend lulus tanpa error TS | **Must** | **M6 (Aktif)** |
| **F-M6-05** | Dokumentasi deliverable (README + ERD + mapping + trade-off; `.env.example`; skrip demo; catatan `youtube.link`) | **Must** | **M6 (Aktif)** |
| **F-M6-06** | Verifikasi ulang end-to-end dengan data seed (DoD brief §12) | **Must** | **M6 (Aktif)** |
| **F-M6-07** | (Opsional) Cron ringkasan mingguan via `@nestjs/schedule` | **Could** | Tidak dikerjakan (bukan syarat) |

### 3.2 Fitur Milestone Sebelumnya (Selesai, Dipertahankan)
| ID | Fitur | Status |
|---|---|---|
| F-M1-01 s.d. F-M1-08 | Fondasi, skema Prisma + seed, auth end-to-end, RBAC, CORS/CSRF, halaman auth, suite e2e M1 | **Selesai (M1)** — diuji regresi. |
| F-M2-01 s.d. F-M2-06 | US-1 (produk+upload), US-2 (katalog publik), frontend katalog/detail/form produk, suite e2e M2 | **Selesai (M2)** — diuji regresi. |
| F-M3-01 s.d. F-M3-07 | US-3 (cart), US-4 (checkout), US-6 (riwayat customer), US-9/10 (cancel + email), frontend cart/checkout/orders, suite e2e M3 | **Selesai (M3)** — diuji regresi. |
| F-M4-01 s.d. F-M4-07 | US-5 (order seller), US-8 (inventory + low-stock), US-9/10 (cancel seller + email), frontend seller orders & inventory, suite e2e M4 | **Selesai (M4)** — diuji regresi. |
| F-M5-01 s.d. F-M5-04 | US-7 (dashboard penjualan + tren + frontend + suite e2e M5) | **Selesai (M5)** — diuji regresi. |

---

## 4. User Stories & Acceptance Criteria — Milestone 6 (Dapat Diuji)

Setiap AC wajib lulus dan diverifikasi `validator` lewat test, build, lint, atau inspeksi file. Seluruh AC M1–M5 tetap menjadi kontrak regresi (tidak diulang penulisannya di sini; ringkasan di `archive-m1..m5/review.md`).

### US-M6-01: Hardening Keamanan
> **Sebagai** pemilik sistem, **saya ingin** lapisan keamanan diverifikasi & dilengkapi, **agar** tidak ada celah yang diketahui di auth, CORS/CSRF, cookie, upload, dan brute-force login.

- **AC-M6-01a (CORS allowlist + credentials):**
  - **Given** `backend/src/app.setup.ts` aktif,
  - **When** request dengan `Origin` tidak tepercaya atau tanpa origin diizinkan ke CORS,
  - **Then** CORS memakai `origin: resolveTrustedOrigins()` (bukan wildcard) dengan `credentials: true`; unit test `config/cors-origins.spec.ts` membuktikan origin tepercaya/untrusted.
- **AC-M6-01b (Cookie flags refresh token):**
  - **Given** login/refresh berhasil,
  - **Then** `Set-Cookie` refresh token memiliki `HttpOnly`, `SameSite=Lax`, `Path=/api/auth`, tanpa `Domain`, dan `Secure` **hanya** saat `NODE_ENV=production`. Dibuktikan e2e auth (assert header cookie).
- **AC-M6-01c (Helmet):**
  - **Given** `app.use(helmet())` dipanggil di `app.setup.ts`,
  - **Then** respons menyertakan header keamanan (mis. `X-Content-Type-Options: nosniff`, `X-Frame-Options`); dibuktikan inspeksi + e2e header.
- **AC-M6-01d (CSRF):**
  - **Given** request state-changing (`POST/PUT/PATCH/DELETE`),
  - **When** header `Sec-Fetch-Site: cross-site` atau `Origin` tidak tepercaya dikirim,
  - **Then** server menolak `403`; request non-browser tanpa header tetap diizinkan (klien non-browser). Dibuktikan e2e CSRF.
- **AC-M6-01e (Rate limit login):**
  - **Given** endpoint `POST /api/auth/login` (dan register) diproteksi guard rate limit in-memory,
  - **When** melewati batas percobaan dalam jendela waktu (default `LOGIN_RATE_LIMIT_MAX=10`, `LOGIN_RATE_LIMIT_WINDOW_SECONDS=900`),
  - **Then** server merespons `429 Too Many Requests` dengan header `Retry-After` dan format error seragam; unit test guard + e2e membuktikan. Tidak ada dependensi baru.

### US-M6-02: Validasi DTO, Whitelist Query, & Tanpa Secret
> **Sebagai** pemilik sistem, **saya ingin** semua input tervalidasi dan repo bebas secret, **agar** tidak ada injection/parameter liar atau kebocoran kredensial.

- **AC-M6-02a (Global pipe):**
  - **Given** `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })` global,
  - **Then** field tak dikenal → `400`; dibuktikan e2e (kirim field ekstra).
- **AC-M6-02b (Whitelist query):**
  - **Then** DTO query katalog (`sort`, `category`, `page`, `limit`), orders (status/tanggal), inventory, dan trend (`range`) memakai enum/whitelist; nilai di luar → `400`. Dibuktikan e2e per endpoint.
- **AC-M6-02c (Tanpa secret):**
  - **Then** `.env` di-ignore git; hanya `.env.example` (placeholder) ter-commit; tidak ada `JWT_ACCESS_SECRET`/password nyata hardcode di source; dibuktikan `grep`/inspeksi.

### US-M6-03: Keamanan Upload
> **Sebagai** pemilik sistem, **saya ingin** upload gambar tidak bisa dieksekusi/diakses sembarangan, **agar** tidak ada penyisipan file berbahaya atau path traversal.

- **AC-M6-03a (Magic bytes):** tipe file divalidasi dari magic bytes (`sniffImageType`), bukan hanya `mimetype`; non-image → `400`.
- **AC-M6-03b (Nama file & path traversal):** nama file acak + regex `^[a-f0-9]+\.(jpeg|jpg|png|webp)$`; `GET /api/uploads/..%2f` atau nama tak sesuai → `404`.
- **AC-M6-03c (Penyajian terkontrol):** file disajikan lewat `GET /api/uploads/:filename` (route, bukan static webroot) + helmet `nosniff`; batas 5 MB → `413`, >5 gambar → `400`.
- **AC-M6-03d (Penghapusan):** hapus produk/gambar menghapus file disk.

### US-M6-04: Error Handling & Pesan Validasi
> **Sebagai** pemilik sistem, **saya ingin** error konsisten dan tidak membocorkan detail internal, **agar** informasi sensitif tidak terekspos.

- **AC-M6-04a (Format seragam):** semua error `{ statusCode, message, error, path, timestamp }`.
- **AC-M6-04b (Tanpa stack trace):** respons (termasuk `500`) tidak mengandung stack trace; stack hanya di-log server.
- **AC-M6-04c (Tanpa data sensitif):** respons/log tidak mengandung `passwordHash`, `tokenHash` (raw refresh), atau email customer yang bukan milik requestor.

### US-M6-05: Coverage ≥ 70% & Skenario Wajib
> **Sebagai** pemilik sistem, **saya ingin** cakupan uji ≥ 70% dan seluruh skenario wajib brief §9 tercakup, **agar** kualitas terukur sebelum demo.

- **AC-M6-05a (Coverage):** `pnpm --dir backend test:cov` ≥ 70% untuk statements/branches/functions/lines (di luar `src/generated/**`); ada bukti output.
- **AC-M6-05b (Skenario wajib):** setidaknya tercakup: upload auth `201`/tanpa auth `401`/non-image `400`/oversize `413`; create valid `201`/tanpa field wajib `400`; get by id ada `200`/tidak `404`; update owner `200`/non-owner `403`; delete owner `200`; search+filter+pagination `200`; register/login/refresh/logout; protected tanpa token `401`; role salah `403`; transisi status invalid `409`; checkout stok kurang `400`; cancel mengembalikan stok.

### US-M6-06: Build Lulus
> **Sebagai** pemilik sistem, **saya ingin** build backend & frontend lulus tanpa error TS, **agar** deliverable dapat dijalankan.

- **AC-M6-06a:** `pnpm --dir backend build` exit 0.
- **AC-M6-06b:** `pnpm --dir frontend build` exit 0; `pnpm --dir frontend lint` exit 0.

### US-M6-07: Dokumentasi Deliverable
> **Sebagai** pemilik sistem, **saya ingin** README & skrip demo lengkap, **agar** presentasi dan penjelasan per baris kode mudah.

- **AC-M6-07a (README):** memuat setup, env, migrate/seed, perintah test, **ERD (mermaid)**, **mapping user story → endpoint → file**, **trade-off** (JWT storage, upload, Prisma vs TypeORM, Pages Router vs App Router), akun seed.
- **AC-M6-07b (`.env.example`):** backend & frontend lengkap (termasuk `LOGIN_RATE_LIMIT_MAX`/`LOGIN_RATE_LIMIT_WINDOW_SECONDS`), tanpa secret nyata.
- **AC-M6-07c (Skrip demo):** `prd.md` §5 memuat skrip demo per user story + file kode kunci; ada catatan `youtube.link` diisi manual setelah rekaman (tanpa placeholder palsu).

### US-M6-08: Verifikasi Ulang End-to-End dengan Seed
> **Sebagai** pemilik sistem, **saya ingin** seluruh alur DoD brief §12 diverifikasi ulang dengan data seed, **agar** tidak ada regresi menjelang penyerahan.

- **AC-M6-08a (DoD brief §12):** `services-up.sh` berhasil; `migrate dev`/`db seed` berhasil; `pnpm dev` keduanya berjalan; register→login→refresh→logout; seller CRUD+upload; customer search/filter/sort/pagination, cart, checkout, riwayat, cancel; email di Mailpit; seller update status (stok & email benar); dashboard menampilkan revenue/tren/top/low/breakdown; `test:e2e` lulus & coverage ≥ 70%; README lengkap.

---

## 5. Peta Jalan 10 User Story Proyek Akhir & Panduan Demo Video

| No | User Story | Status | Skrip Demo Singkat (Video Akhir) | File Kode Kunci untuk Dijelaskan |
|---|---|---|---|---|
| **Fondasi** | Autentikasi, Refresh Rotation, & RBAC | **Selesai (M1)** | Register/login seller & customer → cookie `HttpOnly` → reload → akses silang peran (`403`) → logout. | `backend/src/auth/auth.service.ts`, `backend/src/common/guards/*`, `backend/src/common/middleware/csrf.middleware.ts`, `frontend/src/lib/api.ts`, `frontend/src/lib/auth.tsx` |
| **US-1** | Seller mengelola produk (CRUD + Upload Gambar) | **Selesai (M2)** | Login seller → buat produk → SKU/slug otomatis → unggah gambar → edit → hapus. | `backend/src/products/*`, `backend/src/uploads/*`, `frontend/src/features/products/` |
| **US-2** | Customer browse/search/filter/sort/pagination | **Selesai (M2)** | `/catalog` → cari/filter/sort/pagination → detail + galeri. | `backend/src/products/dto/query-products.dto.ts`, `frontend/src/features/products/queries.ts` |
| **US-3** | Customer mengelola Cart | **Selesai (M3)** | Tambah produk → ubah qty (validasi stok) → total dari server → hapus item. | `backend/src/cart/cart.service.ts`, `frontend/src/features/cart/` |
| **US-4** | Customer checkout / place order | **Selesai (M3)** | Dari cart → isi alamat → checkout → `orderNumber`, stok berkurang atomik, cart kosong, email di Mailpit. | `backend/src/orders/orders.service.ts` (`$transaction`), `frontend/src/features/orders/` |
| **US-6** | Customer melihat riwayat order | **Selesai (M3)** | `/orders` filter status/tanggal → detail → order orang lain (`403`). | `backend/src/orders/orders.controller.ts`, `frontend/src/pages/orders/` |
| **US-5** | Seller mengelola order (UPDATE) | **Selesai (M4)** | `/seller/orders` → ubah status `PENDING→PROCESSING→SHIPPED→DELIVERED`; transisi invalid (`409`); email di Mailpit. | `backend/src/orders/seller-orders.controller.ts`, `backend/src/orders/orders.service.ts`, `frontend/src/pages/seller/orders/` |
| **US-8** | Manajemen inventaris & low-stock alert | **Selesai (M4)** | `/seller/inventory` → ubah stok `< 10` → indikator low + email low-stock sekali; tandai stok 0. | `backend/src/inventory/*`, `backend/src/mail/*`, `frontend/src/pages/seller/inventory.tsx` |
| **US-9 (bagian)** | Cancel order (customer & seller, stok kembali) | **Selesai (M4)** | Detail order `PENDING`/`PROCESSING` → cancel → stok kembali + email. | `backend/src/orders/orders.service.ts` |
| **US-10 (bagian)** | Email status / order baru / low stock | **Selesai (M4)** | Tampilkan email status-order, order-baru (seller), low-stock di Mailpit (`:8025`). | `backend/src/mail/mail.service.ts`, `backend/src/mail/mail.templates.ts` |
| **US-7** | Seller Dashboard penjualan | **Selesai (M5)** | Login seller → `/seller/dashboard` → kartu metrik (hari/minggu/bulan), grafik tren (ganti `range`), top 5 produk, low-stock, breakdown status. | `backend/src/dashboard/*`, `backend/src/dashboard/period.ts`, `frontend/src/features/dashboard/`, `frontend/src/components/dashboard/`, `frontend/src/pages/seller/dashboard.tsx` |
| **Hardening (M6)** | Keamanan, coverage, deliverable | **AKTIF (M6)** | Tunjukkan: rate limit login (`429` setelah percobaan berulang), header keamanan + cookie flags (DevTools), `pnpm test:cov` ≥ 70%, README (ERD + mapping + trade-off). | `backend/src/common/guards/login-rate-limit.guard.ts`, `backend/src/app.setup.ts`, `backend/src/common/filters/all-exceptions.filter.ts`, `README.md` |

> **Catatan video & `youtube.link`:** rekaman wajib menampilkan wajah, mendemokan tiap user story, dan menjelaskan kode kunci di atas. **`youtube.link` diisi manual setelah video diunggah unlisted** — jangan mengisi placeholder palsu di repo.

---

## 6. Metrik Keberhasilan Milestone 6

1. **Keamanan terverifikasi**: CORS allowlist + credentials, cookie flags benar, helmet aktif, CSRF menolak lintas situs (`403`), rate limit login `429` + `Retry-After`, upload aman (magic bytes + path-traversal + `nosniff`), error tanpa stack trace/`passwordHash`, repo bebas secret.
2. **Validasi**: semua DTO + global pipe aktif; query whitelist menolak nilai liar (`400`).
3. **Coverage**: `pnpm --dir backend test:cov` ≥ 70% (di luar `src/generated/**`); seluruh skenario wajib brief §9 tercakup; `test:e2e` lulus.
4. **Build hijau**: `pnpm build` backend & frontend exit 0; `pnpm lint` frontend exit 0.
5. **Dokumentasi lengkap**: README (setup, env, migrate/seed, test, ERD mermaid, mapping user story → endpoint → file, trade-off), `.env.example` lengkap, skrip demo di `prd.md`, catatan `youtube.link`.
6. **E2E dengan seed**: seluruh perintah DoD brief §12 berhasil; register → login → refresh → logout, CRUD + upload, search/cart/checkout/riwayat/cancel, email di Mailpit, update status + stok + email, dashboard — semuanya sesuai data seed.
