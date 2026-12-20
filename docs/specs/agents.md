# Kontrak Kerja Antar-Agent (`agents.md`)

Dokumen ini mengatur pembagian peran, batas kepemilikan direktori/file, protokol *handoff*, aturan perubahan kontrak API, serta daftar periksa penyelesaian (*Definition of Done*) bagi seluruh agent pada proyek **E-Commerce Dashboard**.

---

## 1. Peran & Tanggung Jawab Agent

| Agent | Peran Utama | Skill OpenCode yang Dimuat | Tanggung Jawab Spesifik |
|---|---|---|---|
| **`orchestrator`** | Pengatur Alur Kerja | — | Membaca `.workflow/task.md`, menjadwalkan urutan eksekusi (`planner` → `frontend` + `backend` → `validator`), memantau kegagalan, dan memicu iterasi perbaikan bila `validator` memberi `FAIL`. |
| **`researcher`** | Periset Eksternal | `oss-research` | Memverifikasi kompatibilitas versi & referensi pola (dijalankan sekali di M1; **tidak diulang untuk M6**). |
| **`planner`** | Arsitek & Perancang Spesifikasi | `nestjs-prisma`, `nextjs-pages` | Menerjemahkan `.workflow/task.md` + `.workflow/research.md` menjadi 6 dokumen `docs/specs/` + `.workflow/plan.md`. Tidak menulis kode aplikasi. |
| **`backend`** | Executor Backend | `nestjs-prisma`, `ponytail`; muat `jest-supertest-e2e` hanya saat menulis test | Mengerjakan hardening & coverage di `backend/` (guard rate limit, verifikasi keamanan, test hingga ≥ 70%) + menulis `README.md` & `.env.example` + `.workflow/execution-backend.md`. |
| **`frontend`** | Executor Frontend | `nextjs-pages`, `ponytail`; muat `antislop`/`antislop-ui` bila menyentuh visual | Menerapkan restyle tema terang hangat editorial "Warm Editorial Minimal" (`design.md` §2, referensi BEETLE PRO) **tanpa perubahan fungsional**; menjaga `frontend/` tetap lulus build/lint. Menulis `.workflow/execution-frontend.md`. |
| **`validator`** | Gatekeeper Kualitas | `web-security-review`, `ponytail-review` | Menjalankan build/lint/migrate/seed/test; memverifikasi tiap AC `docs/specs/prd.md`; menulis `STATUS: PASS`/`FAIL` di `.workflow/review.md`. Maksimal 2 putaran. |
| **`qa`** | Auditor Kualitas | `web-security-review`, `ponytail-audit` | **Dilewati di semua milestone**; audit kualitas cukup dari `validator`. |

---

## 2. Matriks Kepemilikan File & Direktori

| Path / Direktori | Pemilik Tunggal (Write) | Akses Baca | Aturan Ketat |
|---|---|---|---|
| `docs/specs/**` | `planner` | Semua agent | Executor/`validator` **dilarang** mengubah `docs/specs/`. |
| `.workflow/task.md` | `orchestrator` / User | Semua agent | Sumber instruksi milestone aktif. |
| `.workflow/research.md` | `researcher` | `planner`, `validator` | Dipertahankan lintas milestone. |
| `.workflow/plan.md` | `planner` | Semua agent | Rencana eksekusi milestone aktif. |
| `backend/**` (termasuk `backend/src/common/guards/login-rate-limit.guard.ts`) | `backend` | `frontend`, `validator` | Hanya `backend` boleh mengubah `backend/`. |
| `backend/uploads/**` | `backend` | `validator` | Penyimpanan gambar (runtime, ignore git). |
| `backend/.env.example` | `backend` | Semua agent | Hanya placeholder, tanpa secret nyata. |
| `scripts/services-up.sh`<br>`scripts/services-down.sh` | `backend` | `validator` | Podman rootless, **bukan** Docker Compose. |
| `README.md`, `.gitignore` (root) | `backend` | Semua agent | `backend` menulis deliverable dokumentasi M6 (ERD, mapping, trade-off). |
| `frontend/**` (termasuk `frontend/.env.example`) | `frontend` | `backend`, `validator` | Hanya `frontend` boleh mengubah `frontend/`. |
| `.workflow/execution-backend.md` | `backend` | `orchestrator`, `validator` | Ditulis di akhir sesi eksekusi. |
| `.workflow/execution-frontend.md` | `frontend` | `orchestrator`, `validator` | Ditulis di akhir sesi eksekusi. |
| `.workflow/review.md` | `validator` | Semua agent | `STATUS: PASS` / `STATUS: FAIL`. |

