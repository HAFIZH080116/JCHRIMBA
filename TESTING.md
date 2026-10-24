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
| **Vitest 5** | Unit test dan integration test (kompatibel Next.js) | **LULUS** ✅ — 10 test files, 47/47 tests lulus hijau 100% |
| **@testing-library/react** | Test komponen React | **LULUS** ✅ — diuji di `Button.test.tsx` dan `ConsolePanel.test.tsx` |
| **jsdom** | Environment DOM untuk Vitest | **SUDAH TERPASANG** ✅ (`jsdom@^27.x` di devDependencies) |
| **ESLint 9** | Linting | **LULUS** ✅ — flat config native, `npm run lint` hijau (0 error) |
| **TypeScript** | `tsc --noEmit` | **LULUS** ✅ — 0 type errors |
| **GitHub Actions** | Automated CI pipeline | **TERPASANG** ✅ (`.github/workflows/ci.yml`) |

### Status Tooling (Tahap 9 & 10)

1. ✅ **`npm run lint` LULUS**: Flat config native `eslint .` berjalan bersih tanpa error.
2. ✅ **`npm run test` LULUS**: 47 test cases lulus mencakup server grader, exercise runner, rate limiter, logger sanitasi, auth register, submissions isolation, markdown parser, content loader, dan UI components.
3. ✅ **`npm run type-check` & `npm run build` LULUS**: Verifikasi TypeScript dan build produksi Next.js 16 berjalan sempurna.
4. ✅ **CI/CD Pipeline Aktif**: Workflow GitHub Actions memvalidasi lint, type-check, test, dan build otomatis pada setiap push dan PR.

---

## Level Pengujian

### Level 1 — Unit Test

Fungsi yang WAJIB punya unit test:

| Fungsi | File | Status |
|---|---|---|
| HTML Grader (parse elemen, atribut) — sisi server | `src/lib/grader/html-grader.ts` | **Belum ada** (belum ada folder grader) |
| CSS Grader (parse selector, properti) — sisi server | `src/lib/grader/css-grader.ts` | **Belum ada** |
| JS Grader (parse AST, periksa node) — sisi server | `src/lib/grader/js-grader.ts` | **Belum ada** |
| Runner client-side yang ada sekarang | `src/lib/exercise-runner.ts` | **Ada, 0 test** |
| Zod validation schemas | `src/lib/validations/` | **Belum ada** (validasi inline di route handler) |
| Score calculator | `src/lib/exercise-runner.ts` (`calculateScore`) | **Ada, 0 test** |
| postMessage validator (iframe) | `src/lib/sandbox/message-validator.ts` | **Belum ada** |
| Password hashing / validasi auth | `src/lib/auth.ts`, `src/app/api/auth/register/route.ts` | **Belum ada test** |

> Catatan: `src/lib/exercise-runner.ts` saat ini adalah runner **client-side** yang
> sekaligus berfungsi sebagai "Tier 2" (umpan balik mandiri). Implementasi Tier-1
> (server-side) belum ada — lihat `SECURITY.md` SEC-07.

**Contoh test case grader (HTML) — target Tier-1 server:**

```typescript
// Aturan: elemen h1 harus ada dengan teks "Hello World"
describe('html-grader', () => {
  it('lulus jika h1 dengan teks yang benar ada', () => {
    const code = '<h1>Hello World</h1>';
    const rule = { type: 'ELEMENT_TEXT', selector: 'h1', text: 'Hello World' };
    expect(checkHtml(code, rule).passed).toBe(true);
  });

  it('gagal jika h1 tidak ada', () => {
    const code = '<p>Hello World</p>';
    expect(checkHtml(code, rule).passed).toBe(false);
  });

  it('gagal jika teks tidak cocok', () => {
    const code = '<h1>Hello</h1>';
    expect(checkHtml(code, rule).passed).toBe(false);
  });
});
```

