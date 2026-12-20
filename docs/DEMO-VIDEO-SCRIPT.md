# Naskah & Panduan Rekaman Video Demo — NiagaGrid

Dokumen ini adalah naskah siap pakai untuk merekam video demo final proyek
E-Commerce Dashboard (Advanced). Estimasi durasi total **20–25 menit**
(segmen bertanda `[OPSIONAL]` bisa dipotong jika ada batas durasi).

> **Fokus penilaian:** kualitas kode, arsitektur, dan pemahaman konsep framework
> — bukan sekadar mencentang semua fitur. Karena itu, di setiap segmen
> **jelaskan keputusan dan alasannya**: masalah apa yang diselesaikan,
> alternatif yang dipertimbangkan, kenapa memilih pendekatan ini, dan apa
> trade-off-nya. Jangan terburu-buru mengejar semua fitur; lebih baik beberapa
> bagian dijelaskan mendalam daripada semua fitur hanya ditunjukkan sekilas.

Deliverable yang direkam:
- **Wajah terlihat** (webcam overlay, idealnya tampil selama seluruh video).
- **Demo tiap user story** (10 user story + fondasi auth + hardening M6).
- **Penjelasan kode kunci** (buka file di editor saat menjelaskan).
- Upload ke YouTube **Unlisted**, lalu isi `youtube.link` secara manual.

---

## 1. Persiapan Sebelum Rekam

### 1.1 Aplikasi & Data

```bash
cd /home/zdann/Documents/pbkk/fp

# 1) Infrastruktur (PostgreSQL 16 + Mailpit)
bash scripts/services-up.sh

# 2) Pastikan DB dev & seed bersih/idempoten
cd backend
pnpm prisma migrate deploy
pnpm prisma db seed
cd ..

# 3) Pastikan backend & frontend berjalan
curl -s -o /dev/null -w "backend %{http_code}\n" http://localhost:3000/api/health
curl -s -o /dev/null -w "frontend %{http_code}\n" http://localhost:3001/
```

Jika backend belum jalan (JANGAN jalankan `pnpm build` saat watcher aktif):

```bash
( cd backend && nohup setsid pnpm start:dev > /tmp/opencode/be-dev.log 2>&1 < /dev/null & )
```

### 1.2 Setup OBS / Perekam

- Resolusi kanvas **1920×1080**, 30 fps, format MP4/MKV.
- **Scene 1 — Layar + Wajah**: screen capture browser/editor + webcam overlay
  di pojok kanan-bawah (jangan menutupi tombol utama).
- **Scene 2 — Layar Penuh**: untuk terminal/editor saat penjelasan kode.
- Audio mikrofon aktif; rekam suara percobaan 10 detik lalu putar ulang.
- Matikan notifikasi desktop, Slack/WhatsApp, dan sensor data pribadi.
- Browser: jendela maksimal, zoom 100–110%, tanpa tab pribadi lain.
- Siapkan tab berikut:
  1. `http://localhost:3001` — aplikasi.
  2. `http://localhost:8025` — Mailpit.
  3. `http://localhost:3000/api/docs` — Swagger.
  4. `http://localhost:3000/api/health` — health check.
- Siapkan VS Code di folder proyek untuk membuka file kode yang disebut.

### 1.3 Akun Demo

| Peran | Email | Password |
|---|---|---|
| Seller utama | `seller@example.com` | `Password123` |
| Seller dummy | `seller2@example.com` … `seller16@example.com` | `Password123` |
| Customer | `customer@example.com` | `Password123` |

### 1.4 Data Demo yang Disiapkan Sebelum Rekam

- Customer sedang login (`customer@example.com`) dan sudah memiliki 1–2 order
  (atau buat baru saat rekaman).
- Seller sedang login di jendela kedua / nanti saat segmen seller.
- Rekam dalam beberapa potongan (cut) jika perlu; urutan tetap sesuai naskah.

---

## 2. Peta Segmen & Waktu

| # | Waktu | Segmen | User Story |
|---|---|---|---|
| 1 | 0:00–0:50 | Pembuka & wajah | — |
| 2 | 0:50–2:20 | Arsitektur singkat + struktur repo | — |
| 3 | 2:20–4:10 | Auth: register, login, refresh cookie, RBAC, logout | Fondasi M1 |
| 4 | 4:10–5:55 | Seller CRUD produk + upload gambar | US-1 |
| 5 | 5:55–7:25 | Katalog publik: search, filter, sort, pagination, detail | US-2 |
| 6 | 7:25–8:35 | Cart: tambah, ubah qty, hapus | US-3 |
| 7 | 8:35–10:25 | Checkout atomik + ongkir + voucher + email | US-4 |
| 8 | 10:25–11:25 | Riwayat & detail order customer | US-6 |
| 9 | 11:25–12:45 | Seller kelola order + matriks status + email | US-5 |
| 10 | 12:45–14:00 | Inventory & low-stock alert | US-8 |
| 11 | 14:00–15:00 | Cancel order (customer & seller) stok kembali | US-9 |
| 12 | 15:00–15:55 | Email notifikasi (Mailpit) | US-10 |
| 13 | 15:55–17:10 | Dashboard penjualan | US-7 |
| 14 | 17:10–18:30 | Hardening keamanan M6 + coverage | M6 |
| 15 | 18:30–20:30 | `[OPSIONAL]` Fitur tambahan (pilih maks 3) | Nilai tambah |
| 16 | 20:30–21:15 | Penutup + refleksi keputusan arsitektur | — |

> Waktu di atas adalah panduan, bukan target kaku. Jika ada bagian yang ingin
> dijelaskan lebih dalam (misalnya transaksi checkout atau auth), potong
> segmen `[OPSIONAL]` dan kurangi fitur yang tidak sempat didemokan.

---

## 3. Naskah Lengkap

### Segmen 1 — Pembuka & Wajah (0:00–0:50)

**Tampilan:** webcam + layar aplikasi atau slide judul sederhana.

**Narasi:**
> “Halo, selamat datang di demo NiagaGrid, aplikasi E-Commerce Dashboard
> untuk tugas Framework Programming level Advanced. Saya [Nama Anda], NRP
> [NRP]. Di video ini saya akan mendemokan seluruh alur: autentikasi,
> katalog produk, keranjang, checkout, pengelolaan order oleh penjual,
> inventaris, email transaksional, dashboard penjualan, pembatalan order,
> dan hardening keamanan. Saya juga akan menjelaskan kode kunci di balik
> setiap fitur.”

**Aksi:** tunjukkan webcam jelas, lalu buka `http://localhost:3001`.

---

### Segmen 2 — Arsitektur Singkat (0:50–2:20)

**Aksi:** buka VS Code, tunjukkan struktur folder `backend/src`, `frontend/src`,
`README.md` (bagian ERD & mapping).