---

## 3. Format Artefak Handoff (`.workflow/*.md`)

1. **`.workflow/task.md`**: instruksi singkat milestone aktif.
2. **`.workflow/research.md`**: ringkasan untuk planner (versi, sumber+ tanggal, rekomendasi, belum terverifikasi).
3. **`.workflow/plan.md`**: ringkasan satu paragraf, daftar file `docs/specs/` dibuat/diubah, urutan kerja + dependensi, risiko & asumsi.
4. **`.workflow/execution-backend.md`** & **`.workflow/execution-frontend.md`**: **Status** (`COMPLETED`/`BLOCKED`); **Ringkasan**; **Daftar File**; **Bukti Verifikasi** (perintah + output aktual); **Catatan/Deviasi**.
5. **`.workflow/review.md`**: baris pertama `STATUS: PASS|FAIL`; tabel verifikasi tiap AC `prd.md`; hasil build/test/e2e/cov; temuan bila `FAIL`.

---

## 4. Aturan Ketat Kontrak API & Lingkup Milestone

1. **Dilarang Mengubah Kontrak API Secara Sepihak**:
   - Path (prefix `/api`), method, nama field JSON, cookie `refresh_token`, dan struktur error di `architecture-essentials.md` adalah kontrak tetap antara `frontend` dan `backend`.
   - Perubahan kontrak harus lewat `planner` (diperbarui di `architecture.md` + `architecture-essentials.md`).
2. **Kepatuhan Lingkup Milestone (*Scope Discipline*)**:
   - Kerjakan **hanya** fitur milestone aktif sesuai `.workflow/task.md`.
   - Pada **Milestone 6**, **dilarang** menambah endpoint/halaman/fitur baru, cron mingguan (`@nestjs/schedule`), atau dependensi baru. Satu-satunya penambahan perilaku adalah **rate limit login** (`LoginRateLimitGuard`, in-memory, ADR-16) dan env `LOGIN_RATE_LIMIT_*`.
3. **Larangan Menyalin Kode Mentah**: referensi open-source hanya inspirasi pola; tulis ulang sesuai konvensi proyek.

---

## 5. Checklist Definition of Done (DoD) per Executor — Milestone 6

### 5.1 Checklist Backend (`backend`)
- [ ] `LoginRateLimitGuard` (in-memory, kunci `IP+email`, fixed-window) dibuat di `common/guards/` + diterapkan di `auth.controller.ts` (`login`, `register`); unit test guard ada.
- [ ] Env `LOGIN_RATE_LIMIT_MAX` & `LOGIN_RATE_LIMIT_WINDOW_SECONDS` ditambah di `env.validation.ts` (optional + batas) dan di `.env.example` (placeholder).
- [ ] Melewati batas → `429` + header `Retry-After` + format error seragam (e2e membuktikan).
- [ ] CORS allowlist + `credentials: true` (tanpa wildcard) diverifikasi; cookie flags (`HttpOnly`, `SameSite=Lax`, `Path=/api/auth`, `Secure` prod, tanpa `Domain`) diassert di e2e auth; helmet aktif; CSRF cross-site → `403`.
- [ ] Semua DTO + `ValidationPipe` global (whitelist/forbid/transform); query whitelist menolak nilai liar (`400`).
- [ ] Tidak ada secret di repo: `.env` di-ignore, `.env.example` placeholder, grep bersih dari secret nyata.
- [ ] Error tidak membocorkan stack trace/`passwordHash`/`tokenHash`; format error seragam.
- [ ] Upload aman: magic bytes + path traversal (`404`) + `nosniff` + batas 5 MB/5 gambar + hapus file.
- [ ] `pnpm --dir backend build`, `test`, `test:e2e`, `test:cov` (≥ 70%, di luar `src/generated/**`) lulus 100%; seluruh skenario wajib brief §9 tercakup.
- [ ] Swagger metadata `1.0.0`/Milestone 6.
- [ ] `README.md` lengkap: setup, env, migrate/seed, perintah test, ERD (mermaid), mapping user story → endpoint → file, trade-off (JWT storage, upload, Prisma vs TypeORM, Pages Router vs App Router), akun seed, catatan `youtube.link` diisi manual.
- [ ] Verifikasi ulang end-to-end dengan seed (DoD brief §12).
- [ ] `.workflow/execution-backend.md` selesai ditulis.

