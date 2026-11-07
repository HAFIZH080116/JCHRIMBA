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

| Komponen | Pilihan | Versi Terpasang (dari `package.json`, Okt 2026) |
|---|---|---|
| Framework | Next.js App Router | `next@16.4.x` (v16 — `middleware.ts` → `proxy.ts`, `next lint` dihapus) |
| Bahasa | TypeScript (strict) | `typescript@5.8.x` |
| Styling | Tailwind CSS | `tailwindcss@4.3.x` (v4 — konfigurasi via CSS, tanpa `tailwind.config.ts`) |
| Database | PostgreSQL (Neon serverless) | 16.x/17.x (provider-managed) |
| ORM | Prisma + driver adapter | `prisma@7.10.x` + `@prisma/adapter-pg@7.10.x` (Prisma 7: konfigurasi via `prisma.config.ts`) |
| Autentikasi | Auth.js v5 | `next-auth@5.0.0-beta.32` (**masih beta — dikunci di `package.json`**) |
| Hash password | bcryptjs | `bcryptjs@3.0.x` (cost factor 12) |
| Validasi | Zod | `zod@4.6.x` (v4 — API `z.string().email()` sudah deprecated, gunakan `z.email()`) |
| Editor kode | CodeMirror 6 | `@codemirror/*@6.x` |
| Preview sandbox | iframe + `srcdoc` + `sandbox="allow-scripts"` | — |
| Deployment | Vercel + Neon (PostgreSQL) | — |
| Testing | Vitest 5 + Testing Library | `vitest@5.0.x` |
| Linting | ESLint 9 (flat config) + `eslint-config-next` | `eslint@9.39.x` — **CLI langsung, `next lint` sudah dihapus di Next 16** |

**Catatan versi:**
- Semua versi di-commit lewat `package-lock.json`. Jangan mengarang versi; baca `package.json`.
- **Perubahan Next 16 yang relevan:** `next lint` dihapus (gunakan `eslint .`); `middleware.ts` menjadi `proxy.ts`; `next build` tidak lagi menjalankan linting otomatis.
- **Perubahan Prisma 7 yang relevan:** datasource & seed dikonfigurasi di `prisma.config.ts`; adapter `@prisma/adapter-pg` dipakai di `src/lib/db.ts`.

---

## Struktur Folder

### Struktur Aktual (per 2026-11-06, hasil Tahap 1-10 + Ekspansi Studio)