**Narasi:**
> “Proyek ini monorepo sederhana. Backend memakai NestJS 12, Prisma 7, dan
> PostgreSQL 16. Frontend memakai Next.js 16 Pages Router, React 19,
> TanStack Query untuk server state, React Hook Form dengan Zod untuk form,
> Tailwind CSS, dan Recharts untuk grafik.
>
> Backend dibagi per domain: auth, products, cart, orders, inventory,
> dashboard, uploads, mail, dan modul pendukung lain. Controller dibuat tipis,
> logika ada di service, query data lewat Prisma. Frontend memakai `src/pages`,
> komponen di `src/components`, hooks query di `src/features`, dan satu API
> client terpusat di `src/lib/api.ts`.
>
> Untuk keamanan, `setupApp()` di `backend/src/app.setup.ts` memasang prefix
> `/api`, cookie parser, Helmet, CORS allowlist dengan credentials, global
> `ValidationPipe` dengan `whitelist` dan `forbidNonWhitelisted`, exception
> filter seragam, serta Swagger di `/api/docs`.”

**Kode yang ditunjukkan (singkat):**
- `backend/src/app.setup.ts`
- `backend/src/app.module.ts`
- `frontend/src/lib/api.ts`
- `frontend/next.config.ts` (rewrites `/api/*` ke backend :3000)

**Alasan keputusan yang ditekankan:**
- **Monolith modular, bukan microservice.** Untuk skala tugas ini, satu proses
  NestJS dengan modul per domain lebih mudah dijalankan, di-debug, dan
  dijelaskan. Modul memberi batas tanggung jawab tanpa biaya operasional
  jaringan. Microservice akan menambah kompleksitas deployment dan distributed
  transaction yang tidak sebanding.
- **NestJS: DI container + module.** Controller bergantung pada service lewat
  constructor injection, sehingga dependensi eksplisit dan mudah di-mock saat
  test. Cross-cutting concern (auth, role, validasi, format error) dipasang
  sekali secara global, bukan disalin di tiap handler.
- **Pemisahan tanggung jawab.** Controller hanya menerima request dan
  memanggil service; service memegang aturan bisnis dan transaksi; Prisma
  mengakses data. Perubahan aturan bisnis tidak menyentuh lapisan HTTP.
- **Frontend memisahkan server state dan UI state.** TanStack Query mengurus
  cache, refetch, dan invalidasi data dari API; React state hanya untuk hal
  UI seperti buka/tutup modal. Ini menghindari `useEffect` fetch manual yang
  rawan race condition.
- **Rewrites `/api/*`.** Browser melihat origin yang sama (`localhost:3001`),
  sehingga cookie `HttpOnly` bekerja tanpa masalah cross-site dan URL backend
  tidak di-hardcode di komponen.

---

### Segmen 3 — Autentikasi, Cookie, & RBAC (2:20–4:10)

**Aksi:**
1. Buka `/register` → daftar akun baru atau tunjukkan pilihan peran
   **Pembeli/Customer** vs **Penjual/Seller**.
2. Login sebagai `customer@example.com` / `Password123`.
3. Buka DevTools → Application → Cookies → tunjukkan `refresh_token`:
   `HttpOnly` (tidak terbaca JavaScript), `SameSite=Lax`, `Path=/api/auth`,
   tanpa `Domain`.
4. Buka tab Network saat login/refresh → tunjukkan `Set-Cookie` dan request
   `/api/auth/refresh`.
5. Reload halaman → sesi pulih via refresh token.
6. Coba akses halaman seller `/seller/index` sebagai customer → ditolak.
7. Logout → cookie dihapus.
8. (Opsional) tunjukkan 401 tanpa token lewat curl/terminal.

**Narasi:**
> “Autentikasi memakai Argon2id untuk hash password. Saat login, server
> menerbitkan access token berumur 15 menit dan refresh token 7 hari. Access
> token hanya disimpan di memori React, sedangkan refresh token disimpan di
> cookie HttpOnly dengan SameSite Lax dan Secure saat production. Saat halaman
> di-reload, frontend memanggil endpoint refresh untuk mendapatkan access token
> baru, dengan rotasi refresh token dan deteksi reuse.
>
> `JwtAuthGuard` dipasang global, sehingga semua route wajib terautentikasi
> kecuali yang ditandai `@Public()`. `RolesGuard` memeriksa `@Roles()` untuk
> customer atau seller. Tanpa token hasilnya 401, sedangkan peran yang salah
> atau resource milik orang lain menghasilkan 403.”

**Kode yang ditunjukkan:**
- `backend/src/auth/auth.service.ts` — register, login, refresh rotation,
  logout/revoke, Argon2.
- `backend/src/common/cookies.ts` — opsi cookie refresh token.
- `backend/src/common/guards/jwt-auth.guard.ts`,
  `roles.guard.ts`, `login-rate-limit.guard.ts` (singkat).
- `backend/src/common/middleware/csrf.middleware.ts`.
- `frontend/src/lib/api.ts` — access token di memori + auto refresh.

**Alasan keputusan yang ditekankan:**
- **Access token di memori, refresh token di cookie HttpOnly.** Access token
  tidak bisa dibaca `localStorage` oleh XSS; refresh token tidak bisa dibaca
  JavaScript sama sekali. Trade-off-nya: reload menghapus access token dari
  memori, sehingga aplikasi harus memanggil `/auth/refresh` saat start.
  `localStorage` lebih sederhana tetapi rentan pencurian token.
- **Refresh token disimpan sebagai hash, dirotasi, dan reuse terdeteksi.**
  Jika cookie lama dipakai lagi setelah rotasi, seluruh sesi dicabut. Ini
  membatasi dampak jika token bocor. Logout merevoke token di database, bukan
  sekadar menghapus cookie di browser.
- **Guard global dengan `@Public()` = default-deny.** Route baru otomatis
  terlindungi kecuali secara eksplisit dibuka. `RolesGuard` dipasang setelah
  `JwtAuthGuard`, sehingga semantik status jelas: belum login → **401**,
  sudah login tapi peran salah → **403**.
- **Argon2id** dipilih karena tahan terhadap serangan GPU/ASIC dan merupakan
  rekomendasi OWASP; parameter memory/time dikonfigurasi. Saat email tidak
  ditemukan, login tetap menjalankan verifikasi terhadap hash dummy agar waktu
  respons tidak membocorkan keberadaan akun.



---

### Segmen 4 — US-1: Seller CRUD Produk + Upload (4:10–5:55)

**Aksi:**
1. Logout customer, login `seller@example.com` / `Password123`.
2. Buka **Ruang Kerja Penjual → Kelola Produk**.
3. Klik **Tambah Produk** → isi nama, kategori, harga, stok, deskripsi →
   tampilkan validasi error saat field kosong.
4. Unggah 2–3 gambar JPEG/PNG/WebP → simpan → tunjukkan produk masuk daftar,
   SKU & slug otomatis.
