# Deploy NiagaGrid — Vercel + Render + Neon (Free Tier)

Arsitektur deploy:

| Bagian | Layanan | Root directory |
| --- | --- | --- |
| Frontend Next.js | Vercel Hobby | `frontend` |
| Backend NestJS | Render Free Web Service (`render.yaml`) | `backend` |
| PostgreSQL | Neon Free | — |

Browser hanya mengakses domain Vercel. Request `/api/*` diteruskan oleh rewrite Next.js ke backend Render, sehingga refresh-token cookie (`HttpOnly`, `SameSite=Lax`, `Secure`) tetap bekerja sebagai same-origin.

## 1. Database — Neon

Project Neon `winter-night-79582150` (organisasi `org-cold-mode-63707657`) sudah terhubung ke repo ini lewat `neon init`. Kredensial branch `production` tersimpan di `.env.local` (tidak di-commit) dengan key `DATABASE_URL` dan `DATABASE_URL_UNPOOLED`. Migrasi (11 migrasi) dan seed sudah dijalankan ke database tersebut.

Jika perlu membuat project Neon baru dari nol:

1. Buat project di [neon.tech](https://neon.tech), lalu salin connection string PostgreSQL (gunakan koneksi **direct**, bukan pooled, agar migrasi Prisma aman).
2. Dari folder `backend` di komputer lokal, jalankan migrasi dan seed ke database Neon:

```bash
cd backend
export DATABASE_URL="postgresql://USER:PASSWORD@HOST/neondb?sslmode=require"
pnpm prisma migrate deploy
pnpm prisma db seed
```

Seed membuat 16 seller, 1 customer, kategori, produk, dan voucher demo (lihat akun di README utama). Lewati `db seed` jika tidak ingin data demo.

## 2. Backend — Render

1. Push repo ke GitHub, lalu di [dashboard.render.com](https://dashboard.render.com) pilih **New → Blueprint** dan hubungkan repo `ItsDannz/niaga_grid`. Render membaca `render.yaml` di root repo.
2. Isi environment variable yang bertanda `sync: false`:

| Key | Nilai |
| --- | --- |
| `DATABASE_URL` | Connection string Neon dari langkah 1 |
| `JWT_ACCESS_SECRET` | String acak minimal 32 karakter, mis. hasil `openssl rand -base64 48` |
| `CORS_ORIGIN` | Domain Vercel, mis. `https://niaga-grid.vercel.app` (boleh diisi setelah langkah 3) |

3. Deploy. Render menjalankan `pnpm prisma migrate deploy && pnpm start:prod` saat start.
4. Cek kesehatan: `https://<nama-service>.onrender.com/api/health` harus mengembalikan `{"status":"ok","database":"up"}`. Swagger tersedia di `/api/docs`.

Jika membuat service manual (bukan Blueprint), gunakan pengaturan yang sama seperti `render.yaml`: root `backend`, build command `corepack enable && pnpm install --frozen-lockfile --prod=false && pnpm prisma generate && pnpm build`, start command `pnpm prisma migrate deploy && pnpm start:prod`, health check `/api/health`.

## 3. Frontend — Vercel

1. Di [vercel.com](https://vercel.com) pilih **Add New → Project**, import repo `ItsDannz/niaga_grid`.
2. Atur **Root Directory** ke `frontend` (framework terdeteksi Next.js).
3. Tambahkan environment variable (untuk Production, Preview, Development):

| Key | Nilai |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `/api` |
| `NEXT_PUBLIC_API_PROXY_TARGET` | `https://<nama-service>.onrender.com` (tanpa slash di akhir) |
| `NEXT_PUBLIC_GEOAPIFY_API_KEY` | opsional |

4. Deploy, lalu salin domain Vercel (mis. `https://niaga-grid.vercel.app`) ke `CORS_ORIGIN` di Render dan redeploy backend.
5. Buka domain Vercel dan uji login/register, katalog, keranjang, checkout, serta upload gambar.

## Catatan free tier

- **Cold start**: service Render free tidur setelah idle; request pertama bisa lambat 30–60 detik.
- **Upload ephemeral**: file di `backend/uploads/` hilang saat restart/redeploy. Untuk penyimpanan permanen perlu pindah ke object storage (Cloudflare R2 / Supabase Storage).
- **Email**: Mailpit tidak berjalan di cloud; email transaksional gagal terkirim tanpa menggagalkan transaksi. Untuk email nyata perlu dukungan SMTP auth/TLS (mis. Resend/Brevo).
- **Auto deploy**: setiap push ke branch `main` otomatis memicu deploy ulang di Render dan Vercel.