### 5.2 Checklist Frontend (`frontend`)
- [ ] **Restyle visual** (bukan fitur): token "Warm Editorial Minimal" `design.md` §2 direalisasikan di `frontend/src/styles/globals.css` (`@theme` Tailwind 4); semua warna lewat token semantik, **tanpa warna mentah baru**; radius card 16px, hero 20px, espresso/footer 28px, tombol/badge pill 999px, input 12px; tambah token baru `sand`, `espresso`, `espresso-ink`, `--radius-hero`, `--radius-espresso`, `--radius-input`.
- [ ] Font heading/nav **Lexend** (sentence case, bobot 500–600, tracking negatif) + body **Outfit** dimuat via `next/font/google` (fallback system sans); **hapus** uppercase/italic pada heading/label; `color-scheme: light`; Toaster `theme="light"`.
- [ ] Header `bg-canvas border-b border-line` putih (tanpa garis aksen merah), wordmark Lexend kiri + ikon bulat krem; kartu katalog = tile `bg-subtle rounded-card` + badge pill putih kiri-atas + info di bawah tile; kartu statistik/dashboard krem `bg-subtle rounded-card`; kartu putih `bg-surface border border-line`; tombol primer pill hitam teks putih, sekunder pill putih/outline `line`; input `rounded-input` (12px) dengan border `field`; focus ring ink 2px offset 2px; badge status pill tint lembut + teks gelap + dot warna (dibedakan lewat teks/ikon, bukan warna saja); footer kartu `bg-espresso rounded-espresso` teks putih transparan (konten statis).
- [ ] Tidak ada perubahan fungsional; Next.js Pages Router (`pages/`), tanpa folder `app/`; seluruh route/data/perilaku M1–M5 tetap berfungsi.
- [ ] Kontras WCAG AA terpenuhi (lihat tabel `design.md` §2.4); `pnpm --dir frontend build` lulus tanpa error TS; `pnpm --dir frontend lint` exit 0.
- [ ] `frontend/.env.example` tetap `NEXT_PUBLIC_API_BASE_URL=/api` + `NEXT_PUBLIC_API_PROXY_TARGET=http://localhost:3000`; tidak ada URL backend hardcode.
- [ ] `.workflow/execution-frontend.md` selesai ditulis.

---

## 6. Konvensi Commit & Penyimpanan Repositori

- Commit setelah satu milestone `STATUS: PASS`.
- Format pesan commit, contoh:
  - `feat(m6): add login rate-limit guard and security tests`
  - `docs(m6): complete README with ERD, mapping, and trade-offs`
- Jangan commit `.env` berisi secret, `node_modules/`, hasil build (`dist/`, `.next/`), `backend/src/generated/`, atau `backend/uploads/`. Pastikan tercantum di `.gitignore`.
- `youtube.link` **diisi manual** setelah rekaman; jangan commit placeholder palsu.
