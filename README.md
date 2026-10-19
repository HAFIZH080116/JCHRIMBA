# README.md — JCHRIMBA

<div align="center">

# JCHRIMBA

**Belajar kode, langsung terasa.**

Platform belajar pemrograman interaktif untuk pemula. Pelajari HTML, CSS, dan JavaScript
melalui pelajaran terstruktur, editor kode langsung di browser, dan latihan dengan penilaian otomatis.

![Status](https://img.shields.io/badge/status-development-orange)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![License](https://img.shields.io/badge/license-private-red)

</div>

---

## Prasyarat

| Alat | Versi Minimum |
|---|---|
| Node.js | 20.x LTS |
| npm | 10.x |
| Git | 2.x |
| PostgreSQL | 16.x (atau Neon cloud) |

---

## Cara Setup Development

### 1. Clone Repository

```bash
git clone https://github.com/[org]/jchrimba.git
cd jchrimba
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

### 4. Setup Database

```bash
# Jalankan migrasi
npx prisma migrate dev

# Seed data konten
npx prisma db seed
```

### 5. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Perintah yang Tersedia

```bash
npm run dev          # Development server (Next.js)
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint
npm run test         # Vitest unit + integration test
npm run test:watch   # Test dalam mode watch
npx tsc --noEmit     # TypeScript type check
npx prisma studio    # Database GUI (Prisma Studio)
npx prisma migrate dev    # Buat dan jalankan migrasi baru
npx prisma db seed        # Seed konten dari file content/
```

---

## Struktur Proyek

Lihat [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) untuk struktur folder lengkap.

---

## Kontribusi

### Untuk Orang 1 (Lead Developer)

1. Buat branch dari `main`: `git checkout -b feat/nama-fitur`
2. Kerjakan perubahan
3. Pastikan lint, type check, dan test lulus: `npm run lint && npx tsc --noEmit && npm run test`
4. Commit dengan Conventional Commits: `git commit -m "feat: tambah halaman pelajaran"`
5. Push dan buat PR ke `main`

### Untuk Orang 2 (Assistant Developer)

1. Buat branch dari `main`: `git checkout -b content/nama-materi`
2. Tambah atau ubah file di folder `content/`
3. Ikuti format di [`CONTENT-GUIDE.md`](./CONTENT-GUIDE.md)
4. Buat PR ke `main` dengan template PR
5. Tunggu review Orang 1

### Aturan PR

- Semua PR ke `main` memerlukan review.
- PR tidak boleh berisi file `.env`, `node_modules`, atau build output.
- Semua CI check harus lulus sebelum merge.

---

## Dokumen Penting

| Dokumen | Deskripsi |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | Aturan untuk AI agent dan kontributor |
| [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) | Rencana proyek, tahapan, risiko |
| [`DATABASE-DESIGN.md`](./DATABASE-DESIGN.md) | Model data dan relasi |
| [`API-CONTRACT.md`](./API-CONTRACT.md) | Kontrak API endpoint |
| [`SECURITY.md`](./SECURITY.md) | Keamanan dan threat model |
| [`TESTING.md`](./TESTING.md) | Strategi pengujian |
| [`CONTENT-GUIDE.md`](./CONTENT-GUIDE.md) | Panduan pembuatan konten pelajaran |

---

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Bahasa:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** Auth.js v5
- **Validasi:** Zod
- **Editor:** CodeMirror 6
- **Deployment:** Vercel + Neon

---

## Lisensi

Proyek ini bersifat privat. Hak cipta dimiliki oleh tim JCHRIMBA.
Konten pelajaran ditulis orisinal oleh tim. Tidak ada konten yang disalin dari platform lain.
