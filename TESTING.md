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
| **Vitest 5** | Unit test dan integration test (kompatibel Next.js) | **LULUS** ✅ — 26 test files, 104/104 tests lulus hijau 100% |
| **@testing-library/react** | Test komponen React | **LULUS** ✅ — diuji di `Button.test.tsx`, `ConsolePanel.test.tsx`, `PreviewPane.test.tsx`, `SandboxEditor.test.tsx`, `ConceptQuiz.test.tsx` |
| **jsdom** | Environment DOM untuk Vitest | **SUDAH TERPASANG** ✅ (`jsdom@^27.x` di devDependencies) |
| **ESLint 9** | Linting | **LULUS** ✅ — flat config native, `npm run lint` hijau (0 error) |
| **TypeScript** | `tsc --noEmit` | **LULUS** ✅ — 0 type errors |
| **GitHub Actions** | Automated CI pipeline | **TERPASANG** ✅ (`.github/workflows/ci.yml`) |

### Status Tooling (Terverifikasi 2026-11-05)

1. ✅ **`npm run lint` LULUS**: Flat config native `eslint .` berjalan bersih tanpa error.
2. ✅ **`npm run test` LULUS**: 104 test cases (26 berkas tes) lulus mencakup server grader (`server-grader.test.ts`), exercise runner (`exercise-runner.test.ts`), rate limiter, logger sanitasi, auth register, endpoint submit server-otoritatif (`/api/exercise/[id]/submit`), endpoint progres (`/api/progress`), endpoint kurikulum (`/api/courses`), isolasi submission (`/api/submissions`), akun (`/api/account`), pencarian (`/api/search`), proteksi proxy (`src/proxy.test.ts`), CodeMirror & SandboxEditor (`SandboxEditor.test.tsx`), PreviewPane CSP (`PreviewPane.test.tsx`), kuis konsep (`ConceptQuiz.test.tsx`), dan validasi konten JSON (`content-loader.test.ts`).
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
| Evaluasi Kuis Konsep Formatif | `src/components/lesson/ConceptQuiz.test.tsx` | **LULUS (2 tests)** ✅ |
| Sinkronisasi Kelulusan Kursus & Verifikasi Kode Seri Sertifikat | `src/lib/course-completion.test.ts` | **LULUS (5 tests)** ✅ |
| Rate Limiter Sliding-Window & IP Extraction | `src/lib/rate-limit.test.ts` | **LULUS (8 tests)** ✅ |
| Proteksi Open Redirect (`callbackUrl`) | `src/lib/safe-redirect.test.ts` | **LULUS (5 tests)** ✅ |
| Sanitasi Markdown, Logger Redaction, Codec, & Exporter | `src/lib/{markdown,logger,playground-codec,html-exporter,study-notes,cheatsheet-data}.test.ts` | **LULUS (17 tests)** ✅ |

### Level 2 — Integration Test Endpoint API

| Skenario | Endpoint / File Test | Status |
|---|---|---|
| GET daftar kursus & detail kursus published tanpa membocorkan `ExerciseTest` (SEC-08) | `src/app/api/courses/route.test.ts` | **LULUS (2 tests)** ✅ |
| POST submission server-otoritatif, tolak skor palsu klien (SEC-07), 401/400/413 (SEC-12)/429 (SEC-03) | `src/app/api/exercise/[id]/submit/route.test.ts` | **LULUS (6 tests)** ✅ |
| POST & GET progres dengan isolasi kepemilikan `session.user.id` (OWASP A01) | `src/app/api/progress/route.test.ts` | **LULUS (3 tests)** ✅ |
| GET riwayat submission terisolasi per pemilik akun | `src/app/api/submissions/route.test.ts` | **LULUS (4 tests)** ✅ |
| POST registrasi akun + timing protection (SEC-11) + rate limit 429 | `src/app/api/auth/register/route.test.ts` | **LULUS (4 tests)** ✅ |
| PATCH nama tampilan & rotasi password terverifikasi | `src/app/api/account/route.test.ts` | **LULUS (3 tests)** ✅ |
| GET pencarian kurikulum (`Ctrl+K`) & validasi panjang query | `src/app/api/search/route.test.ts` | **LULUS (2 tests)** ✅ |

