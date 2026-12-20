# Spesifikasi Desain UI/UX (`design.md`)

Dokumen ini adalah sumber kebenaran tunggal (*Single Source of Truth*) untuk arah visual, *design token*, tata letak, komponen, *wireframe*, aksesibilitas, dan *microcopy* aplikasi **E-Commerce Dashboard**. Executor `frontend` wajib mematuhi spesifikasi ini tanpa mengarang gaya visual baru.

> **Catatan Restyle (tema terang hangat editorial "Warm Editorial Minimal"):** Seluruh aplikasi di-retemakan dari **tema gelap sporty** (kanvas hitam, aksen merah, Barlow Condensed italic, label uppercase, tombol blok) ke **tema terang hangat editorial** yang mereferensikan *BEETLE PRO* (beetlepro.framer.website, furniture retail). Perubahan ini **hanya visual** — tidak mengubah route, kontrak API, struktur data, alur navigasi, inventaris komponen, maupun *acceptance criteria* fungsional M1–M6. Token lama **digantikan seluruhnya** oleh token §2; tidak ada warna mentah baru di luar token semantik.
>
> **Sumber rujukan:** breakdown reverse engineering di `.workflow/design-breakdown-beetlepro.md` (diinspeksi 18 Des 2026) dan bukti visual `.workflow/beetle-ref/01-hero.jpeg` s.d. `10-footer.jpeg`. Brand tetap **NiagaGrid**; gaya diadaptasi ke dashboard e-commerce (bukan furniture), tanpa *uppercase* paksa / *italic*, dan tanpa tema gelap global.

---

## 1. Prinsip Desain & Tone Visual

1. **Arah Estetika — *Warm Editorial Minimal***:
   - Kanvas putih (`#FFFFFF`) dengan permukaan krem hangat (`#F4F2EF`) dan aksen pasir (`#ECE6DE`); kontras diberikan lewat tinta gelap (`#151311`) dan espresso (`#2E2824`), bukan lewat warna-warna pekat.
   - Tipografi **Lexend** (wordmark/heading/nav) **sentence case**, bobot 500–600, *tracking* negatif — **JANGAN** uppercase / italic; pasangan **Outfit** untuk body/tombol/harga/label.
   - Tombol **pill** hitam (`brand`) teks putih; sekunder pill putih/outline `line` teks ink. Tepi membulat lembut (card 16px, hero 20px, kartu gelap/footer 28px, pill 999px).
   - Kejelasan operasional tetap dipertahankan: angka moneter/metrik `tabular-nums`, batas elemen memakai border tipis `line`/`field` (bukan bayangan tebal).
2. **Larangan Visual (*Anti-Slop Rules*)**:
   - **DILARANG** gradien ungu/indigo/neon klise, *glassmorphism* berlebihan, bayangan menyala/berwarna, dekorasi abstrak melayang.
   - **DILARANG** kartu bersarang (*card-inside-card*) lebih dari satu tingkat (pengecualian: badge pill di atas tile gambar produk adalah *overlay*, bukan kartu bersarang).
   - **DILARANG** menyembunyikan aksi penting (Logout, peralihan halaman, indikator peran aktif) dalam menu bertingkat.
   - **DILARANG** grafik 3D berlebihan, pie chart dengan terlalu banyak irisan berwarna neon, atau animasi berlebihan — grafik harus datar, kontras, dan terbaca.
   - **DILARANG** *uppercase* paksa / *italic* pada heading, label, atau tombol (tema editorial memakai *sentence case*).
   - **DILARANG** menambah warna mentah baru di luar token semantik §2 (semua lewat `frontend/src/styles/globals.css`).
3. **Diferensiasi Peran**: `CUSTOMER` aksen **`customer` (`#075985`)**; `SELLER` badge **`seller` (`#92400E`)**. Diferensiasi selalu diperkuat teks label, bukan warna saja.
4. **Watermark Tipografi (opsional)**: teks besar Lexend sebagai *background watermark* diperbolehkan selama sangat redup (mis. `ink` pada opasitas ~4–6%) dan **tidak mengganggu keterbacaan** konten di atasnya.

---

## 2. Design Tokens

### 2.1 Palet Warna (Light Mode — Hangat, Kontras Tinggi WCAG AA)

