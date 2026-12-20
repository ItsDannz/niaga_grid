# Deploy NiagaGrid — Vercel + Neon (Free Tier, Tanpa Kartu)

Arsitektur utama:

| Bagian | Layanan | Root directory |
| --- | --- | --- |
| Frontend Next.js | Vercel Hobby | `frontend` |
| Backend NestJS | Vercel Serverless Function (`backend/vercel.json` + `backend/api/[...path].js`) | `backend` |
| PostgreSQL | Neon Free | — |

Semua berjalan di Vercel + Neon sehingga tidak perlu verifikasi kartu kredit. Browser hanya mengakses domain Vercel; request `/api/*` diteruskan oleh rewrite Next.js ke backend, sehingga refresh-token cookie (`HttpOnly`, `SameSite=Lax`, `Secure`) tetap bekerja sebagai same-origin.

## 1. Database — Neon

Project Neon `winter-night-79582150` (organisasi `org-cold-mode-63707657`) sudah terhubung ke repo ini lewat `neon init`. Kredensial branch `production` tersimpan di `.env.local` (tidak di-commit) dengan key `DATABASE_URL` (pooled) dan `DATABASE_URL_UNPOOLED` (direct). Semua 11 migrasi dan seed sudah dijalankan ke database tersebut.

Jika perlu membuat project Neon baru dari nol:

1. Buat project di [neon.tech](https://neon.tech), lalu salin connection string PostgreSQL.
2. Dari folder `backend` di komputer lokal, jalankan migrasi dan seed ke database Neon (gunakan koneksi **direct**):

```bash
cd backend
export DATABASE_URL="postgresql://USER:PASSWORD@HOST/neondb?sslmode=require"
pnpm prisma migrate deploy
pnpm prisma db seed
```

Seed membuat 16 seller, 1 customer, kategori, produk, dan voucher demo (lihat akun di README utama). Lewati `db seed` jika tidak ingin data demo.

## 2. Backend — Vercel (root `backend`)

1. Di [vercel.com](https://vercel.com) pilih **Add New → Project**, import repo `ItsDannz/niaga_grid`.
2. Atur **Root Directory** ke `backend`. Biarkan Framework Preset terdeteksi otomatis (Other/Node.js); `backend/vercel.json` sudah mengatur build command dan bundling `dist/` + `prisma/seed-assets/`.
3. Tambahkan environment variable untuk Production (dan Preview bila perlu):

| Key | Nilai |
| --- | --- |
| `DATABASE_URL` | Connection string **pooled** dari `.env.local` (Neon Console → Connect → Pooled) |
| `JWT_ACCESS_SECRET` | String acak minimal 32 karakter, mis. hasil `openssl rand -base64 48` |
| `JWT_ACCESS_EXPIRES_IN` | `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | `7` |
| `CORS_ORIGIN` | Domain frontend Vercel, mis. `https://niaga-grid.vercel.app` (boleh diisi setelah langkah 3) |
| `UPLOAD_DIR` | `/tmp/uploads` |
| `MAX_UPLOAD_MB` | `4` (batas body Vercel 4.5 MB) |
| `MAX_IMAGES_PER_PRODUCT` | `5` |
| `LOGIN_RATE_LIMIT_MAX` | `10` |
| `LOGIN_RATE_LIMIT_WINDOW_SECONDS` | `900` |
| `MAIL_HOST` | `127.0.0.1` |
| `MAIL_PORT` | `1025` |
| `MAIL_FROM` | `no-reply@niagagrid.local` |
| `MAIL_FROM_NAME` | `NiagaGrid` |
| `NODE_ENV` | `production` |

4. Deploy, lalu cek `https://<backend>.vercel.app/api/health` → harus `{"status":"ok","database":"up"}`. Swagger ada di `/api/docs`.

### Alternatif backend: Render (butuh verifikasi kartu)

Jika bersedia verifikasi kartu di Render, gunakan `render.yaml` di root repo: **New → Blueprint** → pilih repo → isi `DATABASE_URL` (direct/unpooled), `JWT_ACCESS_SECRET`, `CORS_ORIGIN`. Render menjalankan `pnpm prisma migrate deploy && pnpm start:prod` dan health check `/api/health`.

## 3. Frontend — Vercel (root `frontend`)

1. Di Vercel pilih **Add New → Project**, import repo `ItsDannz/niaga_grid` lagi (project terpisah dari backend).
2. Atur **Root Directory** ke `frontend` (framework terdeteksi Next.js).
3. Tambahkan environment variable untuk Production, Preview, dan Development:

| Key | Nilai |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `/api` |
| `NEXT_PUBLIC_API_PROXY_TARGET` | `https://<backend>.vercel.app` (tanpa slash di akhir) |
| `NEXT_PUBLIC_GEOAPIFY_API_KEY` | opsional |

4. Deploy, lalu salin domain frontend (mis. `https://niaga-grid.vercel.app`) ke `CORS_ORIGIN` di project backend dan redeploy backend.
5. Buka domain frontend dan uji login/register, katalog, keranjang, checkout, serta upload gambar.

## Catatan free tier / serverless

- **Cold start**: function Vercel bisa lambat beberapa detik saat pertama kali dipanggil.
- **Upload ephemeral**: file di `/tmp/uploads` hanya bertahan selama instance function hidup. Gambar seed disalin ulang dari `prisma/seed-assets/` saat cold start, tetapi gambar yang diunggah pengguna bisa hilang. Untuk penyimpanan permanen perlu object storage (Neon Object Storage / Cloudflare R2 / Supabase Storage).
- **Email**: Mailpit tidak berjalan di cloud; email transaksional gagal terkirim tanpa menggagalkan transaksi. Untuk email nyata perlu dukungan SMTP auth/TLS (mis. Resend/Brevo).
- **Rate limit** login bersifat in-memory per instance function.
- **Auto deploy**: setiap push ke branch `main` otomatis memicu deploy ulang di Vercel.