5. Edit produk → ubah harga/stok → simpan.
6. Hapus produk demo → konfirmasi → produk hilang.
7. (Opsional) tunjukkan percobaan upload file non-gambar → pesan 400.

**Narasi:**
> “Seller dapat membuat, membaca, memperbarui, dan menghapus produk miliknya.
> DTO memvalidasi name, description, price harus lebih dari nol, stock minimal
> nol, dan kategori. SKU dan slug dibuat otomatis oleh server.
>
> Upload memakai Multer dengan batas 5 MB per file dan maksimal 5 gambar per
> produk. Tipe file tidak hanya dicek dari mimetype, tetapi dari magic bytes.
> Nama file diacak dan disimpan di folder `uploads` di luar bundle publik,
> lalu disajikan lewat route terkontrol dengan header `nosniff`. Saat produk
> atau gambar dihapus, file di disk juga dihapus. Seller lain yang mencoba
> mengubah produk ini mendapat 403, dan produk yang tidak ada mendapat 404.”

**Kode yang ditunjukkan:**
- `backend/src/products/products.controller.ts`, `products.service.ts`
- `backend/src/products/dto/create-product.dto.ts`
- `backend/src/uploads/uploads.service.ts`,
  `magic-bytes.ts`, `upload-options.ts`
- `backend/src/products/product-identity.ts` — SKU/slug.

**Alasan keputusan yang ditekankan:**
- **Otorisasi kepemilikan dicek di server pada query.** Walaupun UI
  menyembunyikan tombol, setiap update/delete memfilter `sellerId` milik user
  dari JWT — bukan dari body request. Ini mencegah IDOR.
- **Validasi berlapis di boundary.** DTO + `ValidationPipe` global menolak
  field asing (`forbidNonWhitelisted`) dan tipe salah sebelum masuk service;
  service tetap memeriksa aturan bisnis (mis. harga > 0, stok ≥ 0).
- **Upload: magic bytes, nama acak, penyajian terkontrol.** `mimetype` dari
  klien mudah dipalsukan. File disimpan di luar public bundle dan disajikan
  lewat route yang menetapkan `Content-Type` serta `nosniff`, sehingga file
  tidak bisa dieksekusi sebagai HTML/script. Nama acak mencegah path traversal
  dan bentrok nama.
- **SKU/slug dibuat server** agar invariant unik konsisten, bukan bergantung
  pada input klien.
- **Menghapus produk menghapus file gambar** untuk mencegah file yatim
  menumpuk di disk.

---

### Segmen 5 — US-2: Katalog Publik (5:55–7:25)

**Aksi:**
1. Logout / buka jendela incognito → halaman publik tetap bisa diakses.
2. Buka `/catalog` → ketik pencarian (mis. `headphone`), pilih kategori
   **Fashion**, atur filter harga, stok, urutkan berdasarkan harga/terbaru/
   terpopuler, ganti halaman.
3. Buka detail produk `/products/<slug>` → tunjukkan galeri, harga, stok,
   jumlah terjual, info pengiriman, dan ulasan pembeli.
4. Tunjukkan bahwa tombol admin/seller tidak muncul tanpa login.

**Narasi:**
> “Katalog publik hanya menampilkan produk aktif. Endpoint `GET /api/products`
> menerima query `q` untuk mencari nama atau deskripsi case-insensitive,
> `category`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, dan `limit`
> maksimal 50. Semua query divalidasi DTO dan nilainya memakai whitelist.
> Respons selalu berisi `data` dan `meta` berisi total, page, limit, dan
> totalPages.
>
> Halaman detail menampilkan galeri gambar, deskripsi, informasi toko, jumlah
> terjual, ulasan pembeli terverifikasi, serta tombol favorit dan chat penjual
> untuk customer yang login.”

**Kode yang ditunjukkan:**
- `backend/src/products/dto/query-products.dto.ts`
- `backend/src/products/products.service.ts` — filter/sort/pagination.
- `frontend/src/pages/catalog.tsx`,
  `frontend/src/features/products/queries.ts`.

**Alasan keputusan yang ditekankan:**
- **DTO query + whitelist.** Sort, filter, dan limit hanya menerima nilai yang
  diizinkan. `limit` dibatasi (maks 50) dan `page ≥ 1` untuk mencegah query
  berat tak sengaja. Ini contoh pemanfaatan `class-transformer` untuk konversi
  tipe query string dan `class-validator` untuk validasi.
- **Pagination di server.** Database hanya mengembalikan satu halaman, bukan
  seluruh tabel, lalu menghitung `total` terpisah untuk `meta`. Respons
  konsisten `{ data, meta }` memudahkan frontend.
- **Index untuk kolom filter/sort.** Pencarian dan pengurutan tidak memindai
  seluruh tabel saat data bertumbuh.
- **State URL + TanStack Query.** Filter disimpan di query string agar bisa
  dibagikan/di-refresh; TanStack Query meng-cache per kombinasi query dan
  `placeholderData` menjaga daftar lama tetap tampil selama halaman baru
  dimuat, sehingga UI tidak berkedip.

---

### Segmen 6 — US-3: Cart (7:25–8:35)

**Aksi:**
1. Login `customer@example.com`.
2. Buka detail produk → **Tambah ke Keranjang** (2 produk berbeda).
3. Buka `/cart` → ubah qty, tunjukkan total berubah dan dihitung server.
4. Coba qty melebihi stok → validasi menolak.
5. Hapus satu item → total diperbarui.

**Narasi:**
> “Cart dimiliki per customer. Menambah item, mengubah quantity, menghapus
> item, dan melihat cart semuanya butuh token customer. Server menolak quantity
> yang melebihi stok dan selalu menghitung ulang total di sisi server, bukan
> mempercayai total dari klien. Semua akses cart milik customer lain akan
> mendapat 403.”

**Kode yang ditunjukkan:**
- `backend/src/cart/cart.service.ts`
- `frontend/src/features/cart/`, `frontend/src/pages/cart.tsx`

**Alasan keputusan yang ditekankan:**
- **Server sebagai sumber kebenaran.** Harga dan total selalu dihitung ulang
  dari database; klien tidak pernah mengirim total yang dipercaya.
- **Kepemilikan dari JWT.** `customerId` diambil dari token, bukan dari body,
  sehingga customer tidak bisa mengubah cart orang lain.
- **Validasi qty terhadap stok dua lapis.** Dicek saat menambah/mengubah cart
  untuk umpan balik cepat, dan dicek ulang secara atomik saat checkout untuk
  menutup race condition.

---

### Segmen 7 — US-4: Checkout Atomik (8:35–10:25)

**Persiapan:** pastikan customer sudah klaim voucher harian atau punya voucher
(buka `/vouchers` → klaim/tukar kode), dan cart berisi minimal 1 produk.