| Token Semantik | Nilai Hex | Penggunaan |
|---|---|---|
| `canvas` | `#FFFFFF` | Latar halaman (putih). |
| `surface` | `#FFFFFF` | Kartu info di bawah tile, panel form, chart card, navbar. |
| `subtle` | `#F4F2EF` | Tile gambar produk, kartu hero, pill ikon, kartu statistik/dashboard, skeleton, empty state, latar tint badge status. |
| `sand` | `#ECE6DE` | Tile ikon fitur, aksen lembut, latar input ringan (opsional). |
| `line` | `#EAE4DD` | Garis tabel/divider, tepi kartu, border header/footer. |
| `ink` | `#151311` | Teks utama, judul, harga, nilai metrik, wordmark. |
| `ink-soft` | `#4A443E` | Teks body, subjudul, label. |
| `ink-muted` | `#6F6962` | Teks sekunder, kategori/eyebrow, placeholder, meta waktu. |
| `field` | `#8A847C` | Batas input/control (kontras UI ≥ 3:1). |
| `brand` | `#151311` | Tombol primer pill hitam, aksen, tautan aktif. |
| `brand-hover` | `#2E2824` | Hover tombol primer. |
| `focus` | `#151311` | Cincin fokus (2px, offset 2px). |
| `espresso` | `#2E2824` | Kartu gelap (Atelier/offer), footer. |
| `espresso-ink` | `#FFFFFF` | Teks di atas espresso; teks tombol primer. |
| `success` | `#15803D` | Sukses, stok aman, `DELIVERED`, tren naik. |
| `warning` | `#B45309` | Low stock, status `PENDING`. |
| `danger` | `#B91C1C` | Error, border invalid, hapus, `CANCELLED`-destruktif, out-of-stock. |
| `seller` | `#92400E` | Badge `SELLER`, status `PENDING`/warning (aksen). |
| `customer` | `#075985` | Badge `CUSTOMER`, status `PROCESSING`/info (aksen). |
| `status-indigo` | `#4338CA` | Status `SHIPPED`. |
| `status-neutral` | `#6F6962` | Status `CANCELLED` (netral), state kosong. |

> **Catatan `field` vs referensi:** breakdown referensi menyebut border input `#D9D2CA`. Nilai tersebut **tidak** menjadi token karena kontras non-teksnya di bawah 3:1 di atas putih/krem. Token `field` (`#8A847C`, 3.7:1) dipakai agar batas komponen interaktif memenuhi WCAG 1.4.11 (non-text contrast ≥ 3:1).

**Warna badge `OrderStatus`**: `PENDING` = `warning`, `PROCESSING` = `customer`, `SHIPPED` = `status-indigo`, `DELIVERED` = `success`, `CANCELLED` = `status-neutral`. Badge memakai **pill tint sangat lembut** (campuran warna status pada putih, opasitas ~12–15%) + **teks gelap** (`ink`/`ink-soft`) + **dot/ikon** warna status penuh; perbedaan antar-status selalu diperkuat teks label/ikon, bukan warna saja. (Lihat §2.4: `success`/`warning` sebagai teks di atas `subtle` berada di ambang 4.5:1, maka teks badge memakai `ink-soft`, warna status hanya untuk dot/ikon/border.)

**Warna stok (inventory)**: stok habis (`0`) = `danger`, low (`1–9`) = `warning`, aman (`>= 10`) = `success` (selaras `stockTone`). Teks/ikon stok berwarna **hanya di atas `canvas`/`surface` (putih)**; di atas tile krem (`subtle`) gunakan teks `ink-soft` + dot berwarna.

**Grafik (dashboard)**: garis/area utama revenue = `brand` (`#151311`); seri sekunder orderCount = `status-indigo`; gridline = `line`; label sumbu = `ink-muted`.

### 2.2 Tipografi

