# JCHRIMBA — Platform Belajar Web Development Interaktif (HTML, CSS, & JavaScript)

> Platform pembelajaran web development interaktif berbahasa Indonesia dengan pendekatan *Atelier Kode & Blueprint Editorial*. Pengguna mempelajari **HTML Dasar**, **CSS Dasar**, **JavaScript Dasar**, hingga **Proyek Akhir: Aplikasi Web Interaktif** melalui video pembelajaran dari kanal YouTube **WPU (`@sandhikagalihWPU` — Web Programming UNPAS)**, materi terstruktur, kuis konsep, serta latihan praktik langsung di editor kode terisolasi (*live preview*) dengan penilaian otomatis di sisi server.

---

## 1. Fitur Utama

- **Kurikulum 4 Jalur Berjenjang (23 Materi & 23 Tantangan Praktik):**
  1. **HTML Dasar** (9 pelajaran) — Struktur dokumen, heading, paragraf, tautan, gambar, daftar, tabel, dan formulir.
  2. **CSS Dasar** (5 pelajaran) — Pengenalan CSS, selector, Box Model, Flexbox, dan desain responsif (*media queries*).
  3. **JavaScript Dasar** (6 pelajaran) — Variabel & tipe data, fungsi, percabangan `if/else`, array & perulangan, manipulasi DOM, dan *event listener*.
  4. **Proyek Akhir: Aplikasi Web Interaktif** (3 pelajaran) — Terbuka otomatis setelah menyelesaikan kursus HTML, CSS, dan JavaScript 100%.
- **Video Pembelajaran WPU (`@sandhikagalihWPU`):** Integrasi pemutar YouTube bebas pelacakan (`youtube-nocookie.com`) yang terhubung langsung ke materi Web Programming UNPAS (Sandhika Galih).
- **Live Code Sandbox & Lab Playground (`/playground`):** Editor multi-tab (HTML, CSS, JS) berbasis CodeMirror 6 dengan pratinjau `iframe` terisolasi (`sandbox="allow-scripts"`, CSP `connect-src 'none'`), panel konsol virtual, dan *watchdog* anti-*infinite-loop*.
- **Penilaian Latihan Otoritatif Server (*Server-Side Tier-1 Grader*):** Evaluasi struktur DOM, properti CSS, dan sintaks JavaScript dilakukan secara aman di server melalui JSDOM tanpa mengeksekusi skrip tidak tepercaya.
- **Kamus Kode Interaktif (`/cheatsheet`) & Sertifikat Kelulusan (`/certificates/[id]`, `/verify`):** Referensi cepat sintaks HTML/CSS/JS serta penerbitan dan verifikasi sertifikat penyelesaian kursus.
- **Proteksi Akses & Keamanan:** Middleware autentikasi (`src/proxy.ts`) mengarahkan pengunjung yang belum memiliki akun ke halaman `/login` saat mengakses materi pembelajaran, Lab Playground, maupun Kamus Kode.

---

## 2. Stack Teknologi

- **Framework:** Next.js 16 (App Router, Turbopack, `src/proxy.ts`)
- **Bahasa:** TypeScript (Strict Mode)
- **Styling:** Tailwind CSS v4 + CSS Custom Properties (*Dark Atelier* & *Light Blueprint Paper*)
- **Database & ORM:** PostgreSQL (Neon Serverless) + Prisma 7 (`@prisma/adapter-pg`)
- **Autentikasi:** Auth.js v5 (`next-auth@beta`) dengan sesi JWT cookie `HttpOnly`
- **Editor Kode:** CodeMirror 6 (HTML, CSS, JavaScript)
- **Penilai Server:** JSDOM (`src/lib/server-grader.ts`) + Validasi Skema Zod 4
- **Pengujian & Kualitas:** Vitest 5 + React Testing Library + ESLint 9

---

## 3. Langkah Instalasi & Menjalankan Lokal

### Prasyarat
- Node.js `v20+` atau `v24+` (terverifikasi pada Node.js `v24.16.0`)
- npm `v10+` atau `v11+`
- PostgreSQL database URL (Neon Serverless atau PostgreSQL lokal)

### Langkah Setup
```bash
# 1. Kloning repository
git clone https://github.com/HAFIZH080116/JCHRIMBA.git
cd JCHRIMBA

# 2. Salin template variabel lingkungan
cp .env.example .env.local

# 3. Instal dependensi
npm install

# 4. Generate Prisma Client & Sinkronkan Skema Database
npm run db:generate
npm run db:push

# 5. Semai (Seed) Data Kurikulum dari content/courses/
npm run db:seed

# 6. Jalankan development server
npm run dev
```
Buka `http://localhost:3000` pada browser Anda.

---

## 4. Perintah Verifikasi & Kualitas

```bash
# Type check statis
npm run type-check

# Linting kode
npm run lint

# Menjalankan seluruh test suite otomatis
npm test

# Build produksi
npm run build
```

---

## 5. Referensi Dokumen Proyek

- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — Panduan deployment produksi ke Vercel & Neon PostgreSQL
- [`CONTENT-GUIDE.md`](./CONTENT-GUIDE.md) — Panduan struktur materi JSON di `content/courses/`
- [`API-CONTRACT.md`](./API-CONTRACT.md) — Kontrak endpoint REST API, skema Zod, dan rate limiting
- [`DATABASE-DESIGN.md`](./DATABASE-DESIGN.md) — Skema database Prisma dan relasi entitas
- [`SECURITY.md`](./SECURITY.md) — Arsitektur keamanan, isolasi sandbox, dan mitigasi OWASP
- [`TESTING.md`](./TESTING.md) — Strategi pengujian otomatis unit dan integrasi