**Aksi:**
1. Buka `/checkout`.
2. Isi alamat: nama, telepon, alamat, kota, provinsi, kode pos. Gunakan peta
   Leaflet: cari alamat atau **Gunakan Lokasi Saya**, klik peta, drag marker.
3. Tunjukkan estimasi ongkir otomatis muncul setelah kota diisi (tarif per
   toko: sekota Rp10.000, seprovinsi Rp18.000, beda provinsi Rp30.000).
4. Pilih voucher (mis. Gratis Ongkir) → tunjukkan diskon dan total berubah.
5. Pilih metode pembayaran (Transfer Bank / QRIS / COD).
6. Klik **Buat Pesanan** → diarahkan ke halaman sukses/detail order.
7. Buka Mailpit → tunjukkan email konfirmasi order.
8. Tunjukkan di detail order: kartu Pembayaran & Estimasi Pengiriman, rincian
   Subtotal → Ongkir → Diskon → Total, dan tombol **Bayar Sekarang
   (Simulasi)** (jika ingin, klik untuk mengubah status pembayaran menjadi
   PAID).
9. Buka DB/Prisma Studio atau halaman seller nanti untuk bukti stok berkurang.

**Narasi:**
> “Checkout membuat order dari cart dalam satu transaksi Prisma. Di dalam
> transaksi, server memeriksa ulang stok, membuat order dan order item,
> mengurangi stok, menambah soldCount, mengosongkan cart, dan menandai voucher
> terpakai. Jika stok kurang atau cart kosong, seluruh transaksi dibatalkan
> dan mengembalikan 400.
>
> Nomor order memakai format ORD-YYYYMMDD-XXXXXX dan unik. Status awal
> PENDING dengan pembayaran UNPAID. Ongkir dihitung di server berdasarkan
> kota/provinsi toko dan alamat customer, lalu total akhir adalah subtotal
> ditambah ongkir dikurangi diskon. Email konfirmasi dikirim setelah transaksi
> berhasil dan bersifat best-effort, jadi kegagalan email tidak menggagalkan
> order.”

**Kode yang ditunjukkan:**
- `backend/src/orders/orders.service.ts` — bagian `create` /
  `$transaction`.
- `backend/src/orders/order-number.ts`
- `backend/src/shipping/shipping.service.ts`
- `backend/src/vouchers/vouchers.service.ts` (singkat)
- `frontend/src/components/orders/CheckoutForm.tsx`

**Alasan keputusan yang ditekankan:**
- **Transaksi database untuk konsistensi.** Checkout menyentuh beberapa tabel
  (order, order item, product, cart, voucher). Jika salah satu langkah gagal,
  semuanya di-rollback. Alternatif tanpa transaksi bisa menghasilkan stok
  berkurang tetapi order tidak terbentuk.
- **Mencegah oversell.** Stok dikurangi dengan pengecekan di dalam transaksi
  (conditional update), bukan hanya membaca stok lalu menulis belakangan.
  Ini penting saat dua customer checkout produk yang sama bersamaan.
- **Snapshot data historis.** `productNameSnapshot` dan `unitPriceSnapshot`
  disimpan di order item supaya riwayat tidak berubah ketika seller mengubah
  harga atau menghapus produk.
- **Total dihitung server.** `total = subtotal + ongkir − diskon`; tarif
  ongkir dan validitas voucher diperiksa di server. Voucher ditandai terpakai
  di transaksi yang sama, dan diskon dibatasi nominal yang relevan.
- **Uang disimpan sebagai integer Rupiah**, bukan float, untuk menghindari
  galat pembulatan.
- **Email setelah commit dan best-effort.** Kegagalan SMTP tidak boleh
  membatalkan order yang sudah tersimpan; kesalahan hanya dicatat.
- **Zod di klien untuk UX, DTO di server untuk keamanan.** Validasi klien
  mempercepat umpan balik, tetapi tidak pernah menjadi satu-satunya penjaga.
- **Status pembayaran dipisah dari status order.** `paymentStatus`
  (`UNPAID`/`PAID`) dan `status` order punya siklus hidup berbeda; pemisahan
  ini mencegah status order dipakai untuk dua makna sekaligus.

---

### Segmen 8 — US-6: Riwayat & Detail Order Customer (10:25–11:25)

**Aksi:**
1. Buka `/orders` → tunjukkan daftar order, filter status dan rentang tanggal,
   pagination.
2. Buka detail order → tunjukkan item, alamat, peta, status, rincian biaya.
3. (Opsional) tunjukkan akses order milik customer lain via URL/curl → 403.

**Narasi:**
> “Customer dapat melihat riwayat order miliknya dengan filter status, rentang
> tanggal, dan pagination. Detail order menampilkan snapshot nama produk dan
> harga saat transaksi, sehingga riwayat tidak berubah meskipun produk
> diedit. Order milik customer lain akan ditolak dengan 403, dan ID yang tidak
> ada menghasilkan 404.”

**Kode yang ditunjukkan:**
- `backend/src/orders/orders.controller.ts`
- `backend/src/orders/orders.service.ts` — `findAll`, `findOne`.
- `frontend/src/pages/orders/index.tsx`, `[id].tsx`.

**Alasan keputusan yang ditekankan:**
- **Snapshot vs join.** Detail order membaca snapshot item agar riwayat
  setia pada kondisi saat transaksi; relasi ke produk tetap ada untuk tautan,
  tetapi tidak dipakai untuk harga historis.
- **Filter & pagination di query database** dengan DTO tervalidasi, sama
  seperti katalog, sehingga jumlah data besar tidak membebani memori.
- **Pemisahan 403 vs 404.** Resource yang ada tetapi milik orang lain → 403;
  ID yang tidak ada → 404. Frontend menangani keduanya sebagai state error
  yang jelas, bukan crash.

---

### Segmen 9 — US-5: Seller Kelola Order (11:25–12:45)

**Aksi:**
1. Login seller di jendela lain / logout customer → login
   `seller@example.com`.
2. Buka **Order Masuk** (`/seller/orders`) → buka order baru tadi.
3. Ubah status `PENDING → PROCESSING`; lalu `PROCESSING → SHIPPED`; lalu
   `SHIPPED → DELIVERED`.
4. Tunjukkan percobaan transisi tidak valid (mis. `PENDING → DELIVERED`)
   ditolak 409 (bisa lewat UI tombol yang tidak tersedia atau curl).
5. Buka Mailpit → tunjukkan email perubahan status ke customer.

**Narasi:**
> “Seller hanya melihat order yang memuat produk miliknya. Perubahan status
> mengikuti matriks: PENDING ke PROCESSING atau CANCELLED, PROCESSING ke
> SHIPPED atau CANCELLED, dan SHIPPED ke DELIVERED. Transisi di luar matriks
> ditolak dengan 409. Setiap perubahan status mengirim email ke customer.
> Order yang tidak memuat produk seller tersebut ditolak dengan 403.”

