# Prosedur Operasional Standar Proyek (`skills.md`)

Buku panduan operasional (*Standard Operating Procedure*) yang **wajib diikuti** executor `backend` dan `frontend` saat menambah fitur, migrasi, endpoint, atau halaman pada proyek **E-Commerce Dashboard**.

> **Catatan M6:** M6 **bukan** fitur baru. SOP baru M6: (1) rate limit login (guard in-memory), (2) audit keamanan, (3) coverage ≥ 70%, dan (4) dokumentasi deliverable (README). SOP M1–M5 (auth, produk/upload, cart/checkout, order seller/inventory/email, dashboard) tetap berlaku sebagai referensi dan **tidak diulang penulisannya di sini** kecuali bagian yang dipertahankan.
>
> **Catatan Restyle (tema terang hangat editorial "Warm Editorial Minimal"):** restyle adalah **perubahan desain, bukan milestone fitur**. Token/warna/tipografi baru terpusat di `design.md` §2 dan direalisasikan sekali di `frontend/src/styles/globals.css` (`@theme` Tailwind 4). Tema: kanvas putih `#FFFFFF`, surface `#FFFFFF`, krem `#F4F2EF`, sand `#ECE6DE`, line `#EAE4DD`, ink `#151311`, espresso `#2E2824`; font Lexend (heading/nav, sentence case) + Outfit (body/tombol/harga). Semua komponen wajib memakai token semantik; **dilarang menambah warna mentah baru**. Route, kontrak API, dan *acceptance criteria* fungsional **tidak berubah**.

---

## 1. SOP Menambah Endpoint Backend (Route → DTO → Service → Mapper → Test)

1. **Definisikan DTO** (`src/<domain>/dto/*.dto.ts`): `class-validator`/`class-transformer`; `@Type(() => Number)` untuk query numerik; `@ApiProperty` untuk Swagger.
2. **Service memuat logika bisnis** (bukan Controller); operasi multi-tabel bungkus `this.prisma.$transaction(...)`.
3. **Pemeriksaan akses sumber daya**: record tidak ada → `NotFoundException` (`404`); ada tapi bukan milik user login → `ForbiddenException` (`403`).
4. **Mapper/select eksplisit** (jangan kembalikan entitas mentah); jangan bocorkan `passwordHash`/`tokenHash`/email customer.
5. **Controller**: default terproteksi `JwtAuthGuard`; `@Roles(Role.X)`; ambil user via `@CurrentUser()`.
6. **Test** pola AAA; uji sukses + gagal (`400`/`401`/`403`/`409`/`429`).

> M6 **tidak menambah endpoint**. Bila kelak ada endpoint baru, ikuti pola di atas.

---

## 2. SOP Menambah Halaman / Komponen Frontend (Pages Router)

1. File route di `src/pages/` (**dilarang** `app/`). Bungkus halaman berperan dengan `<ProtectedRoute allowedRoles={[...]}>`.
2. Skema Zod di `src/features/<domain>/schemas.ts` selaras DTO backend.
3. Data via `lib/api.ts`; `useQuery` untuk baca, `useMutation` untuk tulis + invalidasi.
4. Empat UI state (loading/error/empty/ready) + aksesibilitas (label, focus ring putih 2px offset 2px, kontras sesuai `design.md` §6).
5. Gaya visual mengikuti token `design.md` §2: header `bg-canvas border-b border-line` (putih, border bawah tipis, **tanpa garis aksen merah**); wordmark/heading Lexend `font-display` **sentence case** (tanpa uppercase/italic); kartu katalog = tile gambar `bg-subtle rounded-card` + info di bawah tile, kartu statistik/dashboard = `bg-subtle rounded-card`; kartu putih = `bg-surface border border-line`; tombol primer pill `bg-brand text-espresso-ink rounded-control`; sekunder pill putih/outline `border border-line bg-canvas text-ink`; badge status pill tint lembut + teks gelap + dot warna status; input `rounded-input` (12px); footer kartu `bg-espresso rounded-espresso` teks putih. **Jangan menambah warna mentah baru**; perubahan token hanya di `globals.css` dan harus lewat persetujuan `planner`.

> Restyle **tidak menambah halaman/komponen**: hanya meretemakan tampilan halaman M1–M5 ke tema terang hangat editorial (`design.md` §2). Route, data, kontrak API, dan perilaku fungsional **tidak berubah**. (Pengecualian visual statis: footer espresso dapat ditambahkan/diganti sebagai konten statis tanpa route/data baru.)

---

## 3. SOP Konfigurasi & Migrasi Database (Prisma 7)

1. Generator `provider = "prisma-client"`, `output = "../src/generated/prisma"`, `moduleFormat = "cjs"`; `prisma.config.ts`.
2. `PrismaService` memakai `Pool` + `PrismaPg` adapter; tutup koneksi saat shutdown.
3. Alur migrasi: `pnpm prisma generate` → `pnpm prisma migrate dev --name <nama>` → `pnpm prisma generate` → `pnpm prisma db seed`.
4. DB test: `DATABASE_URL="$TEST_DATABASE_URL" pnpm prisma migrate deploy`.
5. **Tidak ada migrasi baru di M6** (skema lengkap sejak M1).

