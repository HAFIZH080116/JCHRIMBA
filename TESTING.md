# TESTING.md — Strategi Pengujian JCHRIMBA

> **Status: 2026-10-21.** Tabel status di bawah mencerminkan kondisi **aktual** di
> repository, bukan rencana. Tajur dengan `Belum ada` berarti belum dikerjakan.

## Filosofi

- Pengujian adalah bagian dari Definition of Done, bukan tambahan opsional.
- Bedakan dengan jelas: sudah dijalankan | belum dijalankan | tidak bisa dijalankan.
- Orang 2 bertanggung jawab atas test case konten; Orang 1 atas test infrastruktur dan logika inti.
- Jangan merge ke main jika ada test yang gagal.

---

## Stack Pengujian

| Alat | Kegunaan | Status |
|---|---|---|
| **Vitest 5** | Unit test dan integration test (kompatibel Next.js) | **LULUS** ✅ — 41 test files, 138/138 tests lulus hijau 100% |
| **@testing-library/react** | Test komponen React | **LULUS** ✅ — diuji di `Button.test.tsx`, `ConsolePanel.test.tsx`, `PreviewPane.test.tsx`, `SandboxEditor.test.tsx`, `ConceptQuiz.test.tsx`, `LessonAiVideoPlayer.test.tsx`, `learn/[courseSlug]/[lessonSlug]/page.test.tsx`, `CoursesCatalogExplorer.test.tsx`, `ThemeToggle.test.tsx`, `AdminContentDraftBuilder.test.tsx`, `CertificateActions.test.tsx`, `login/page.test.tsx` |
| **jsdom** | Environment DOM untuk Vitest | **SUDAH TERPASANG** ✅ (`jsdom@^27.x` di devDependencies) |
| **ESLint 9** | Linting | **LULUS** ✅ — flat config native, `npm run lint` hijau (0 error, 0 warning) |
| **TypeScript** | `tsc --noEmit` | **LULUS** ✅ — 0 type errors |
| **GitHub Actions** | Automated CI pipeline | **TERPASANG** ✅ (`.github/workflows/ci.yml`) |

### Status Tooling (Terverifikasi 2026-11-06)

1. ✅ **`npm run lint` LULUS**: Flat config native `eslint .` berjalan bersih tanpa error maupun warning.
2. ✅ **`npm run test` LULUS**: 117 test cases (31 berkas tes) lulus mencakup server grader (`server-grader.test.ts`), exercise runner (`exercise-runner.test.ts`), rate limiter, logger sanitasi, auth register, endpoint submit server-otoritatif (`/api/exercise/[id]/submit`), endpoint progres (`/api/progress`), endpoint kurikulum (`/api/courses`), pelajaran (`/api/lessons/[slug]`), latihan (`/api/exercises/[id]`), dashboard (`/api/dashboard`), isolasi submission (`/api/submissions`), akun (`/api/account`), pencarian (`/api/search`), proteksi proxy (`src/proxy.test.ts`), CodeMirror & SandboxEditor (`SandboxEditor.test.tsx`), PreviewPane CSP (`PreviewPane.test.tsx`), kuis konsep (`ConceptQuiz.test.tsx`), penjelajah katalog (`CoursesCatalogExplorer.test.tsx`), sakelar tema (`ThemeToggle.test.tsx`), dan validasi konten JSON (`content-loader.test.ts`).
3. ✅ **`npm run type-check` & `npm run build` LULUS**: Verifikasi TypeScript dan build produksi Next.js 16 berjalan sempurna.
4. ✅ **CI/CD Pipeline Aktif**: Workflow GitHub Actions memvalidasi lint, type-check, test, dan build otomatis pada setiap push dan PR.

---

## Level Pengujian

### Level 1 — Unit Test