**Kode yang ditunjukkan:**
- `backend/src/orders/seller-orders.controller.ts`
- `backend/src/orders/order-status.ts` — matriks transisi.
- `backend/src/orders/orders.service.ts` — update status & email.

**Alasan keputusan yang ditekankan:**
- **Matriks transisi sebagai satu sumber kebenaran** (`order-status.ts`).
  Aturan tidak tersebar di controller/frontend; transisi ilegal dilaporkan
  **409 Conflict** karena request valid secara format tetapi konflik dengan
  state saat ini (bukan 400).
- **Otorisasi berbasis relasi.** Seller hanya boleh mengubah order yang
  memuat produk miliknya; pengecekan memakai relasi order item → produk →
  seller, bukan sekadar mencocokkan ID di klien.
- **Efek samping email dipisah dari transaksi inti.** Status tetap tersimpan
  walau email gagal.

---

### Segmen 10 — US-8: Inventory & Low-Stock Alert (12:45–14:00)

**Aksi:**
1. Buka `/seller/inventory`.
2. Ubah stok salah satu produk menjadi di bawah 10 (mis. 5) → indikator low
   stock muncul.
3. Buka Mailpit → tunjukkan email low-stock **sekali** saat melewati ambang.
4. Ubah stok produk lain menjadi 0 → produk ditandai habis/out of stock dan
   tidak muncul di katalog publik.
5. Coba isi stok negatif → validasi menolak.

**Narasi:**
> “Inventory memungkinkan seller memperbarui stok dan menandai produk habis.
> Stok tidak boleh negatif. Saat stok turun di bawah 10, sistem mengirim alert
> ke seller. Alert hanya dikirim sekali saat melewati ambang, memakai flag
> lowStockAlertSent di database, sehingga request berikutnya tidak mengirim
> email berulang. Saat stok diisi ulang di atas ambang, flag direset.”

**Kode yang ditunjukkan:**
- `backend/src/inventory/inventory.service.ts`
- `backend/src/inventory/inventory.controller.ts`
- `frontend/src/pages/seller/inventory.tsx`

**Alasan keputusan yang ditekankan:**
- **Alert edge-triggered, bukan level-triggered.** Flag `lowStockAlertSent`
  memastikan email dikirim sekali saat stok **melewati** ambang di bawah 10,
  bukan setiap request. Ini mencegah banjir email. Flag direset ketika stok
  naik kembali ke atas ambang.
- **Invariant stok ≥ 0** dijaga di validasi DTO dan logika update, sehingga
  data tidak masuk ke state mustahil.
- **Frontend meng-invalidate query produk/inventory** setelah mutasi agar
  cache TanStack Query konsisten dengan database — contoh pola mutation →
  invalidate.

---

### Segmen 11 — US-9: Cancel Order & Stok Kembali (14:00–15:00)

**Aksi:**
1. Login customer → buat/temukan order berstatus `PENDING`.
2. Buka detail order → klik **Batalkan Pesanan**.
3. Tunjukkan status menjadi `CANCELLED`.
4. Buka detail produk / halaman seller untuk menunjukkan stok bertambah kembali
   dan `soldCount` berkurang.
5. (Opsional) tunjukkan seller membatalkan order `PROCESSING` → stok kembali
   dan email terkirim.
6. Coba cancel order `DELIVERED` → ditolak 409.

**Narasi:**
> “Customer hanya boleh membatalkan order saat statusnya PENDING, sedangkan
> seller boleh membatalkan pada PENDING atau PROCESSING. Pembatalan
> mengembalikan stok produk, mengurangi soldCount, mengembalikan voucher jika
> ada, dan mengirim email pembatalan. Semua perubahan berjalan dalam transaksi,
> dan transisi yang tidak valid ditolak dengan 409.”

**Kode yang ditunjukkan:**
- `backend/src/orders/orders.service.ts` — bagian cancel customer/seller.
- `backend/src/orders/order-status.ts`.

**Alasan keputusan yang ditekankan:**
- **Kompensasi atomik.** Cancel mengembalikan stok, mengurangi `soldCount`,
  mengembalikan voucher, dan mengubah status dalam satu transaksi. Jika
  proses terputus di tengah, tidak ada stok yang “hilang” atau dobel.
- **Aturan per peran.** Customer hanya bisa cancel `PENDING`; seller bisa
  `PENDING` atau `PROCESSING`. Transisi lain → 409.
- **Auto-cancel order UNPAID sebagai proses latar idempoten.** Scheduler
  memakai update bersyarat status `PENDING` + `UNPAID`, sehingga aman jika
  berjalan berulang. Trade-off: scheduler in-process cocok untuk satu instance;
  jika aplikasi di-scale horizontal perlu distributed lock/queue.
- **Voucher dikembalikan** saat cancel karena pembatalan membatalkan seluruh
  transaksi.

---

### Segmen 12 — US-10: Email Notifikasi (15:00–15:55)

**Aksi:** tunjukkan tab Mailpit `http://localhost:8025` berisi daftar email:
konfirmasi order, order baru untuk seller, perubahan status, low stock, dan
pembatalan. Buka satu email untuk menunjukkan template HTML.

**Narasi:**
> “Semua email transaksional dikirim lewat Nodemailer ke Mailpit saat
> development. Jenisnya: konfirmasi order ke customer, notifikasi order baru
> ke seller, perubahan status ke customer, low-stock alert ke seller, dan
> pembatalan. Pengiriman email dilakukan setelah commit transaksi dan dibungkus
> try-catch agar kegagalan SMTP hanya dicatat di log dan tidak menggagalkan
> transaksi. Di test, layanan email di-mock sehingga tidak mengirim email
> nyata.”

**Kode yang ditunjukkan:**
- `backend/src/mail/mail.service.ts`
- `backend/src/mail/mail.templates.ts`

**Alasan keputusan yang ditekankan:**
- **`MailService` sebagai abstraksi.** Modul lain tidak tahu detail SMTP;
  mereka hanya memanggil method seperti `sendOrderConfirmation`. Di test,
  service ini di-mock/spy sehingga tidak ada email nyata terkirim dan test
  tidak bergantung pada Mailpit.
- **Non-blocking & best-effort.** Email dikirim setelah operasi database
  selesai dan dibungkus try/catch; kegagalan dicatat, bukan menggagalkan
  request. Trade-off: belum ada outbox/retry queue — untuk skala kecil ini
  trade-off yang wajar, dan bisa ditingkatkan dengan job queue.
- **Template HTML terpusat** agar isi email konsisten dan mudah diubah tanpa
  menyentuh logika order/inventory.

---

### Segmen 13 — US-7: Dashboard Penjualan (15:55–17:10)

**Aksi:**
1. Login seller → buka `/seller/dashboard`.
2. Tunjukkan kartu metrik revenue & jumlah order untuk hari ini, minggu ini,
   bulan ini.