---

## 4. SOP Penanganan Error, Loading, dan Empty State

### 4.1 Backend (`AllExceptionsFilter`)
- Struktur `{ statusCode, message, error, path, timestamp }` untuk **semua** status, termasuk `429`.
- Mapping Prisma: `P2002` → `409`, `P2025` → `404`; Multer `LIMIT_FILE_SIZE` → `413`.
- **M6 (hardening)**: stack trace hanya di-log server untuk `>=500`, **tidak pernah** di respons; jangan log/ekspos `passwordHash`/`tokenHash`/email customer non-requestor. Pesan validasi `class-validator` disajikan ringkas (array/string) tanpa detail internal.

### 4.2 Frontend
- `ApiError` di `lib/api.ts` (`statusCode`, `message`); tampilkan `loading` (skeleton), `error` (kotak + "Coba Lagi"), `empty` (ilustrasi + CTA), `ready`.

---

## 5. SOP M6-A: Rate Limit Login (Guard In-Memory)

1. **File**: `backend/src/common/guards/login-rate-limit.guard.ts` (implement `CanActivate`).
2. **Kunci**: `${request.ip}:${email}` (email dari `body.email` yang dinormalisasi lowercase; fallback ke `ip` saja bila tidak ada).
3. **Algoritma**: fixed-window per kunci — simpan `{ count, windowStart }` di `Map`; bila `now - windowStart >= window`, reset; bila `count >= max`, tolak; else `count++`. Bersihkan entri usang secara berkala (atau saat akses).
4. **Konfigurasi**: baca `LOGIN_RATE_LIMIT_MAX` (default `10`) dan `LOGIN_RATE_LIMIT_WINDOW_SECONDS` (default `900`) via `ConfigService`; keduanya `@IsOptional` di `env.validation.ts` (batas `1..1000` dan `1..86400`).
5. **Tolak**: `throw new HttpException({ statusCode: 429, message: 'Terlalu banyak percobaan login. Coba lagi nanti.', error: 'Too Many Requests' }, 429)` + set header `Retry-After` (detik tersisa).
6. **Terapkan**: `@UseGuards(LoginRateLimitGuard)` pada `POST /api/auth/login` dan `POST /api/auth/register`.
7. **Test**: unit guard (reset window, hitung, tolak saat lewat batas, `Retry-After`) + e2e (N percobaan → `429`; respons `200`/`401` tetap normal di bawah batas).

> **Tanpa dependensi baru** (ADR-16). In-memory = hilang saat restart & tidak terdistribusi; diterima untuk single-instance akademik.

---

## 6. SOP M6-B: Audit Keamanan (Ceklist Verifikasi)

1. **CORS**: `app.setup.ts` memakai `origin: resolveTrustedOrigins()` + `credentials: true`; pastikan `cors-origins.spec.ts` menguji origin tepercaya/tidak tepercaya; tidak ada `origin: true`/`'*'`.
2. **Cookie**: e2e auth menegaskan `Set-Cookie` refresh token berisi `HttpOnly`, `SameSite=Lax`, `Path=/api/auth`, tanpa `Domain`, dan `Secure` hanya bila `NODE_ENV=production`.
3. **Helmet**: `app.use(helmet())`; e2e menegaskan header `X-Content-Type-Options: nosniff` (juga melindungi penyajian upload).
4. **CSRF**: `CsrfMiddleware` menolak state-changing dengan `Sec-Fetch-Site: cross-site`/Origin tak tepercaya → `403`; e2e membuktikan.
5. **Validasi**: semua DTO `class-validator`; global pipe `whitelist`+`forbidNonWhitelisted`+`transform`; query whitelist enum → nilai liar `400`.
6. **Secret**: jalankan `grep -RniE "(SECRET|PASSWORD|TOKEN)\s*=\s*['\"][^'\"]+" backend frontend scripts README.md --exclude-dir=node_modules --exclude-dir=.next --exclude=*.example*` → hasil harus hanya placeholder/`dev_` (tidak ada secret produksi nyata). Pastikan `.env` di `.gitignore`.
7. **Upload**: `sniffImageType` (magic bytes), regex `SAFE_FILENAME`, `res.sendFile` lewat route + `nosniff`, batas `MAX_UPLOAD_MB`/`MAX_IMAGES_PER_PRODUCT`; test path traversal (`..%2f`) → `404`.
8. **Error**: tidak ada `console.log(passwordHash)`, tidak ada `stack` di body respons; filter hanya log stack server untuk `>=500`.

---

## 7. SOP M6-C: Coverage ≥ 70% & Skenario Wajib