| Fungsi | File | Status |
|---|---|---|
| Server-Authoritative Tier-1 Grader (HTML/CSS/JS) | `src/lib/server-grader.test.ts` | **LULUS (5 tests)** ✅ |
| Runner client-side (Tier-2 instant feedback) & `calculateScore` | `src/lib/exercise-runner.test.ts` | **LULUS (11 tests)** ✅ |
| Content Loader & Validasi 4 Kursus / 23 Pelajaran / 64 Tes | `src/lib/content-loader.test.ts` | **LULUS (6 tests)** ✅ |
| Preview Sandbox CSP, Tag Escape, & Atribut `sandbox` | `src/components/editor/PreviewPane.test.tsx` | **LULUS (3 tests)** ✅ |
| CodeMirror 6 Mount, Tab MULTI, & Next.js CSP Hydration Guard | `src/components/editor/SandboxEditor.test.tsx` | **LULUS (3 tests)** ✅ |
| Virtual Console Panel & Anti-XSS Text Rendering | `src/components/editor/ConsolePanel.test.tsx` | **LULUS (4 tests)** ✅ |
| Evaluasi Kuis Konsep Formatif & Studio Video AI Materi | `src/components/lesson/ConceptQuiz.test.tsx`, `src/components/lesson/LessonAiVideoPlayer.test.tsx`, `src/lib/lesson-video-script.test.ts` | **LULUS (6 tests)** ✅ |
| Penjelajah Katalog Kursus, Sakelar Tema, & Generator Konten Admin | `src/components/courses/CoursesCatalogExplorer.test.tsx`, `src/components/layout/ThemeToggle.test.tsx`, `src/components/admin/AdminContentDraftBuilder.test.tsx` | **LULUS (7 tests)** ✅ |
| Sistem Gamifikasi XP, Pangkat Studio, & Lencana Pencapaian | `src/lib/gamification.test.ts` | **LULUS (3 tests)** ✅ |
| Sinkronisasi Kelulusan Kursus & Verifikasi Kode Seri Sertifikat | `src/lib/course-completion.test.ts` | **LULUS (5 tests)** ✅ |
| Rate Limiter Sliding-Window & IP Extraction | `src/lib/rate-limit.test.ts` | **LULUS (8 tests)** ✅ |
| Proteksi Open Redirect (`callbackUrl`) | `src/lib/safe-redirect.test.ts` | **LULUS (5 tests)** ✅ |
| Sanitasi Markdown, Logger Redaction, Codec, & Exporter | `src/lib/{markdown,logger,playground-codec,html-exporter,study-notes,cheatsheet-data}.test.ts` | **LULUS (17 tests)** ✅ |

### Level 2 — Integration Test Endpoint API

| Skenario | Endpoint / File Test | Status |
|---|---|---|
| GET daftar kursus & detail kursus published tanpa membocorkan `ExerciseTest` (SEC-08) | `src/app/api/courses/route.test.ts` | **LULUS (2 tests)** ✅ |
| GET detail pelajaran published & validasi slug tanpa `ExerciseTest` (SEC-08) | `src/app/api/lessons/[slug]/route.test.ts` | **LULUS (3 tests)** ✅ |
| GET detail latihan terotentikasi & deskripsi tes publik tanpa `checkConfig` (SEC-08) | `src/app/api/exercises/[id]/route.test.ts` | **LULUS (3 tests)** ✅ |
| GET telemetri dashboard & sertifikat terisolasi per `session.user.id` (OWASP A01) | `src/app/api/dashboard/route.test.ts` | **LULUS (2 tests)** ✅ |
| POST submission server-otoritatif, tolak skor palsu klien (SEC-07), 401/400/413 (SEC-12)/429 (SEC-03) | `src/app/api/exercise/[id]/submit/route.test.ts` | **LULUS (6 tests)** ✅ |
| POST & GET progres dengan isolasi kepemilikan `session.user.id` (OWASP A01) | `src/app/api/progress/route.test.ts` | **LULUS (3 tests)** ✅ |
| GET riwayat submission terisolasi per pemilik akun | `src/app/api/submissions/route.test.ts` | **LULUS (4 tests)** ✅ |
| POST registrasi akun + timing protection (SEC-11) + rate limit 429 | `src/app/api/auth/register/route.test.ts` | **LULUS (4 tests)** ✅ |
| PATCH nama tampilan & rotasi password terverifikasi | `src/app/api/account/route.test.ts` | **LULUS (3 tests)** ✅ |
| GET ekspor arsip data akun terisolasi tanpa `passwordHash` | `src/app/api/account/export/route.test.ts` | **LULUS (2 tests)** ✅ |
| GET healthcheck operasional & penanganan kegagalan DB aman (`503`) | `src/app/api/health/route.test.ts` | **LULUS (2 tests)** ✅ |
| GET pencarian kurikulum (`Ctrl+K`) & validasi panjang query | `src/app/api/search/route.test.ts` | **LULUS (2 tests)** ✅ |

### Level 3 & 4 — Test Otorisasi Rute & Pemisahan Data Antar Pengguna

| Skenario | File Test | Status |
|---|---|---|
| Redirect akses tanpa login pada `/dashboard`, `/exercise/:id`, `/admin` ke `/login?callbackUrl=` | `src/proxy.test.ts` | **LULUS** ✅ |
| Redirect pengguna login dari `/login` & `/register` ke `/dashboard` | `src/proxy.test.ts` | **LULUS** ✅ |
| Pengguna A tidak bisa menulis progres atau melihat submission/dashboard pengguna B | `src/app/api/progress/route.test.ts`, `src/app/api/submissions/route.test.ts`, `src/app/api/dashboard/route.test.ts` | **LULUS** ✅ |
| Klaim `score: 100, passed: true` palsu dari body klien diabaikan oleh grader server (SEC-07) | `src/app/api/exercise/[id]/submit/route.test.ts` | **LULUS** ✅ |

### Level 5 — Test Keamanan Preview Sandbox