3. Ganti rentang grafik tren penjualan (Recharts).
4. Tunjukkan Top 5 produk terlaris, daftar low stock, dan breakdown status
   order.
5. Buka DevTools Network → tunjukkan request dashboard membawa token seller.

**Narasi:**
> “Dashboard penjualan hanya menampilkan data milik seller yang login. Revenue
> dihitung dari total lineTotal order yang bukan CANCELLED, dikelompokkan per
> hari ini, minggu ini, dan bulan ini. Ada tren penjualan dengan pilihan
> rentang, Top 5 produk terlaris, low stock di bawah 10, dan breakdown status
> order. Semua agregasi dilakukan di backend, frontend hanya menampilkan.”

**Kode yang ditunjukkan:**
- `backend/src/dashboard/dashboard.service.ts`, `period.ts`
- `frontend/src/pages/seller/dashboard.tsx`,
  `frontend/src/components/dashboard/`

**Alasan keputusan yang ditekankan:**
- **Agregasi di database, bukan di browser.** Menghitung revenue, top produk,
  dan breakdown status di server mengurangi data yang dikirim dan menjaga
  angka tetap konsisten dengan definisi bisnis. Frontend hanya memvisualkan.
- **Definisi revenue eksplisit.** Revenue = Σ `lineTotal` order yang bukan
  `CANCELLED`; snapshot harga dipakai agar pendapatan historis tidak berubah
  saat harga produk diedit.
- **Perhitungan periode di satu modul** (`period.ts`) agar batas hari/minggu/
  bulan konsisten di semua endpoint. Trade-off zona waktu: saat ini mengikuti
  konfigurasi server; untuk multi-zona perlu kolom/konversi eksplisit.
- **Recharts untuk presentasi, TanStack Query untuk data.** Grafik tidak
  menyimpan logika bisnis.
- **Scope data per seller** dari JWT, sama seperti endpoint seller lain.

---

### Segmen 14 — Hardening Keamanan M6 + Coverage (17:10–18:30)

**Aksi:**
1. Buka `backend/src/app.setup.ts` dan
   `common/filters/all-exceptions.filter.ts`.
2. Terminal: rate limit login (email dummy supaya akun utama tidak terkunci):

```bash
for i in $(seq 1 11); do
  curl -s -o /tmp/rl.json -w "%{http_code}\n" -X POST http://localhost:3000/api/auth/login \
    -H 'Content-Type: application/json' \
    -d '{"email":"demo-rate-limit@example.com","password":"salah"}'
done
cat /tmp/rl.json
```

3. Tunjukkan `Retry-After` di respons ke-11:
```bash
curl -si -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo-rate-limit@example.com","password":"salah"}' | head -20
```
4. Terminal: bukti coverage (boleh tunjukkan hasil tersimpan atau jalankan):

```bash
cd backend && pnpm test:cov
```

5. Tunjukkan angka coverage dan jumlah test lulus.

**Narasi:**
> “Di tahap hardening, aplikasi memakai ValidationPipe global dengan
> whitelist dan forbidNonWhitelisted sehingga properti liar ditolak 400. Error
> diseragamkan oleh exception filter menjadi statusCode, message, error, path,
> dan timestamp, tanpa stack trace atau passwordHash.
>
> Endpoint login dilindungi rate limit in-memory per IP dan email: setelah
> melewati batas, server membalas 429 dengan header Retry-After. CORS memakai
> allowlist dengan credentials, cookie refresh HttpOnly dan SameSite Lax,
> Helmet aktif, serta CSRF middleware menolak request lintas situs. Upload
> divalidasi magic bytes dan disajikan dengan nosniff.
>
> Pengujian backend mencapai 17 suite dan 224 test lulus dengan coverage di
> atas 70 persen pada statements, branches, functions, dan lines. Frontend
> memiliki 38 suite dan 138 test yang juga lulus.”

**Kode yang ditunjukkan:**
- `backend/src/app.setup.ts`
- `backend/src/common/filters/all-exceptions.filter.ts`
- `backend/src/common/guards/login-rate-limit.guard.ts`
- `backend/src/config/cors-origins.ts`, `backend/src/common/cookies.ts`

**Alasan keputusan yang ditekankan:**
- **Defense in depth.** Tidak ada satu lapisan yang diandalkan sendirian:
  validasi input, otorisasi, cookie aman, CORS allowlist, CSRF, helmet, dan
  exception filter bekerja bersama.
- **Validasi di boundary** (`ValidationPipe` global) membuat service menerima
  data yang sudah bersih; `whitelist` membuang properti asing dan
  `forbidNonWhitelisted` menolaknya dengan 400.
- **Exception filter terpusat** menjamin format error seragam dan tidak
  membocorkan stack trace/`passwordHash` ke klien; detail error hanya di log
  server.
- **Rate limit in-memory** dipilih tanpa dependensi baru dan cukup untuk satu
  instance; trade-off-nya state hilang saat restart dan tidak terdistribusi
  (butuh Redis jika multi-instance). Header `Retry-After` memberi tahu klien
  kapan boleh mencoba lagi.
- **`setupApp()` dipakai bersama oleh `main.ts` dan test e2e.** Ini penting:
  test menguji konfigurasi aplikasi yang sama dengan produksi, bukan app
  versi terpisah yang bisa berbeda diam-diam.
- **Filosofi test.** Test e2e memakai database test terpisah, membersihkan data
  per test, dan memakai AAA (Arrange–Act–Assert). Coverage 70% adalah ambang
  minimum, bukan tujuan akhir; yang dikejar adalah skenario penting dan
  regresi, termasuk kasus 400/401/403/404/409/413/429.
- **Secret tidak di-hardcode.** `.env` di-ignore; `.env.example` hanya berisi
  placeholder. Validasi env mencegah aplikasi start dengan konfigurasi salah.

---

### Segmen 15 — `[OPSIONAL]` Fitur Tambahan (18:30–20:30)

Pilih **maksimal 3** agar durasi tidak terlalu panjang:

**A. Voucher & Kupon (`/vouchers`)**
> “Halaman voucher menyediakan klaim Gratis Ongkir Harian satu kali per hari
> dan penukaran kode voucher. Voucher memiliki scope SHIPPING atau PRODUCT,
> diterapkan saat checkout, dan dikembalikan jika order dibatalkan.”
>
> Kode: `backend/src/vouchers/vouchers.service.ts`,
> `frontend/src/pages/vouchers.tsx`.

**B. Ulasan Pembeli & Favorit**
> “Customer hanya bisa menulis ulasan setelah memiliki order berstatus
> DELIVERED untuk produk tersebut, dan satu ulasan per produk per customer.
> Favorit disimpan unik per user dan produk, tampil di halaman wishlist.”
>
> Kode: `backend/src/reviews/`, `backend/src/wishlist/`.