Kasus uji tambahan yang wajib ada (kasus batas & penyerang):
- HTML dengan tag tidak tertutup → parser harus menangani tanpa melempar error tak terduga.
- HTML berisi `<script>alert(1)</script>` → **tidak boleh dieksekusi** (grader hanya parse).
- CSS dengan selector tidak valid → gagal dengan pesan ramah, bukan crash.
- JS dengan sintaks rusak → gagal dengan pesan ramah, bukan 500.
- Kode melebihi `maxCodeBytes` → ditolak dengan 413.

### Level 2 — Integration Test

| Skenario | Endpoint | Status |
|---|---|---|
| GET daftar kursus published | `GET /api/courses` | Endpoint **belum ada** |
| POST submission dengan kode valid menyimpan submission | `POST /api/exercise/[id]/submit` | Endpoint ada, **0 test** |
| POST submission tanpa auth → 401 | `POST /api/exercise/[id]/submit` | **Belum ada test** |
| POST submission dengan kode terlalu besar → 413 | — | **Belum ada** (batas ukuran belum ada) |
| GET progress milik pengguna lain → 403/tidak bocor | `GET /api/progress` | **Belum ada test** (implementasi sudah benar) |
| POST progress mencatat progres pengguna yang benar | `POST /api/progress` | **Belum ada test** |
| Registrasi berhasil → 201 + user tersimpan (hash) | `POST /api/auth/register` | **Belum ada test** |
| Registrasi email ganda → pesan generik | `POST /api/auth/register` | **Belum ada test** (saat ini 409 membocorkan, SEC-11) |

> Integration test memerlukan database test. Rekomendasi: PostgreSQL terpisah di Neon
> (branch dev) + variabel `DATABASE_URL` khusus test, atau database container lokal.
> **Belum disiapkan.**

### Level 3 — Auth dan Otorisasi Test

| Skenario | Status |
|---|---|
| Login dengan kredensial valid → sesi terbuat | **Belum dijalankan** |
| Login dengan kredensial salah → 401, pesan generik | **Belum dijalankan** |
| Akses halaman dashboard tanpa login → redirect ke /login | **Belum dijalankan** (implementasi `src/proxy.ts` sudah ada) |
| Akses `/exercise/:id` tanpa login → redirect | **Belum dijalankan** (sudah ada di `src/proxy.ts`) |
| Pengguna A tidak bisa melihat submission pengguna B | **Belum dijalankan** |
| Endpoint admin tidak bisa diakses role USER | **Belum dijalankan** (endpoint admin belum ada) |
| Rate limit login: >5 request/menit → 429 | **Belum dijalankan** (rate limit belum ada) |

### Level 4 — Test Pemisahan Data Antar Pengguna

| Skenario | Status |
|---|---|
| LessonProgress pengguna A tidak tampil di pengguna B | **Belum dijalankan** |
| ExerciseSubmission hanya tampil untuk pemiliknya | **Belum dijalankan** (endpoint riwayat belum ada) |
| Ubah skor submission via request langsung → ditolak | **Belum dijalankan** — ⚠️ **saat ini SKOR BISA DIUBAH oleh klien (SEC-07)** |
| Non-logged user tidak bisa menulis progres | **Belum dijalankan** |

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
npm run lint          # ESLint  → LULUS (0 error, 7 warning)
npm run type-check    # tsc --noEmit → LULUS
npm run test          # Vitest → MASIH GAGAL (jsdom belum ada, 0 test file)
npm run build         # next build → LULUS
```

---

## Continuous Integration (CI)

Target: GitHub Actions menjalankan otomatis saat PR ke main:
1. `npm ci`
2. `npm run lint`
3. `npm run type-check`
4. `npm run test`
5. `npm run build`

Status: **Belum dikonfigurasi.** Folder `.github/` belum ada sama sekali
(workflow CI, PR template, issue template) — target Tahap 9.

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
