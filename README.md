# README.md — JCHRIMBA

<div align="center">

# JCHRIMBA

**Belajar kode, langsung terasa.**

Platform belajar pemrograman interaktif untuk pemula. Pelajari HTML, CSS, dan JavaScript
melalui pelajaran terstruktur, editor kode langsung di browser, dan latihan dengan penilaian otomatis.

![Status](https://img.shields.io/badge/status-development-orange)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![License](https://img.shields.io/badge/license-private-red)

</div>

---

## Prasyarat

| Alat | Versi Minimum | Terverifikasi di mesin dev |
|---|---|---|
| Node.js | 20.19+ atau 22.12+ (Next.js 16 + Prisma 7) | v24.16.0 ✅ |
| npm | 10+ | 11.13.0 ✅ |
| Git | 2.x | 2.56.0 ✅ |
| PostgreSQL | 16+ (atau Neon cloud) | psql 18.4 terpasang, koneksi memakai Neon |

---

## Cara Setup Development

### 1. Clone Repository

```bash
git clone https://github.com/HAFIZH080116/JCHRIMBA.git
cd JCHRIMBA
```

### 2. Install Dependensi

```bash
npm ci
```

### 3. Konfigurasi Environment

```bash
cp .env.example .env.local
# Edit .env.local dengan nilai yang benar (lihat .env.example untuk panduan)
```

Variabel yang wajib diisi: `DATABASE_URL`, `AUTH_SECRET`, `NEXTAUTH_URL`.
`AUTH_SECRET` bisa dibuat dengan `openssl rand -base64 32` (atau `npx auth secret`).
**Jangan pernah commit `.env` / `.env.local`.**

### 4. Setup Database

```bash
npm run db:generate     # generate Prisma Client
npm run db:migrate      # jalankan migrasi (dev)
npm run db:seed         # seed konten
```

> Prisma 7 memakai `prisma.config.ts` untuk konfigurasi datasource dan perintah seed.

### 5. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Perintah yang Tersedia

```bash
npm run dev          # Development server (Next.js + Turbopack)
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint  (sudah diperbaiki: `eslint .`)
npm run type-check   # TypeScript type check (tsc --noEmit)
npm run test         # Vitest  (CATATAN: masih gagal, lihat di bawah)
npm run test:watch   # Test dalam mode watch
npm run db:generate  # Generate Prisma Client
npm run db:migrate   # Buat & jalankan migrasi baru (dev)
npm run db:push      # Push schema tanpa migrasi (hanya untuk prototyping)
npm run db:seed      # Seed konten
npm run db:studio    # Database GUI (Prisma Studio)
```

### Status perintah verifikasi (diperiksa 2026-10-21)

| Perintah | Hasil | Catatan |
|---|---|---|
| `npm run lint` | ✅ **LULUS** | 0 error, 7 warning (6 `no-console` di `prisma/seed.ts`, 1 `jsx-a11y` di `SandboxEditor.tsx:89`) |
| `npm run type-check` | ✅ LULUS | `tsc --noEmit` tanpa error |
| `npm run test` | ❌ **GAGAL** | `Cannot find dependency 'jsdom'` + `No test files found` → butuh `npm i -D jsdom` + test file |
| `npm run build` | ✅ LULUS | 13 route ter-build, proxy/middleware terdeteksi |

> `next lint` **dihapus di Next.js 16**. Script `lint` sudah diubah menjadi `eslint .`
> dan `eslint.config.mjs` memakai flat config native `eslint-config-next` (bukan `FlatCompat`).
> Referensi: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/03-eslint.md`.

---

## Struktur Proyek

Lihat [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) untuk struktur folder lengkap
(bagian "Struktur Folder" memisahkan yang sudah ada dan yang masih direncanakan).

---

## Kontribusi

### Untuk Orang 1 (Lead Developer)

1. Buat branch dari `main`: `git checkout -b feat/nama-fitur`
2. Kerjakan perubahan
3. Pastikan lint, type check, dan test lulus: `npm run lint && npm run type-check && npm run test`
4. Commit dengan Conventional Commits: `git commit -m "feat: tambah halaman pelajaran"`
5. Push dan buat PR ke `main`

### Untuk Orang 2 (Assistant Developer)

1. Buat branch dari `main`: `git checkout -b content/nama-materi`
2. Tambah atau ubah file di folder `content/`
   ⚠️ **Folder `content/` belum ada.** Alur ini baru bisa dipakai setelah pipeline
   konten berbasis file diimplementasikan (keputusan D-02 di `DECISIONS.md`).
   Sementara ini, konten masih ditulis langsung di `prisma/seed.ts` oleh Orang 1.
3. Ikuti format di [`CONTENT-GUIDE.md`](./CONTENT-GUIDE.md)
4. Buat PR ke `main` dengan template PR *(template belum ada — target Tahap 9)*
5. Tunggu review Orang 1

### Aturan PR

- Semua PR ke `main` memerlukan review.
- PR tidak boleh berisi file `.env`, `node_modules`, atau build output.
- Semua CI check harus lulus sebelum merge. *(CI belum dikonfigurasi)*

---

## Dokumen Penting

| Dokumen | Deskripsi |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | Aturan untuk AI agent dan kontributor |
| [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) | Rencana proyek, tahapan, risiko, status implementasi |
| [`DECISIONS.md`](./DECISIONS.md) | Keputusan teknis terkonfirmasi + yang masih menunggu approval |
| [`DATABASE-DESIGN.md`](./DATABASE-DESIGN.md) | Model data dan relasi |
| [`API-CONTRACT.md`](./API-CONTRACT.md) | Kontrak API endpoint |
| [`SECURITY.md`](./SECURITY.md) | Keamanan, threat model, daftar risiko tersisa |
| [`TESTING.md`](./TESTING.md) | Strategi dan status pengujian |

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) — `proxy.ts` menggantikan `middleware.ts`
- **Bahasa:** TypeScript 5.8 (strict mode)
- **Styling:** Tailwind CSS 4 (konfigurasi via CSS)
- **Database:** PostgreSQL (Neon) via Prisma 7 + `@prisma/adapter-pg`
- **Auth:** Auth.js v5 (`next-auth@5.0.0-beta.32`, beta — dikunci versi)
- **Hash password:** bcryptjs (cost factor 12)
- **Validasi:** Zod 4
- **Editor:** CodeMirror 6
- **Testing:** Vitest 5 + Testing Library
- **Deployment:** Vercel + Neon

---

## Lisensi

Proyek ini bersifat privat. Hak cipta dimiliki oleh tim JCHRIMBA.
Konten pelajaran ditulis orisinal oleh tim. Tidak ada konten yang disalin dari platform lain.