**C. Chat Pembeli ↔ Penjual**
> “Customer dapat memulai percakapan dari detail produk atau toko penjual.
> Pesan disimpan di database, status baca tercatat lewat readAt, dan badge
> jumlah pesan belum dibaca tampil di navbar. Halaman chat melakukan polling
> berkala.”
>
> Kode: `backend/src/chat/chat.service.ts`,
> `frontend/src/pages/chat/`.

**D. Toko Publik Seller (`/sellers/<id>`) & Laporan Mingguan**
> “Setiap seller memiliki halaman toko publik berisi profil, alamat, jumlah
> produk, total terjual, rating, dan grid produk. Seller juga bisa mengirim
> ringkasan penjualan mingguan berisi pendapatan, jumlah order, Top 5 produk,
> dan stok menipis.”
>
> Kode: `backend/src/sellers/`, `backend/src/reports/`.

**E. Profil & Ubah Kata Sandi (`/customer`)**
> “Customer dapat mengubah nama, email, dan kata sandi. Perubahan sandi
> memverifikasi sandi lama, mencabut refresh token sesi lain, dan tetap
> mempertahankan sesi aktif.”
>
> Kode: `backend/src/auth/auth.service.ts`,
> `frontend/src/pages/customer/index.tsx`.

---

### Segmen 16 — Penutup (20:30–21:15)

**Tampilan:** webcam + halaman beranda.

**Narasi:**
> “Itulah demo NiagaGrid. Seluruh sepuluh user story sudah berjalan:
> autentikasi dan RBAC, CRUD produk dengan upload aman, katalog publik,
> cart, checkout atomik, riwayat order, pengelolaan order seller, inventaris
> dengan low-stock alert, pembatalan order yang mengembalikan stok, email
> transaksional, dashboard penjualan, serta hardening keamanan dan pengujian
> dengan coverage di atas 70 persen.
>
> Terima kasih sudah menonton. Kode sumber dan dokumentasi lengkap tersedia
> di repositori proyek.”

**Aksi:** tersenyum ke kamera, hentikan rekaman.

---

## 3.1 Refleksi Keputusan Arsitektur (Bahan Penutup)

Saat penutup, tekankan bahwa keputusan diambil berdasarkan trade-off, bukan
sekadar menambah pola:

- **Kenapa monolith modular?** Skala dan tim kecil; batas modul sudah cukup,
  deployment tetap satu proses. Microservice/CQRS/event sourcing akan
  menambah overhead tanpa manfaat proporsional.
- **Kenapa Prisma?** Type-safety hasil generate, migrasi deklaratif, dan API
  transaksi jelas untuk aturan stok. Trade-off: query kompleks atau fitur
  database tertentu bisa lebih kaku dibanding query mentah.
- **Kenapa Pages Router?** Materi dan struktur folder halaman lebih mudah
  dijelaskan; aplikasi ini client-heavy sehingga tidak banyak butuh Server
  Components/streaming App Router.
- **Kenapa satu API client terpusat?** Seluruh penanganan token, refresh,
  credentials, dan format error ada di satu tempat; komponen tidak perlu tahu
  detail autentikasi.
- **Kenapa integer untuk uang?** Rupiah tidak memakai pecahan dalam proyek
  ini; integer menghindari galat floating-point pada penjumlahan dan diskon.
- **Apa yang belum optimal / bisa ditingkatkan?** Outbox queue untuk email,
  Redis untuk rate limit terdistribusi, scheduler dengan lock jika multi
  instance, dan pemisahan server timezone. Menyebutkan keterbatasan yang
  disadari menunjukkan pemahaman, bukan kelemahan yang disembunyikan.

---

## 4. Cheat Sheet Penjelasan Kode

| File | Poin yang dijelaskan |
|---|---|
| `backend/src/app.setup.ts` | Prefix `/api`, cookieParser, Helmet, CORS allowlist + credentials, ValidationPipe global, exception filter, Swagger |
| `backend/src/app.module.ts` | Modul per domain, global guard JWT lalu Roles, CSRF middleware semua route |
| `backend/src/auth/auth.service.ts` | Argon2id, access 15m, refresh 7 hari, hash token, rotasi, reuse detection, logout revoke |
| `backend/src/common/cookies.ts` | HttpOnly, SameSite=Lax, Secure hanya production, Path `/api/auth` |
| `backend/src/common/guards/jwt-auth.guard.ts` | Guard global + `@Public()`; 401 tanpa token |
| `backend/src/common/guards/roles.guard.ts` | `@Roles()` → 403 peran salah |
| `backend/src/common/guards/login-rate-limit.guard.ts` | Fixed window per IP+email, 429 + `Retry-After` |
| `backend/src/common/middleware/csrf.middleware.ts` | Tolak request lintas situs 403 |
| `backend/src/common/filters/all-exceptions.filter.ts` | Format error seragam, tanpa stack/passwordHash |
| `backend/src/products/products.service.ts` | CRUD owner-scoped, filter/search/sort/pagination publik |
| `backend/src/products/product-identity.ts` | SKU & slug otomatis unik |
| `backend/src/uploads/uploads.service.ts` | Magic bytes, nama acak, batas 5 MB/5 gambar, hapus file, nosniff |
| `backend/src/cart/cart.service.ts` | Qty ≤ stok, total dihitung server |
| `backend/src/orders/orders.service.ts` | `$transaction` checkout, orderNumber, cancel restore stok + voucher, status + email |
| `backend/src/orders/order-status.ts` | Matriks transisi; invalid → 409 |
| `backend/src/inventory/inventory.service.ts` | Stok ≥ 0, lowStockAlertSent sekali, reset saat naik |
| `backend/src/dashboard/dashboard.service.ts` | Revenue non-CANCELLED, periode, tren, Top 5, low stock, breakdown |
| `backend/src/mail/mail.service.ts` | Nodemailer best-effort, try/catch, template HTML |
| `backend/src/shipping/shipping.service.ts` | Tarif ongkir per toko berdasarkan kota/provinsi |
| `backend/src/vouchers/vouchers.service.ts` | Klaim harian, redeem kode, scope SHIPPING/PRODUCT |
| `backend/src/reviews/reviews.service.ts` | Ulasan hanya setelah DELIVERED, unik per produk+customer |
| `backend/src/chat/chat.service.ts` | Percakapan & pesan, readAt, unread |
| `frontend/src/lib/api.ts` | Access token di memori, refresh otomatis, credentials include |
| `frontend/src/lib/auth.tsx` | AuthProvider, ProtectedRoute, role guard |
| `frontend/src/features/products/queries.ts` | TanStack Query untuk katalog & detail |
| `frontend/src/components/orders/CheckoutForm.tsx` | RHF + Zod, peta Leaflet, estimasi ongkir, voucher, metode bayar |
| `frontend/src/pages/seller/dashboard.tsx` | Kartu metrik + Recharts |

