# PROJECT_PLAN.md — Rencana Proyek JCHRIMBA

## Visi

JCHRIMBA adalah platform belajar pemrograman interaktif untuk pemula berbahasa Indonesia.
Pengguna belajar HTML, CSS, dan JavaScript melalui pelajaran terstruktur, editor kode langsung di browser,
live preview, dan latihan dengan penilaian otomatis.

Nama: **JCHRIMBA** (dapat dibaca "Jay-Crimba")
Tagline: *"Belajar kode, langsung terasa."*

---

## Ruang Lingkup MVP

### Halaman & Fitur

| Fitur | Prioritas |
|---|---|
| Landing page (identitas, jalur belajar, CTA) | MVP |
| Katalog kursus (daftar kursus + modul + level) | MVP |
| Halaman pelajaran (video, penjelasan, contoh, editor, live preview) | MVP |
| Latihan dengan penilaian (instruksi, editor, Run, Periksa Jawaban) | MVP |
| Autentikasi (daftar, masuk, keluar, sesi) | MVP |
| Dashboard & profil (lanjutkan belajar, progres) | MVP |
| Seed konten terstruktur (HTML, CSS, JS dasar) | MVP |

### Di Luar Scope MVP (Fase Lanjut)

- Admin panel CMS — konten dikelola via Git/seed di MVP
- Eksekusi kode server-side untuk bahasa selain JS/HTML/CSS
- Gamifikasi (XP, streak, lencana), sertifikat
- Forum/komentar per pelajaran
- Mode gelap/terang penuh, i18n multi-bahasa
- PWA/offline support

---

## Stack Teknologi

| Komponen | Pilihan | Versi Stabil (per Oct 2026) |
|---|---|---|
| Framework | Next.js App Router | 15.x |
| Bahasa | TypeScript (strict) | 5.x |
| Styling | Tailwind CSS | 4.x |
| Database | PostgreSQL | 16.x |
| ORM | Prisma | 6.x |
| Autentikasi | Auth.js v5 (next-auth@beta) | 5.x |
| Validasi | Zod | 3.x |
| Editor kode | CodeMirror 6 | 6.x |
| Preview sandbox | iframe + srcdoc + sandbox attr | — |
| Deployment | Vercel + Neon (PostgreSQL) | — |
| Testing | Vitest + Testing Library | — |
| Linting | ESLint + Prettier | — |

**Catatan versi:** Verifikasi kompatibilitas sebelum instalasi. Gunakan lockfile.

---

## Struktur Folder yang Direncanakan

```
jchrimba/
├── .env.example
├── .gitignore
├── AGENTS.md
├── PROJECT_PLAN.md
├── DATABASE-DESIGN.md
├── API-CONTRACT.md
├── SECURITY.md
├── TESTING.md
├── CONTENT-GUIDE.md
├── README.md
├── next.config.ts
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── content/
│   ├── courses/
│   │   ├── html-dasar/
│   │   │   ├── course.json
│   │   │   └── modules/
│   │   │       └── 01-struktur-dokumen/
│   │   │           ├── module.json
│   │   │           └── lessons/
│   │   │               ├── 01-apa-itu-html.json
│   │   │               └── exercises/
│   │   │                   └── 01-buat-heading.json
│   │   ├── css-dasar/
│   │   └── javascript-dasar/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── (main)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx          ← landing
│   │   │   ├── courses/
│   │   │   │   ├── page.tsx      ← katalog
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx  ← detail kursus
│   │   │   ├── learn/
│   │   │   │   └── [courseSlug]/
│   │   │   │       └── [lessonSlug]/
│   │   │   │           └── page.tsx ← halaman pelajaran
│   │   │   ├── exercise/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx  ← halaman latihan
│   │   │   └── dashboard/
│   │   │       └── page.tsx
│   │   └── api/
│   │       ├── auth/[...nextauth]/
│   │       ├── courses/
│   │       ├── lessons/
│   │       ├── progress/
│   │       └── submissions/
│   ├── components/
│   │   ├── ui/                   ← komponen dasar reusable
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   └── ProgressBar.tsx
│   │   ├── layout/
│   │   │   ├── Navbar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Footer.tsx
│   │   ├── editor/
│   │   │   ├── CodeEditor.tsx
│   │   │   ├── PreviewFrame.tsx
│   │   │   └── ConsolePanel.tsx
│   │   ├── lesson/
│   │   │   ├── LessonNav.tsx
│   │   │   └── VideoEmbed.tsx
│   │   └── exercise/
│   │       ├── ExercisePanel.tsx
│   │       └── TestResultList.tsx
│   ├── lib/
│   │   ├── db.ts                 ← Prisma client singleton
│   │   ├── auth.ts               ← Auth.js config
│   │   ├── grader/
│   │   │   ├── html-grader.ts
│   │   │   ├── css-grader.ts
│   │   │   └── js-grader.ts
│   │   └── validations/
│   │       ├── submission.ts
│   │       └── auth.ts
│   ├── services/
│   │   ├── course.service.ts
│   │   ├── lesson.service.ts
│   │   ├── progress.service.ts
│   │   └── submission.service.ts
│   └── types/
│       ├── api.ts
│       └── content.ts
└── tests/
    ├── unit/
    ├── integration/
    └── security/
```

---

## Tahapan dan Estimasi

| Tahap | Deskripsi | Estimasi |
|---|---|---|
| 1 | Perencanaan & dokumentasi | 1–2 hari |
| 2 | Init app, desain sistem, komponen dasar | 2–3 hari |
| 3 | Landing, katalog, halaman pelajaran | 3–5 hari |
| 4 | Editor & preview sandbox | 3–4 hari |
| 5 | Database, Prisma, seed konten | 2–3 hari |
| 6 | Auth, registrasi, sesi, halaman privat | 2–3 hari |
| 7 | Latihan & penilaian server-side | 3–5 hari |
| 8 | Dashboard, progres, profil | 2–3 hari |
| 9 | Security review & testing | 2–4 hari |
| 10 | Deployment & dokumentasi ops | 1–2 hari |

*Estimasi kasar; bukan komitmen deadline.*

---

## Risiko dan Asumsi

### Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| iframe sandbox bypass | Tinggi | Desain sandbox ketat, documented di SECURITY.md |
| Auth.js v5 masih beta | Sedang | Pin versi, uji sebelum prod, ada migration path |
| Laptop Orang 2 terbatas | Sedang | Semua dev env di sisi Orang 1; Orang 2 via GitHub UI |
| Konten belum tersedia saat dev | Rendah | Gunakan seed data minimal untuk dev |
| Vercel cold start lambat | Rendah | Caching, static generation di mana memungkinkan |

### Asumsi

1. Database di Neon (PostgreSQL serverless, free tier untuk dev).
2. Video pelajaran menggunakan embed YouTube resmi dari youtube-nocookie.com.
3. Tidak ada pembayaran/monetisasi di MVP.
4. Bahasa antarmuka Indonesia.
5. Satu deployment environment (production) cukup untuk MVP; staging menyusul.
6. Auth.js v5 dengan adapter Prisma dipilih atas pertimbangan ekosistem dan pemeliharaan aktif.