```
jchrimba/
├── .github/                  ← Workflow CI (.github/workflows/ci.yml) + PR & Issue templates
├── content/
│   └── courses/              ← Sumber konten JSON (4 kursus, 11 modul, 23 pelajaran, 23 latihan, 64 tes, 46 kuis)
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts               ← Membaca content/courses/ via src/lib/content-loader.ts (upsert idempotent)
│   └── migrations/
├── src/
│   ├── proxy.ts              ← Next.js 16 route protection proxy (+ src/proxy.test.ts)
│   ├── app/
│   │   ├── (auth)/           ← /login (+ Server Action rate-limited), /register
│   │   ├── (main)/           ← /, /courses, /courses/[slug], /learn/[courseSlug]/[lessonSlug],
│   │   │                        /playground, /cheatsheet, /panduan, /verify, /certificates/[id], /admin
│   │   ├── dashboard/        ← /dashboard, /dashboard/profile, /dashboard/submissions
│   │   ├── exercise/[id]/    ← Workbench latihan interaktif (/exercise/[id])
│   │   └── api/              ← /api/auth/*, /api/account, /api/account/export, /api/courses, /api/courses/[slug],
│   │                            /api/lessons/[slug], /api/exercises/[id], /api/dashboard, /api/verify, /api/health,
│   │                            /api/exercise/[id]/submit, /api/progress, /api/search, /api/submissions
│   ├── components/
│   │   ├── admin/            ← AdminContentDraftBuilder.tsx (+ test)
│   │   ├── certificate/      ← CertificateActions.tsx (+ test)
│   │   ├── cheatsheet/       ← CheatsheetBrowser.tsx
│   │   ├── courses/          ← CoursesCatalogExplorer.tsx (+ test)
│   │   ├── dashboard/        ← ProfileSettingsForm.tsx, SavedNotesPanel.tsx, SubmissionsLedger.tsx
│   │   ├── editor/           ← CodeEditor.tsx, SandboxEditor.tsx (+ test), PreviewPane.tsx (+ test), ConsolePanel.tsx (+ test)
│   │   ├── exercise/         ← ExercisePlayer.tsx (+ test)
│   │   ├── layout/           ← Navbar.tsx, NavbarClient.tsx, CommandPalette.tsx, ThemeToggle.tsx (+ test), Footer.tsx
│   │   ├── lesson/           ← LessonAiVideoPlayer.tsx (+ test), ConceptQuiz.tsx (+ test), LessonNotebook.tsx, MarkLessonDone.tsx
│   │   ├── playground/       ← PlaygroundStudio.tsx
│   │   └── ui/               ← Badge, Button (+ test), Card, Icons, ProgressBar
│   ├── lib/                  ← auth.ts, db.ts, server-grader.ts, exercise-runner.ts, content-loader.ts,
│   │                            course-completion.ts, gamification.ts (+ test), lesson-video-script.ts (+ test), rate-limit.ts, safe-redirect.ts,
│   │                            logger.ts, markdown.ts, playground-codec.ts, html-exporter.ts, cheatsheet-data.ts, study-notes.ts
│   └── tests/setup.ts
└── node_modules/  .next/     ← tidak di-commit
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

## Status Implementasi (per 2026-10-21)

| Tahap | Deskripsi | Status | Catatan |
|---|---|---|---|
| 1 | Perencanaan & dokumentasi | **SELESAI** | Dokumen fondasi ada; sudah dikoreksi agar sesuai implementasi aktual |
| 2 | Init app, desain dasar | **SELESAI** | Next 16 + Tailwind 4 + Prisma 7 + Auth.js v5 |
| 3 | Landing, katalog, halaman pelajaran | **SELESAI** | Data contoh dari database (seed) |
| 4 | Editor & preview terisolasi | **SELESAI** | Editor + iframe `sandbox="allow-scripts"` + virtual console panel + heartbeat watchdog + CSP preview `connect-src 'none'` |
| 5 | Database & seed konten | **SELESAI** | Schema Prisma + seed berbasis file di folder `content/courses` sesuai CONTENT-GUIDE.md |
| 6 | Autentikasi & otorisasi | **SELESAI** | Register/login/logout + bcrypt + proteksi route + timing protection + rate limiting 5 req/m |
| 7 | Latihan & penilaian | **SELESAI** | Server-authoritative Tier-1 grader aktif (`/api/exercise/[id]/submit`), tes diuji via JSDOM terisolasi |
| 8 | Progres & dashboard | **SELESAI** | Progres & dashboard lengkap dengan 4 kartu statistik, riwayat submission, dan endpoint `GET /api/submissions` |
| 9 | Security review & testing menyeluruh | **SELESAI** | 47 unit/integration tests passing (10 test files), lint & type-check lulus, audit OWASP A01-A10 selesai |
| 10 | Deployment & dokumentasi operasional | **SELESAI** | GitHub Actions CI workflow, PR & issue templates, panduan DEPLOYMENT.md, siap deploy Vercel + Neon |

Seluruh 10 tahapan rencana kerja MVP JCHRIMBA telah selesai diimplementasikan dan diuji.

---

## Risiko dan Asumsi

### Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Skor latihan dipercaya dari client | **Kritis** | Scores must be computed server-side — see `SECURITY.md` SEC-07 |
| iframe sandbox bypass | Tinggi | Desain sandbox ketat, documented di SECURITY.md |
| Mitigasi sandbox yang didokumentasikan belum diimplementasikan | Tinggi | Lihat `SECURITY.md` SEC-08, SEC-09, SEC-10 |
| Auth.js v5 masih beta | Sedang | Pin versi, uji sebelum prod, ada migration path |
| Laptop Orang 2 terbatas | Sedang | Semua dev env di sisi Orang 1; Orang 2 via GitHub UI |
| Konten belum tersedia saat dev | Rendah | Gunakan seed data minimal untuk dev |
| Vercel cold start lambat | Rendah | Caching, static generation di mana memungkinkan |

### Asumsi

1. Database di Neon (PostgreSQL serverless, free tier untuk dev).
2. Video pelajaran disintesis otomatis oleh Studio AI JCHRIMBA (`LessonAiVideoPlayer` berbasis HTML5 Canvas HD + narasi suara `id-ID` + ekspor `.webm`), dilengkapi dukungan dual-tab embed YouTube resmi dari `youtube-nocookie.com`.
3. Tidak ada pembayaran/monetisasi di MVP.
4. Bahasa antarmuka Indonesia.
5. Satu deployment environment (production) cukup untuk MVP; staging menyusul.
6. Auth.js v5 dengan adapter Prisma dipilih atas pertimbangan ekosistem dan pemeliharaan aktif.