- **Font Heading/Display**: **Lexend Variable** via `next/font/google` (fallback `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Dipakai untuk wordmark, navigasi, semua heading (h1–h3), nama produk, dan nilai metrik besar. **Sentence case**, bobot 500–600, **tracking negatif** (`-0.01em` s.d. `-0.04em`, setara `-0.3px` s.d. `-1.2px`). **JANGAN uppercase / italic.**
- **Font Body**: **Outfit Variable** via `next/font/google` (fallback `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Dipakai untuk body, tombol, harga, label.
- **Font Mono**: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` untuk `orderNumber`, SKU, harga kode, ID.
- **Skala Heading (Lexend, sentence case, tracking-tight)**: Judul Halaman `font-display font-semibold tracking-tight text-3xl sm:text-5xl`; Judul Section `font-display font-semibold tracking-tight text-xl sm:text-2xl`; Judul Kartu/nama produk `font-display font-medium tracking-tight text-base sm:text-lg`; Nilai metrik besar `font-display font-semibold tabular-nums text-2xl sm:text-3xl`.
- **Skala Body (Outfit)**: Body `text-sm sm:text-base` (`ink-soft`); teks sekunder/eyebrow `text-sm text-ink-muted`; label mikro/eyebrow `text-xs font-medium tracking-wide text-ink-muted` (**sentence case**); tombol `text-sm font-medium`; badge `text-xs font-medium`; harga `text-base font-semibold`.
- **Angka**: harga (`Rp 150.000`), stok, `orderNumber`, qty, metrik dashboard memakai `tabular-nums`.

### 2.3 Spacing, Radius, Border, & Shadow

- Spacing kelipatan `4px` (`p-4`, `gap-4`, `p-6`, `gap-6`).
- Radius:
  - `--radius-card`: **16px** (kartu, tile gambar produk, kartu statistik/dashboard, kartu artikel).
  - `--radius-hero`: **20px** (kartu hero).
  - `--radius-espresso`: **28px** (kartu gelap/Atelier, footer).
  - `--radius-control`: **999px** (tombol pill).
  - `--radius-input`: **12px** (input/textarea/select form).
  - `--radius-badge`: **999px** (badge pill).
- Border: kartu/panel `border border-line` (`#EAE4DD`, tipis); header `border-b border-line`; input `border-field` (`#8A847C`); kartu gelap/footer **tanpa border** (permukaan espresso).
- Shadow: **minimal/tidak ada**. Pemisah visual cukup dari perbedaan `canvas`/`subtle` dan border `line`; hindari bayangan menyala/berwarna.
- Aksen: tidak ada "garis aksen merah". Penanda aktif memakai `bg-brand` (pill ink) atau teks `ink` + underline tipis `brand`.

### 2.4 Rasio Kontras WCAG AA (terhitung)

Nilai luminance relatif (sRGB linear): `canvas`/`surface`/`espresso-ink` = 1.0000, `subtle` = 0.8897, `sand` = 0.7970, `line` = 0.7820, `field` = 0.2337, `ink-muted`/`status-neutral` = 0.1437, `seller` = 0.0981, `customer` = 0.0888, `status-indigo` = 0.0829, `ink-soft` = 0.0594, `brand-hover`/`espresso` = 0.0223, `ink`/`brand`/`focus` = 0.0066.

| Kombinasi (teks/latar) | Rasio | Ambang AA |
|---|---:|---|
| `ink` pada `canvas`/`surface` | 18.5:1 | ✓ AAA (≥ 7:1) |
| `ink` pada `subtle` | 16.6:1 | ✓ AAA |
| `ink` pada `sand` | 15.0:1 | ✓ AAA |
| `ink-soft` pada `canvas`/`surface` | 9.6:1 | ✓ AAA |
| `ink-soft` pada `subtle` | 8.6:1 | ✓ AAA |
| `ink-soft` pada `sand` | 7.7:1 | ✓ AAA |
| `ink-muted` pada `canvas`/`surface` | 5.4:1 | ✓ AA (≥ 4.5:1) |
| `ink-muted` pada `subtle` | 4.9:1 | ✓ AA |
| **`ink-muted` pada `sand`** | **4.4:1** | ⚠ di bawah 4.5 (hanya untuk teks besar ≥ 3:1 / bukan teks normal) |
| `field` pada `canvas`/`surface` (batas input, UI) | 3.7:1 | ✓ AA UI (≥ 3:1) |
| `field` pada `subtle` (batas input, UI) | 3.3:1 | ✓ AA UI |
| `field` pada `sand` (batas input, UI) | 3.0:1 | ⚠ ambang (hindari; pakai `subtle`/putih) |
| `espresso-ink` (putih) pada `brand` (tombol primer) | 18.5:1 | ✓ AAA |
| `espresso-ink` (putih) pada `brand-hover` | 14.5:1 | ✓ AAA |
| `espresso-ink` (putih) pada `espresso` (footer/kartu gelap) | 14.5:1 | ✓ AAA |
| `success` pada `canvas`/`surface` | 5.0:1 | ✓ AA |
| `warning` pada `canvas`/`surface` | 5.0:1 | ✓ AA |
| `danger` pada `canvas`/`surface` | 6.5:1 | ✓ AA |
| `seller` pada `canvas`/`surface` | 7.1:1 | ✓ AAA |
| `customer` pada `canvas`/`surface` | 7.6:1 | ✓ AAA |
| `status-indigo` pada `canvas`/`surface` | 7.9:1 | ✓ AAA |
| `status-neutral` pada `canvas`/`surface` | 5.4:1 | ✓ AA |
| `danger` pada `subtle` | 5.8:1 | ✓ AA |
| `seller` pada `subtle` | 6.3:1 | ✓ AA |
| `customer` pada `subtle` | 6.8:1 | ✓ AA |
| `status-indigo` pada `subtle` | 7.1:1 | ✓ AAA |
| `status-neutral` pada `subtle` | 4.9:1 | ✓ AA |
| **`success` pada `subtle`** | **4.49:1** | ⚠ di bawah 4.5 (gunakan teks gelap + dot, bukan teks berwarna) |
| **`warning` pada `subtle`** | **4.49:1** | ⚠ di bawah 4.5 (gunakan teks gelap + dot, bukan teks berwarna) |

> **Aturan kontras yang mengikat:**
> - Teks berwarna status (`success`, `warning`, dst.) **hanya** dipakai sebagai teks/ikon di atas `canvas`/`surface` (putih). Di atas `subtle`/`sand`, badge/pill status memakai **teks `ink`/`ink-soft` + dot/ikon/border** warna status penuh.
> - `ink-muted` **jangan** dipakai sebagai teks normal di atas `sand` (4.4:1); gunakan `ink-soft`/`ink`.
> - `field` sebagai batas input aman di atas putih/`subtle`; hindari di atas `sand` (ambang 3.0:1).
> - Border `line` bersifat dekoratif; batas komponen interaktif (input) memakai `field` (3.7:1).

---

## 3. Tata Letak (Layout) & Responsive Breakpoints

### 3.1 Breakpoints
- **Mobile (`< 640px`)**: satu kolom, `px-6`, tombol form `w-full`; kartu metrik menumpuk.
- **Tablet (`sm`–`md`)**: `px-10`, grid 2 kolom (kartu metrik 2×2).
- **Desktop (`lg`–`xl`)**: kontainer `max-w-[90rem] mx-auto px-14`; kartu metrik 3/6 kolom; grafik `col-span-2`. Padding horizontal yang sama (`px-6 sm:px-10 lg:px-14`) dipakai navbar, main semua halaman, hero, section beranda, isi banner, dan dalam footer agar tepi konten sejajar. Kontainer lebar `90rem` (1440px) mengikuti proporsi referensi BEETLE PRO sehingga tepi kiri wordmark/konten tidak terlalu masuk ke tengah pada layar lebar; form (`max-w-3xl`) dan auth (`max-w-md`) tetap sempit.

### 3.2 Struktur Shell (`AppLayout`)
1. **Navbar** `sticky top-0 z-30 bg-canvas` (putih; **tanpa garis bawah saat masih di paling atas** — `border-b border-transparent`; garis `border-line` `#EAE4DD` muncul setelah halaman di-scroll), tinggi `h-16`:
   - Kiri: **wordmark "NiagaGrid"** (Lexend, sentence case, bobot 600, tracking negatif) → `/`, dengan garis biru tipis (`h-0.5 bg-customer`) di bawah kata "Grid"; di kiri wordmark ada **logo aplikasi `BrandMark`** berupa 9 titik (grid 3×3, `currentColor`, SVG 24px) — juga dipakai di footer dan sebagai favicon `/favicon.svg`.
   - Tengah: tautan `Home` → `/` (aktif di beranda), `Katalog` → `/catalog` (publik), `Keranjang`/`Pesanan` (CUSTOMER), `Ruang Penjual` → `/seller` (khusus SELLER; tautan `Ruang Pelanggan` dihapus karena sudah dicakup ikon profil) — pada desktop dikelompokkan di tengah sisa ruang antara wordmark dan grup aksi (jarak dari wordmark lega seperti referensi BEETLE PRO).
   - Kanan: ikon **Favorit** (hati outline → terisi dan berwarna merah `text-danger` saat menu favorit aktif, badge angka hitam bulat di kanan-atas bila ada favorit; tautan ke `/wishlist` saat login atau `/login` saat tamu) dan ikon **Profil** (tautan ke ruang kerja sesuai peran atau `/login`); skeleton saat loading; **Masuk** (sekunder pill) + **Daftar Akun** (primer pill) saat belum login; nama (dengan badge peran di samping kanannya) + email saat login (badge/nama disembunyikan di layar sangat kecil agar navbar tidak meluap); tombol **Keluar** (sekunder pill) di navbar hanya untuk SELLER. Grup aksi (favorit, profil, badge, nama, email) rata kanan sehingga padding kanannya sama dengan padding kiri wordmark. Untuk CUSTOMER, tombol **Keluar** berwarna merah solid (`variant="dangerSolid"`) dipindahkan ke kartu di bawah "Modul Operasional" pada halaman `/customer`.
   - Tautan aktif: teks `ink` + pill/underline tipis `brand`; teks idle `ink-muted`, hover `ink`.
2. **Footer** (kartu espresso hampir selebar layar, margin putih 8px `px-2 pb-2` di luar kontainer `max-w-*`): kartu `bg-espresso text-espresso-ink rounded-espresso` (`28px`) penuh lebar viewport minus margin, isi di dalam `mx-auto max-w-6xl` — kiri wordmark + deskripsi, kanan 3 kolom tautan (`Belanja`, `Jual`, `Akun`, link `rgba(255,255,255,.66)` ke route yang sudah ada), garis pemisah `border-espresso-ink/10`, baris bawah copyright. Tanpa input newsletter (tidak ada backend/newsletter) dan tanpa route/data baru.

### 3.3 Layout Halaman Dashboard (`/seller/dashboard`)
- Grid 12 kolom (desktop): baris 1 = 3 kartu metrik revenue (kartu krem `subtle`, radius 16px); baris 2 = 3 kartu metrik jumlah order; baris 3 = grafik tren (span 8) + breakdown status (span 4); baris 4 = top produk (span 7) + low-stock (span 5). Di tablet/mobile menyusut ke 1–2 kolom. Kartu grafik/tabel putih (`surface`) dengan border `line`.

---

## 4. Inventaris Komponen, Varian, & State

### 4.1 Komponen Umum (M1–M4, dipertahankan)
`Button`, `FormField`, `RoleSelector`, `Alert`, `ProtectedRoute`, `RoleBadge`, `ProductCard`, `ProductGrid`, `CatalogFilters`, `CatalogPagination`, `ImageGallery`, `ProductForm`, `ImageUploader`, `CartItemRow`, `CartSummary`, `OrderStatusBadge`, `OrderItemList`, `OrderRow`, `CheckoutForm`, `OrderFilters`, `SellerOrderRow`, `SellerOrderStatusActions`, `SellerOrderFilters`, `StockEditor`, `StockBadge`, `SellerOrderItemList`.

**Gaya umum komponen (retemakan "Warm Editorial Minimal"):**
- `Button` primer = `bg-brand text-espresso-ink rounded-control` (pill hitam, hover `bg-brand-hover`); sekunder = `border border-line bg-canvas text-ink rounded-control` (pill putih/outline, hover `bg-subtle`); danger = `border border-danger bg-canvas text-danger rounded-control`; ghost = `text-ink-soft` (hover `bg-subtle text-ink`); disabled = `bg-subtle text-ink-muted`. Teks tombol **Outfit, sentence case, tanpa uppercase/italic**.
- `FormField`/input/select/textarea = `bg-canvas border border-field text-ink rounded-input` (focus `ring-2 ring-focus`), label **sentence case** (Outfit, `text-sm`); error `text-danger`.
- `Alert` = `bg-canvas border border-line rounded-card` dengan ikon + teks; varian `success`/`warning`/`danger` memakai token status pada ikon/dot + teks `ink-soft`.
- `Card` = `bg-surface border border-line rounded-card` (hover `border-brand`/`bg-subtle`). Untuk kartu statistik/dashboard pakai `bg-subtle rounded-card` (krem) **tanpa border**.
- `ProductCard` (katalog): tile gambar `bg-subtle rounded-card` (16px) + **badge pill putih kiri-atas** (`rounded-badge bg-canvas text-ink` + dot status) + info produk **di bawah tile** (kategori `ink-muted` sentence case, nama Lexend 15–16px, harga Outfit semibold). Tanpa border luar; hover hanya mengangkat thumbnail ringan.
- `Badge` (status/peran): pill (`rounded-badge`, 999px) tint sangat lembut + teks gelap + dot warna status (§2.1).
- `Footer`: kartu `bg-espresso text-espresso-ink rounded-espresso` (28px) hampir selebar layar (margin `8px`), link `text-espresso-ink/70` dengan focus ring putih (`ring-espresso-ink`), grid kolom + copyright; tanpa newsletter.
- `CatalogFilters` (panel filter katalog): permukaan **sand** (`bg-sand text-ink rounded-card`, tanpa border) agar hangat dan tetap menyatu dengan halaman putih + tile krem; label `ink-soft`, input/select putih (`bg-canvas text-ink`), checkbox standar dengan aksen `brand`, tombol reset varian ghost, chip filter aktif putih (`bg-canvas text-ink-soft border-line`), pesan error `text-danger` (kontras ≈ 5.7:1 di atas sand).

### 4.2 Komponen Dashboard (M5)
| Komponen | Varian | State yang Wajib Didukung |
|---|---|---|
| **`MetricCard`** | Kartu krem (`bg-subtle rounded-card`) + label kecil `ink-muted` + nilai besar Lexend + sub-label periode | **Default**, **Loading** (skeleton), **Empty** (nilai `0` tetap tampil). |
| **`SalesTrendChart`** | `LineChart`/`AreaChart` (datar, 2D, garis `brand`, area `brand/10`) + pemilih `range` | **Default**, **Loading**, **Empty** (tanpa data → pesan), **Error** (refetch). |
| **`TopProductsTable`** | Tabel putih + divider `line` (nama, SKU mono, qty, revenue) | **Default**, **Empty** ("Belum ada penjualan"), **Loading**. |
| **`LowStockPanel`** | Kartu krem daftar produk low-stock + `StockBadge` + tautan inventory | **Default**, **Empty** ("Semua stok aman"), **Loading**. |
| **`OrderStatusBreakdown`** | `PieChart`/bar kecil per status + `OrderStatusBadge` (pill tint + dot) | **Default**, **Loading**, **Empty** (semua `0`). |
| **`RangeSwitcher`** | Segmented `Hari`/`Minggu`/`Bulan`; aktif = pill ink (`bg-brand text-espresso-ink`) | **Default**, **Active**, **Disabled** (fetching). |

---

## 5. Alur Navigasi & Wireframe Teks per Halaman

### 5.1 Diagram Alur Navigasi (M1 + M2 + M3 + M4 + M5) — tidak berubah
```text
[ / (Beranda Publik) ]
   ├── [ /catalog ] ────────────> Grid + filter + sort + pagination
   │        └── [ /products/[slug] ] ──> Detail + galeri (tombol "Tambah ke Keranjang")
   ├── [ /login ] / [ /register ]
   ├── CUSTOMER ──> [ /cart ] ────> [ /checkout ] ──> [ /checkout/success?orderNumber=... ]
   │                └──> [ /orders ] ──> [ /orders/[id] ] (cancel bila PENDING)
   └── SELLER ────> [ /seller ] ──> [ /seller/products ] (M2)
                        ├──> [ /seller/orders ] ──> [ /seller/orders/[id] ] (ubah status)   (M4)
                        ├──> [ /seller/inventory ] (edit stok + indikator low/out)          (M4)
                        └──> [ /seller/dashboard ] (metrik + tren + top + low + breakdown)  (M5)
```

### 5.2 Wireframe `/seller/dashboard` (retemakan hangat editorial)
```text
+-------------------------------------------------------------------------------+
| (●) NiagaGrid   Katalog   Ruang Penjual         [SELLER] Budi   (◯)  [Keluar] |  ← putih, border-b line
+-------------------------------------------------------------------------------+
| Dashboard Penjualan (Lexend, sentence case, tracking negatif)                  |
|                                                                               |
| +-----------------------+  +-----------------------+  +----------------------+ |  ← bg-subtle (krem), radius 16px
| | Revenue Hari Ini      |  | Revenue Minggu Ini    |  | Revenue Bulan Ini   | |
| | Rp 899.000            |  | Rp 12.350.000         |  | Rp 89.400.000        | |  ← Lexend, ink
| +-----------------------+  +-----------------------+  +----------------------+ |
| +-----------------------+  +-----------------------+  +----------------------+ |
| | Pesanan Hari Ini      |  | Pesanan Minggu Ini    |  | Pesanan Bulan Ini   | |
| | 3                     |  | 41                    |  | 210                  | |
| +-----------------------+  +-----------------------+  +----------------------+ |
|                                                                               |
| Tren Penjualan          [ Hari | Minggu | Bulan ]  (aktif = pill ink)         |
| +---------------------------------------------------------------------------+ |
| |  Rp ████ (AreaChart garis brand, gridline line, label ink-muted)          | |  ← putih, border line
| +---------------------------------------------------------------------------+ |
|                                                                               |
| +-----------------------------+  +------------------------------------------+ |
| | Top 5 Produk                |  | Status Pesanan (pill tint + dot)         | |
| | 1. Headphone Bluetooth  42x |  | ● PENDING 3  ● PROCESSING 5  ● SHIPPED 2 | |
| | 2. Kemeja Flanel        27x |  | ● DELIVERED 20  ● CANCELLED 1            | |
| +-----------------------------+  +------------------------------------------+ |
| | Stok Menipis (< 10)        |                                                |
| | Rak Serbaguna — Stok 5 [Menipis] → ke Inventaris                           |
| +----------------------------------------------------------------------------- |
| (state kosong: "Belum ada penjualan" + CTA; state error: "Gagal memuat" + Coba Lagi)
+-------------------------------------------------------------------------------+
| Footer espresso (radius 28px), hampir selebar layar: kolom tautan + copyright      |
+-------------------------------------------------------------------------------+
```

### 5.3 Wireframe Beranda (`/`) — hero ala referensi BEETLE PRO

```text
+-------------------------------------------------------------------------------+
| Header putih: (logo) NiagaGrid   Katalog ...          [Masuk] [Daftar Akun]    |
+-------------------------------------------------------------------------------+
|  (margin 8px)                                                                 |
|  +-------------------------------------------------------------------------+  |
|  | kartu krem #F4F2EF rounded-hero 20px                                     |  |
|  |  Kiri:                                   Kanan:                          |  |
|  |   "Belanja tenang" (Lexend 4xl-3.5rem)   Foto cutout PNG transparan     |  |
|  |   "– untuk setiap kebutuhan"             wanita + kantong belanja       |  |
|  |   paragraf ink-soft                      hitam & oranye, tanpa tambahan |  |
|  |   [Belanja Sekarang (ikon tas)] pill     (tanpa lingkaran/shadow)       |  |
|  |   (Alert sesi error + Coba Lagi)                                         |  |
|  |  (mobile: satu kolom, foto di bawah)                                     |  |
|  +-------------------------------------------------------------------------+  |
| Footer espresso hampir selebar layar                                          |
+-------------------------------------------------------------------------------+
```

Beranda tidak menampilkan kartu produk unggulan di hero (dihapus atas permintaan); katalog tetap diakses lewat tombol "Belanja Sekarang" dan tautan navbar. Gambar di kanan hero adalah foto cutout **PNG transparan** `frontend/public/images/home/home-shopper.png` (794×1600, sumber Pexels #16367690 — seri yang sama dengan #16367686, lisensi Pexels, latar belakang studio dihapus) — wanita tersenyum membawa kantong belanja hitam dan oranye, rambut/sanggul utuh (foto #16367686 sebelumnya terpotong di bagian atas); **hanya sosok wanita dan tasnya** tanpa latar, tanpa lingkaran dekoratif, dan tanpa drop shadow. Tinggi tampilan `28rem` (mobile) → `34rem` (sm) → `42rem` (lg), `w-auto`, diposisikan tepat di tengah kolom kanan pada semua ukuran layar; blok teks hero diposisikan di tengah kolom kiri (`mx-auto max-w-xl`) lalu digeser sedikit ke kanan pada desktop (`lg:translate-x-6 xl:translate-x-10`) dengan format teks tetap rata kiri seperti semula. Di bagian atas kartu hero (tepat di bawah navbar) ada **search bar** pill (`role="search"`, input `id="home-search"`, ikon kaca pembesar, tombol "Cari" hitam) yang mengarahkan ke `/catalog?q=<kata kunci>`; saat diklik/fokus muncul popup "Pencarian populer" berlatar kaca transparan blur (`bg-canvas/65 backdrop-blur-md`) berisi chip pill (`Headphone`, `Lampu Meja`, `Kemeja Flanel`, `Rak Serbaguna`) yang langsung membuka katalog terfilter, dan popup menutup saat klik di luar atau tombol Escape. Halaman katalog membaca parameter `q` dan `category` dari URL. Selain hero, beranda menampilkan tiga section di bawahnya (semua memakai endpoint publik yang sudah ada, tanpa fitur/backend baru): (1) **Kategori — "Belanja sesuai kategori"**: grid 3 kartu `rounded-card bg-subtle` **dengan garis tepi tipis `border border-line`** dan **foto produk PNG transparan** (latar dihapus via `rembg u2net`, `object-contain` di area `aspect-[4/3]`, lokal di `public/images/home/categories/{elektronik-headphone,fashion,rumah-tangga}.png`, sumber Pexels) dari `GET /api/categories`; tombol bulat kanan-bawah berisi **ikon khas kategori** (headphone / kaos / lampu; fallback tag) bukan panah; tautan `/catalog?category=<slug>` + tombol "Lihat katalog"; (2) **"Baru di NiagaGrid"**: `ProductGrid` 4 kolom berisi 4 produk terbaru dari `GET /api/products?sort=newest&page=1&limit=4` (reuse `ProductCard`, `skeletonCount=4`) + tombol "Lihat semua"; (3) **"Kenapa NiagaGrid — Belanja dengan tenang"**: daftar **vertikal** 4 kartu banner lebar penuh section (`w-full h-56 sm:h-64 lg:h-72 rounded-hero overflow-hidden`) dengan **foto baru** 1400×500 di `public/images/home/values/{penjual-online,keranjang-online,harga-stok,pengiriman}.jpg` (Pexels: #7289732 penjual online mengemas pesanan dengan laptop & kardus, #7620626 belanja online dengan kartu di depan laptop + paket, #7018662 rak gudang berlabel stok, #5025663 kurir van), `object-cover`; **teks (judul + deskripsi) berada di kiri-bawah di dalam gambar** di atas gradien `from-espresso/90 via-espresso/35 to-transparent`, teks `espresso-ink`. Foto kategori elektronik diganti headphone hitam (Pexels #210927, PNG transparan) agar cutout bersih. Semua section punya state loading/empty/error. Hero mengisi seluruh tinggi viewport di bawah navbar (`min-h-[calc(100dvh-5rem)]` = 100dvh − navbar 4rem − padding `py-2` 1rem) sehingga footer berada setelah hero (di bawah fold), dengan margin putih 8px di sekeliling kartu.

### 5.4 Halaman Detail Produk (`/products/[slug]`) — diperkaya

Breadcrumb `← Katalog / Kategori / Nama`; grid utama: galeri gambar (kiri) dan info (kanan) — pill kategori, judul, harga + badge stok, `AddToCartButton`, serta kartu krem 3 poin kepercayaan (stok/harga dari penjual, total dihitung server saat checkout, status pesanan dapat dipantau). Di bawahnya dua kartu: **Deskripsi Produk** (teks penuh `whitespace-pre-line`) dan **Informasi Produk** (krem, `dl`: Kategori, SKU, Harga, Stok tersedia, Ketersediaan, Terjual, Ditambahkan, Terakhir diperbarui — format tanggal `id-ID`). Lalu section **"Produk lainnya"** (`RelatedProducts`): `ProductGrid` 4 produk dari `GET /api/products?sort=popular&page=1&limit=4` tanpa produk saat ini, tombol "Lihat semua" → `/catalog`; state loading/empty/error. Tidak ada endpoint/backend baru.

### 5.5 Favorit / Wishlist (`/wishlist`)

- **Backend**: model Prisma `WishlistItem` (`userId`, `productId`, unik per pasangan, cascade saat user/produk dihapus) dengan `GET /api/wishlist`, `POST /api/wishlist/:productId` (idempoten), dan `DELETE /api/wishlist/:productId`; semua wajib login (401 tanpa token), produk nonaktif ditolak (400) dan tidak ditampilkan di daftar, favorit terisolasi antar pengguna.
- **Frontend**: `WishlistButton` (ikon hati bulat di kanan-atas tile `ProductCard`, tombol pill ringkas "Simpan ke Favorit"/"Tersimpan di Favorit" di kanan pill kategori pada halaman detail, sebaris dengannya) memakai satu cache TanStack Query `['wishlist']` yang sama dengan badge angka di navbar; tamu yang menekan hati diarahkan ke `/login`. Halaman `/wishlist` (terproteksi, semua peran) menampilkan `ProductGrid` dengan state loading/error/kosong dan tombol "Jelajahi Katalog".

---

## 6. Aturan Aksesibilitas (WCAG 2.1 AA)

1. **Kontras**: semua kombinasi teks/latar memenuhi ambang AA (lihat tabel §2.4). Pengecualian yang tercatat dan aturan penggantinya: `success`/`warning` tidak dipakai sebagai teks di atas `subtle`; `ink-muted` tidak dipakai sebagai teks normal di atas `sand`.
2. **Label & Asosiasi**: tiap input `id` + `<label htmlFor>`; pesan error terhubung `aria-describedby` + `aria-invalid="true"`; label tetap terbaca (sentence case, ukuran ≥ 14px).
3. **Keyboard & Focus**: semua elemen interaktif (pemilih `range`, tautan panel low-stock, pagination) terjangkau `Tab` dengan **focus ring ink 2px offset 2px** (`focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas`).
4. **Grafik & warna tidak tunggal**: grafik punya `aria-label`/`role="img"` dengan ringkasan teks; badge status selalu ada teks label + dot/ikon; jangan membedakan data hanya lewat warna.
5. **Angka**: metrik/harga/stok/`orderNumber` memakai `tabular-nums` dan kontras cukup.

---

## 7. Aturan Copywriting & Pesan Antarmuka (Bahasa Indonesia)

Gunakan Bahasa Indonesia lugas, sopan, spesifik. Nada **editorial-hangat** (kalimat penuh, ramah, tidak agresif), namun label fungsional M1–M6 **tidak berubah**. Label/heading memakai **sentence case** (kapital hanya di awal kalimat/proper noun), **bukan uppercase**.

| Konteks | Copy yang Digunakan |
|---|---|
| **Judul Dashboard** | `"Dashboard Penjualan"` |
| **Label Metrik Revenue** | `"Revenue Hari Ini"`, `"Revenue Minggu Ini"`, `"Revenue Bulan Ini"` |
| **Label Metrik Order** | `"Pesanan Hari Ini"`, `"Pesanan Minggu Ini"`, `"Pesanan Bulan Ini"` |
| **Judul Tren** | `"Tren Penjualan"` |
| **Pemilih Range** | `"Hari"`, `"Minggu"`, `"Bulan"` |
| **Judul Top Produk** | `"Top 5 Produk"` |
| **Judul Low Stock** | `"Stok Menipis"` (sub: `"Stok < 10"`) |
| **Judul Breakdown** | `"Status Pesanan"` |
| **Empty Dashboard** | `"Belum ada penjualan. Bagikan katalog Anda untuk mulai berjualan."` |
| **Empty Low Stock** | `"Semua stok aman."` |
| **Error Load** | `"Gagal memuat data dashboard."` + aksi `"Coba Lagi"` |
| **CTA Low Stock** | `"Kelola Inventaris"` → `/seller/inventory` |
| **Nilai Rupiah** | `"Rp 150.000"` (pemisah ribuan `id-ID`) |

---

## 8. Pemetaan Token → Realisasi (untuk executor frontend)

Nilai token §2 direalisasikan **sekali** di `frontend/src/styles/globals.css` (`@theme` Tailwind 4) dengan nama semantik berikut; komponen hanya memakai nama semantik (mis. `bg-canvas`, `text-ink`, `border-line`, `bg-brand`, `bg-subtle`), **bukan** hex mentah:

| Nama CSS (`@theme`) | Nilai | Catatan |
|---|---|---|
| `--color-canvas` | `#FFFFFF` | |
| `--color-surface` | `#FFFFFF` | |
| `--color-subtle` | `#F4F2EF` | |
| `--color-sand` | `#ECE6DE` | token baru |
| `--color-line` | `#EAE4DD` | |
| `--color-ink` | `#151311` | |
| `--color-ink-soft` | `#4A443E` | |
| `--color-ink-muted` | `#6F6962` | |
| `--color-field` | `#8A847C` | |
| `--color-brand` | `#151311` | |
| `--color-brand-hover` | `#2E2824` | |
| `--color-focus` | `#151311` | |
| `--color-espresso` | `#2E2824` | token baru |
| `--color-espresso-ink` | `#FFFFFF` | token baru |
| `--color-seller` | `#92400E` | |
| `--color-customer` | `#075985` | |
| `--color-success` | `#15803D` | |
| `--color-warning` | `#B45309` | |
| `--color-danger` | `#B91C1C` | |
| `--color-status-indigo` | `#4338CA` | |
| `--color-status-neutral` | `#6F6962` | |
| `--radius-card` | `1rem` (16px) | |
| `--radius-hero` | `1.25rem` (20px) | token baru |
| `--radius-espresso` | `1.75rem` (28px) | token baru |
| `--radius-control` | `999px` (pill) | untuk tombol |
| `--radius-input` | `0.75rem` (12px) | token baru, untuk input/textarea/select |
| `--radius-badge` | `999px` (pill) | untuk badge |
| `--font-display` | Lexend Variable (via `next/font/google`) | fallback system sans; sentence case, 500–600, tracking negatif |
| `--font-body` | Outfit Variable (via `next/font/google`) | fallback system sans |

**Perubahan terkait di `globals.css`**: `color-scheme: light` (bukan `dark`); `body` = `bg-canvas text-ink-soft font-body`; `::selection` = `background-color: var(--color-brand); color: var(--color-espresso-ink)`.

**Perubahan pemetaan yang wajib diperhatikan executor**:
- `rounded-control` berubah arti dari "radius 4px" menjadi **pill 999px** (tombol). Input/textarea/select yang saat ini memakai `rounded-control` **harus dipindah** ke `rounded-input` (12px).
- `rounded-badge` berubah dari 2px menjadi **pill 999px**; icon bulat memakai `rounded-full`.
- `font-display` tetap nama token-nya, tetapi isinya Lexend (sentence case) — hapus semua `uppercase`/`italic`/`tracking-wide` pada heading/label.
- `bg-brand`/`text-brand` berubah arti dari merah menjadi **ink `#151311`**; teks pada tombol primer memakai `text-espresso-ink`.

Perubahan token hanya lewat `planner`; executor frontend **tidak** boleh menambah warna/`@theme` baru tanpa persetujuan.
