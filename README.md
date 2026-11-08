# JCHRIMBA — Game Belajar Web Development (Retro 2D Pixel RPG)

> Platform game edukasi web development untuk pemula berbahasa Indonesia dengan estetika retro 2D pixel minimalis. Pengguna menjelajahi tiga dunia (**HTML Dungeon**, **CSS Forest**, dan **JavaScript Castle**), menulis kode di editor terisolasi dengan live preview, dinilai otomatis di server, serta mengumpulkan XP, koin, dan progres.

---

## 1. Stack Teknologi

- **Framework:** Next.js 16 (App Router, Turbopack, `proxy.ts`)
- **Bahasa:** TypeScript (Strict Mode)
- **Styling:** Tailwind CSS v4 + Desain Sistem Pixel Minimalis (Border 2px, Flat, Hard Shadow)
- **Database:** PostgreSQL (Neon Serverless)
- **ORM:** Prisma 7 (`@prisma/adapter-pg`)
- **Autentikasi:** Auth.js v5 (NextAuth beta) dengan cookie HttpOnly
- **Editor Kode:** CodeMirror 6 (Multi-tab HTML, CSS, JS)
- **Sandbox Preview:** `iframe` ber-origin terisolasi dengan CSP ketat (`connect-src 'none'`)
- **Pengujian:** Vitest 5 + Testing Library
- **Linting:** ESLint 9 (Flat Config)

---

## 2. Struktur Tata Letak Lobi Belajar (Desktop 3-Kolom)

1. **Menu Atas:** Status Koin Emas, Indikator AP Stamina, Selector Dunia, dan Profil Akun.
2. **Panel Karakter (Kiri):** Avatar pixel, Level, Bar XP bertingkat, Bar AP, dan Skill Icons.
3. **Daftar Quest (Tengah):** 3 Quest aktif memandu pemain dari stage ke stage.
4. **Panel Projek Game (Kanan):** Pratinjau Boss Stage yang dirakit sedikit demi sedikit.
5. **NPC Pemandu (Bawah):** Kotak dialog teks pemandu dengan potret NPC beranimasi 2-frame.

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

# 4. Generate Prisma Client & Migrasi Database
npm run db:generate
npm run db:push

# 5. Semai (Seed) Data Dunia & Stage RPG dari content/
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

## 5. Referensi Dokumen Arsitektur

- [`AGENTS.md`](./AGENTS.md) — Aturan proyek developer solo dan pedoman AI agent
- [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) — Rencana lingkup MVP, roadmap, dan batasan sistem
- [`DESIGN-SYSTEM.md`](./DESIGN-SYSTEM.md) — Spesifikasi pixel art, palet 16-warna, tipografi, dan sprite
- [`ASSETS.md`](./ASSETS.md) — Katalog aset grafis sprite orisinal dan lisensi
- [`DATABASE-DESIGN.md`](./DATABASE-DESIGN.md) — Diagram relasi ERD dan arsitektur ledger append-only
- [`API-CONTRACT.md`](./API-CONTRACT.md) — Kontrak endpoint REST, skema Zod, dan rate limit
- [`SECURITY.md`](./SECURITY.md) — Threat model, mitigasi OWASP, arsitektur sandbox, dan UU PDP
- [`TESTING.md`](./TESTING.md) — Strategi dan checklist pengujian kualitas
- [`CONTENT-GUIDE.md`](./CONTENT-GUIDE.md) — Panduan format stage, materi, dan dialog NPC