1. Jalankan `pnpm --dir backend test:cov`; pastikan laporan `All files` ≥ 70% untuk statements/branches/functions/lines (di luar `src/generated/**`).
2. Pastikan skenario wajib brief §9 tercakup (cek daftar di `prd.md` US-M6-05):
   - upload auth `201`/tanpa auth `401`/non-image `400`/oversize `413`;
   - create valid `201`/tanpa field `400`; get by id `200`/`404`; update owner `200`/non-owner `403`; delete owner `200`; search+filter+pagination `200`;
   - register/login/refresh/logout; protected tanpa token `401`; role salah `403`; transisi invalid `409`; checkout stok kurang `400`; cancel mengembalikan stok.
3. Bila ada baris penting yang belum tercakup, tambah unit/e2e tanpa mengubah perilaku produksi.
4. Catat bukti output coverage di `.workflow/execution-backend.md`.

---

## 8. SOP M6-D: Dokumentasi Deliverable (README + ERD + Mapping + Trade-off)

`README.md` (pemilik: `backend`) wajib memuat, di luar bagian setup/env/migrate/seed/test yang sudah ada:
1. **ERD (mermaid)** — diagram `erDiagram` semua entitas (sama dengan `architecture.md` §4).
2. **Mapping user story → endpoint → file** — tabel per user story (1–10 + fondasi) ke endpoint dan file kunci (selaras `prd.md` §5).
3. **Trade-off** — minimal 4 topik: (a) JWT storage (access di memori vs localStorage; refresh `HttpOnly` cookie), (b) upload (disk lokal + magic bytes vs penyimpanan eksternal), (c) Prisma vs TypeORM, (d) Next.js Pages Router vs App Router.
4. **Akun seed** (`seller@example.com`/`Password123`, `customer@example.com`/`Password123`).
5. **Catatan `youtube.link`** diisi manual setelah rekaman (tanpa placeholder palsu).
6. **`.env.example`** backend & frontend lengkap (termasuk `LOGIN_RATE_LIMIT_*`), tanpa secret nyata.

---

## 9. Perintah Build, Lint, dan Test serta Cara Membaca Kegagalan

| Sisi | Perintah | Ekspektasi |
|---|---|---|
| Infrastruktur | `bash scripts/services-up.sh` | `fp-postgres` & `fp-mailpit` sehat. |
| Backend Generate/Migrate | `pnpm --dir backend prisma generate && pnpm --dir backend prisma migrate deploy` | Client ter-generate, tabel terbentuk. |
| Backend Seed | `pnpm --dir backend prisma db seed` | Seller, customer, kategori, produk masuk. |
| Backend Build | `pnpm --dir backend build` | `backend/dist` terbentuk, exit `0`. |
| Backend Test | `pnpm --dir backend test && pnpm --dir backend test:e2e` | Suite hijau (termasuk rate limit & keamanan). |
| Backend Coverage | `pnpm --dir backend test:cov` | ≥ 70% (di luar `src/generated/**`). |
| Frontend Build/Lint | `pnpm --dir frontend build && pnpm --dir frontend lint` | exit `0`, tanpa error TS/lint. |

**Diagnosis umum (tambahan M6):**
- `Cannot find module '.../generated/prisma/client'` → `pnpm prisma generate`.
- Cookie tidak terkirim di Supertest → pakai helper `setupApp(app)` bersama `main.ts` & test; `--runInBand` untuk DB test.
- **Rate limit tidak terpicu** → pastikan guard terpasang via `@UseGuards` di controller auth dan `ConfigService` mengembalikan nilai benar; periksa kunci `ip+email` konsisten antar request.
- **`429` tidak muncul di e2e** → pastikan window default (`900s`) tidak terlalu besar untuk test; injeksi nilai kecil via `ConfigService` mock atau `LOGIN_RATE_LIMIT_*` pada env test.
- **Header keamanan hilang** → pastikan `helmet()` dipasang di `setupApp` sebelum route; `nosniff` muncul di semua respons.
- **Coverage di bawah 70%** → buka `coverage/lcov-report/index.html`, cari file `src/` (non-`generated`) dengan coverage rendah, tambah unit test.

---

## 10. Checklist Sebelum Menyerahkan Pekerjaan ke Validator

- [ ] Tidak ada file diubah di luar batas kepemilikan di `agents.md`.
- [ ] Tidak ada fitur baru (M6): tidak ada endpoint/halaman baru, tidak ada cron `@nestjs/schedule`, tidak ada dependensi baru.
- [ ] Rate limit login aktif + `429` + `Retry-After` + env tervalidasi + `.env.example` lengkap.
- [ ] CORS/cookie/helmet/CSRF/upload/error terverifikasi (test/inspeksi); tanpa secret di repo.
- [ ] `pnpm build` (kedua sisi), `test`, `test:e2e`, `test:cov` (≥ 70%), `lint` (frontend) dijalankan nyata dan output dicatat.
- [ ] README lengkap (ERD, mapping, trade-off, akun seed, catatan `youtube.link`).
- [ ] Seluruh perintah dicatat di `.workflow/execution-*.md`.