---

## 4.1 Bank Jawaban: Pertanyaan yang Mungkin Diajukan

Gunakan jawaban singkat ini jika penguji bertanya saat presentasi.

**1. Kenapa access token tidak disimpan di localStorage?**
> “Access token di memori tidak bisa dibaca skrip XSS yang persisten.
> Refresh token di cookie HttpOnly bahkan tidak bisa diakses JavaScript.
> Trade-off-nya, reload menghilangkan access token, jadi aplikasi memanggil
> endpoint refresh sekali saat start untuk memulihkan sesi.”

**2. Bagaimana mencegah oversell saat dua customer checkout bersamaan?**
> “Pengurangan stok dan pengecekan stok berada di dalam transaksi database.
> Customer kedua melihat stok yang sudah berkurang atau gagal dengan 400,
> lalu seluruh transaksinya di-rollback. Tidak ada baca-tulis terpisah di luar
> transaksi.”

**3. Kapan pakai 400, 401, 403, 404, 409, dan 413?**
> “400 untuk input tidak valid, 401 belum terautentikasi, 403 sudah login
> tetapi bukan pemilik/peran yang benar, 404 resource tidak ada, 409 konflik
> dengan state saat ini seperti transisi status ilegal, 413 untuk file
> melebihi batas ukuran.”

**4. Apa bedanya autentikasi dan otorisasi di kode ini?**
> “Autentikasi oleh `JwtAuthGuard` yang memverifikasi token; otorisasi oleh
> `RolesGuard` untuk peran dan pengecekan kepemilikan di service, misalnya
> `sellerId` atau `customerId` diambil dari JWT lalu dipakai di filter query.”

**5. Bagaimana CSRF dicegah jika cookie dikirim otomatis oleh browser?**
> “Cookie memakai SameSite=Lax dan ada middleware CSRF yang menolak request
> lintas situs dengan 403. Endpoint mutasi juga tidak menerima cookie sebagai
> satu-satunya bukti identitas; access token dikirim lewat header Authorization
> yang tidak otomatis ditempel browser.”

**6. Apa batasan rate limit in-memory?**
> “State-nya per proses dan hilang saat restart, jadi tidak cocok untuk
> multi-instance. Untuk tugas ini cukup karena satu proses, tanpa dependensi
> tambahan. Di produksi bisa dipindah ke Redis. Yang penting perilakunya sudah
> benar: 429 dan header Retry-After.”

**7. Kenapa upload tidak cukup dicek dari ekstensi atau MIME?**
> “Keduanya bisa dipalsukan klien. Kami membaca magic bytes file, membatasi
> ukuran, memberi nama acak, menyimpan di luar public bundle, dan menyajikan
> lewat route yang mengatur Content-Type serta `X-Content-Type-Options:
> nosniff`.”

**8. Kenapa memakai TanStack Query, bukan useEffect + fetch?**
> “TanStack Query menangani cache, loading/error state, refetch, dan
> invalidasi setelah mutasi. Dengan `useEffect` manual, tiap halaman harus
> mengulang logika tersebut dan rawan race condition. Server state juga
> dipisahkan dari UI state.”

**9. Kenapa Pages Router?**
> “Struktur `pages/` langsung terpetakan ke route dan lebih mudah dijelaskan.
> Aplikasi ini sebagian besar client-side dashboard; kompleksitas Server
> Components/streaming App Router tidak memberi manfaat sebanding. Yang
> penting, frontend tetap memakai rewrites `/api` agar cookie same-origin.”

**10. Kenapa email tidak dikirim di dalam transaksi?**
> “Email adalah efek samping eksternal yang tidak bisa di-rollback. Jika
> dikirim di dalam transaksi lalu transaksi gagal, email salah terkirim; jika
> email gagal, transaksi ikut gagal padahal data sudah valid. Karena itu email
> dikirim setelah commit dan kegagalannya hanya dicatat. Untuk keandalan lebih
> tinggi, langkah berikutnya adalah outbox/queue dengan retry.”

**11. Kenapa transaksi dan snapshot harga diperlukan?**
> “Transaksi menjaga konsistensi beberapa tabel sekaligus. Snapshot harga dan
> nama produk di order item menjaga riwayat transaksi tetap benar meskipun
> seller mengedit atau menghapus produk.”

**12. Bagaimana test e2e diisolasi?**
> “Test memakai database terpisah (`ecommerce_test`), menjalankan migrasi,
> membersihkan data per test, dan memakai `setupApp()` yang sama dengan
> aplikasi. Email di-mock sehingga test tidak bergantung pada Mailpit.”

**13. Apa yang akan ditingkatkan jika waktu lebih banyak?**
> “Outbox queue untuk email, rate limit dan scheduler berbasis Redis/lock
> untuk multi-instance, pemisahan timezone eksplisit, dan mungkin e2e
> browser end-to-end. Saya memilih menahan kompleksitas itu karena skala
> proyek ini belum membutuhkannya.”

**14. Fitur tambahan di luar brief inti?**
> “Itu eksperimen setelah inti selesai; saya bisa jelaskan alasan dan
> trade-off-nya satu per satu. Yang saya jaga: fitur tersebut tidak mengubah
> kontrak inti dan tetap memakai pola arsitektur yang sama — modul, guard,
> DTO, transaksi, dan test e2e.”

---

## 5. Perintah Curl Bantu Demo (opsional)

Ganti `TOKEN`/`COOKIE` sesuai sesi:

```bash
# Health
curl -s http://localhost:3000/api/health

# Katalog publik
curl -s "http://localhost:3000/api/products?q=headphone&sort=popular&page=1&limit=5"

# Tanpa token → 401
curl -si http://localhost:3000/api/cart | head -5

# Login customer → simpan cookie
curl -si -c /tmp/customer.cookies -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"customer@example.com","password":"Password123"}'

# Akses endpoint seller dengan token customer → 403
# (ambil accessToken dari respons login di atas)
curl -si http://localhost:3000/api/seller/products \
  -H "Authorization: Bearer <ACCESS_TOKEN_CUSTOMER>" | head -5
```

---

## 6. Setelah Rekaman

1. Putar ulang video: pastikan wajah terlihat, suara jelas, semua user story
   terdemonstrasi, dan penjelasan kode terdengar.
2. Upload ke YouTube dengan setelan **Unlisted**.
   - Judul contoh: `Demo Final Project — NiagaGrid E-Commerce Dashboard (Advanced)`
   - Deskripsi: ringkasan fitur + daftar timestamp segmen.
3. Salin URL video, lalu isi `youtube.link` secara manual (jangan placeholder
   palsu). Jika belum ada file `youtube.link`, buat file berisi URL video dan
   catat juga tautannya di README bila perlu.
4. Pastikan `frontend/.env` dan `backend/.env` tidak ikut ter-commit.