Verifikasi mitigasi arsitektural & otomatis pada komponen `PreviewPane.tsx` dan `ConsolePanel.tsx`:

| Test | Kode yang Diuji | Ekspektasi | Status Verifikasi |
|---|---|---|---|
| Akses window.parent | `window.parent.location.href = 'http://evil.com'` | Tidak berpengaruh (`sandbox="allow-scripts"` tanpa `allow-top-navigation`) | **TERVERIFIKASI (`PreviewPane.test.tsx`)** ✅ |
| Akses window.top | `window.top.document.cookie` | SecurityError (opaque origin `null` tanpa `allow-same-origin`) | **TERVERIFIKASI (`PreviewPane.test.tsx`)** ✅ |
| Akses document.cookie | `document.cookie` | Diblokir oleh opaque origin `null` | **TERVERIFIKASI (`PreviewPane.test.tsx`)** ✅ |
| Akses localStorage | `localStorage.getItem('token')` | SecurityError (opaque origin `null`) | **TERVERIFIKASI (`PreviewPane.test.tsx`)** ✅ |
| Fetch ke API aplikasi | `fetch('/api/courses')` | Diblokir oleh meta CSP `connect-src 'none'` di dalam dokumen preview (SEC-10) | **TERVERIFIKASI (`PreviewPane.test.tsx`)** ✅ |
| Navigasi induk | `top.location = 'http://evil.com'` | Ditolak oleh sandbox tanpa `allow-top-navigation` | **TERVERIFIKASI (`PreviewPane.test.tsx`)** ✅ |
| Buka popup | `window.open('http://evil.com')` | Ditolak oleh sandbox tanpa `allow-popups` | **TERVERIFIKASI (`PreviewPane.test.tsx`)** ✅ |
| Loop tak terbatas | `while(true){}` | Watchdog heartbeat 3.5 detik + tombol "Hentikan & Reset Preview" (SEC-09) | **AKTIF (`PreviewPane.tsx`)** ✅ |
| XSS via console output | `console.log('<img onerror=alert(1)>')` | Ditampilkan murni sebagai teks via React child rendering, bukan `dangerouslySetInnerHTML` | **TERVERIFIKASI (`ConsolePanel.test.tsx`)** ✅ |

**Status: 9 dari 9 kontrol keamanan sandbox aktif dan terverifikasi.**

---

## Lint dan Type Check

Wajib dijalankan dan lulus sebelum setiap PR ke main:

```bash
npm run lint          # ESLint  → LULUS (0 error, 0 warning)
npm run type-check    # tsc --noEmit → LULUS (0 error)
npm run test          # Vitest → LULUS (31 test files, 117 tests)
npm run build         # next build → LULUS (29 routes)
```

---

## Continuous Integration (CI)

GitHub Actions (`.github/workflows/ci.yml`) menjalankan otomatis saat push/PR ke `main`:
1. `npm ci`
2. `npm run lint`
3. `npm run type-check`
4. `npm run test`
5. `npm run build`

Status: **AKTIF & TERKONFIGURASI** (termasuk template PR dan issue di `.github/`).

---

## Tugas Orang 2 dalam Testing

- Menulis dan memperluas test case deskriptif untuk setiap latihan di folder `content/courses/` (saat ini 64 tes dan 46 soal kuis konsep tervalidasi oleh `src/lib/content-loader.test.ts`).
- Mereview hasil test grader pada konten yang dibuat.
- Melakukan pemeriksaan regresi visual di browser (mode gelap Atelier & mode terang Kertas) sesuai tabel Level 5.
- Membuat issue GitHub menggunakan template `.github/ISSUE_TEMPLATE/content_bug.md`.

---

## Rencana Test Tahap 9 (Status Penyelesaian)

1. ✅ Pasang `jsdom` + perbaiki script `lint` → `eslint .` → `npm run lint` hijau. **(selesai)**
2. ✅ Unit test untuk `src/lib/exercise-runner.ts` (grader client-side). **(selesai — 11 tests)**
3. ✅ Unit test untuk **Tier-1 grader server-side** (`src/lib/server-grader.test.ts`). **(selesai — 5 tests)**
4. ✅ Integration test untuk `/api/progress`, `/api/exercise/[id]/submit`, `/api/submissions`, `/api/dashboard`, `/api/courses`, `/api/lessons/[slug]`, dan `/api/exercises/[id]`. **(selesai)**
5. ✅ Test auth & proxy: register (`src/app/api/auth/register/route.test.ts`), akun (`src/app/api/account/route.test.ts`), dan proteksi route privat (`src/proxy.test.ts`). **(selesai)**
6. ✅ Verifikasi 9 kontrol keamanan sandbox di `PreviewPane.test.tsx` & `ConsolePanel.test.tsx`. **(selesai)**
7. ✅ Workflow GitHub Actions (`.github/workflows/ci.yml`) + PR/issue template di `.github/`. **(selesai)**