### Level 3 & 4 — Test Otorisasi Rute & Pemisahan Data Antar Pengguna

| Skenario | File Test | Status |
|---|---|---|
| Redirect akses tanpa login pada `/dashboard`, `/exercise/:id`, `/admin` ke `/login?callbackUrl=` | `src/proxy.test.ts` | **LULUS** ✅ |
| Redirect pengguna login dari `/login` & `/register` ke `/dashboard` | `src/proxy.test.ts` | **LULUS** ✅ |
| Pengguna A tidak bisa menulis progres atau melihat submission pengguna B | `src/app/api/progress/route.test.ts`, `src/app/api/submissions/route.test.ts` | **LULUS** ✅ |
| Klaim `score: 100, passed: true` palsu dari body klien diabaikan oleh grader server (SEC-07) | `src/app/api/exercise/[id]/submit/route.test.ts` | **LULUS** ✅ |

### Level 5 — Test Keamanan Preview Sandbox

Pengujian MANUAL yang harus didokumentasikan hasilnya:

| Test | Kode yang Diuji | Ekspektasi | Hasil (2026-10-21) |
|---|---|---|---|
| Akses window.parent | `window.parent.location.href = 'http://evil.com'` | Tidak berpengaruh (sandbox) | **Belum diuji** |
| Akses window.top | `window.top.document.cookie` | Error atau null | **Belum diuji** |
| Akses document.cookie | `document.cookie` | String kosong (origin null) | **Belum diuji** |
| Akses localStorage | `localStorage.getItem('token')` | Error (origin null/sandbox) | **Belum diuji** |
| Fetch ke API aplikasi | `fetch('/api/courses')` | Gagal (connect-src none di CSP) | **Belum diuji** — ⚠️ CSP preview belum ada, kemungkinan BERHASIL (SEC-10) |
| Navigasi induk | `top.location = 'http://evil.com'` | Ditolak (sandbox) | **Belum diuji** |
| Buka popup | `window.open('http://evil.com')` | Ditolak (tidak ada allow-popups) | **Belum diuji** |
| Loop tak terbatas | `while(true){}` | Iframe direset dalam 3 detik | **Belum diuji** — ⚠️ heartbeat belum ada, iframe akan macet (SEC-09) |
| XSS via console output | `console.log('<img onerror=alert(1)>')` | Ditampilkan sebagai teks, bukan HTML | **Belum diuji** — panel console belum ada |

**Status: 0 dari 9 test keamanan sandbox telah dijalankan.** Ini adalah prasyarat
penutupan Tahap 4 dan akan dikerjakan ulang setelah SEC-09/SEC-10 ditutup.

---

## Lint dan Type Check

Wajib dijalankan dan lulus sebelum setiap PR ke main:

```bash
npm run lint          # ESLint  → LULUS (0 error)
npm run type-check    # tsc --noEmit → LULUS (0 error)
npm run test          # Vitest → LULUS (26 test files, 104 tests)
npm run build         # next build → LULUS (26 routes)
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

- Menulis test case deskriptif untuk setiap latihan di file `content/`
  *(menunggu folder `content/` ada — lihat keputusan D-02)*
- Mereview hasil test grader pada konten yang ia buat
- Menjalankan test manual keamanan sandbox (Tahap 4) di browser dan melaporkan hasilnya
  *(sudah tersedia di tabel Level 5 — 9 test, semua "Belum diuji")*
- Membuat issue GitHub dengan template "Laporan Bug Konten" *(template belum ada)*

---

## Rencana Test Tahap 9 (urutan pengerjaan)

1. ✅ Pasang `jsdom` + perbaiki script `lint` → `eslint .` → `npm run lint` hijau. **(selesai)**
2. Tulis unit test untuk `src/lib/exercise-runner.ts` (grader client-side yang ada).
3. Tulis unit test untuk **Tier-1 grader server-side** (dibangun bersama D-01).
4. Tulis integration test untuk `/api/progress` dan `/api/exercise/[id]/submit`
   (termasuk kasus 401/413/pemisahan data antar pengguna).
5. Tulis test auth: register, login salah, akses route privat.
6. Jalankan 9 test keamanan sandbox secara manual di browser → isi tabel Level 5.
7. Tambahkan workflow GitHub Actions + PR/issue template.
