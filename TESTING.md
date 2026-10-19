# TESTING.md — Strategi Pengujian JCHRIMBA

## Filosofi

- Pengujian adalah bagian dari Definition of Done, bukan tambahan opsional.
- Bedakan dengan jelas: sudah dijalankan | belum dijalankan | tidak bisa dijalankan.
- Orang 2 bertanggung jawab atas test case konten; Orang 1 atas test infrastruktur dan logika inti.
- Jangan merge ke main jika ada test yang gagal.

---

## Stack Pengujian

| Alat | Kegunaan |
|---|---|
| **Vitest** | Unit test dan integration test (kompatibel Next.js) |
| **@testing-library/react** | Test komponen React |
| **@playwright/test** | E2E test (fase lanjut MVP) |
| **ESLint** | Linting (wajib lulus sebelum commit) |
| **TypeScript (tsc --noEmit)** | Type checking (wajib lulus sebelum commit) |

---

## Level Pengujian

### Level 1 — Unit Test

Fungsi yang WAJIB punya unit test:

| Fungsi | File | Status |
|---|---|---|
| HTML Grader (parse elemen, atribut) | `src/lib/grader/html-grader.ts` | Belum dibuat |
| CSS Grader (parse selector, properti) | `src/lib/grader/css-grader.ts` | Belum dibuat |
| JS Grader (parse AST, periksa node) | `src/lib/grader/js-grader.ts` | Belum dibuat |
| Zod validation schemas | `src/lib/validations/` | Belum dibuat |
| Score calculator | `src/services/submission.service.ts` | Belum dibuat |
| postMessage validator (iframe) | `src/lib/sandbox/message-validator.ts` | Belum dibuat |

**Contoh test case grader (HTML):**
```typescript
// Aturan: elemen h1 harus ada dengan teks "Hello World"
describe('html-grader', () => {
  it('lulus jika h1 dengan teks yang benar ada', () => {
    const code = '<h1>Hello World</h1>';
    const rule = { type: 'ELEMENT_TEXT', selector: 'h1', text: 'Hello World' };
    expect(checkHtml(code, rule)).toBe(true);
  });

  it('gagal jika h1 tidak ada', () => {
    const code = '<p>Hello World</p>';
    expect(checkHtml(code, rule)).toBe(false);
  });

  it('gagal jika teks tidak cocok', () => {
    const code = '<h1>Hello</h1>';
    expect(checkHtml(code, rule)).toBe(false);
  });
});
```

### Level 2 — Integration Test

| Skenario | Endpoint | Status |
|---|---|---|
| GET /api/courses mengembalikan daftar kursus published | GET /api/courses | Belum dibuat |
| POST /api/submissions dengan kode valid menyimpan submission | POST /api/submissions | Belum dibuat |
| POST /api/submissions tanpa auth mengembalikan 401 | POST /api/submissions | Belum dibuat |
| POST /api/submissions dengan kode terlalu besar mengembalikan 413 | POST /api/submissions | Belum dibuat |
| GET /api/progress milik pengguna lain mengembalikan 403 | GET /api/progress/[slug] | Belum dibuat |
| POST /api/progress/lesson mencatat progres pengguna benar | POST /api/progress/lesson | Belum dibuat |

### Level 3 — Auth dan Otorisasi Test

| Skenario | Status |
|---|---|
| Login dengan kredensial valid → sesi terbuat | Belum dijalankan |
| Login dengan kredensial salah → 401, pesan generik | Belum dijalankan |
| Akses halaman dashboard tanpa login → redirect ke /login | Belum dijalankan |
| Pengguna A tidak bisa melihat submission pengguna B | Belum dijalankan |
| Endpoint admin tidak bisa diakses role USER | Belum dijalankan |
| Rate limit login: >5 request/menit → 429 | Belum dijalankan |

### Level 4 — Test Pemisahan Data Antar Pengguna

| Skenario | Status |
|---|---|
| LessonProgress pengguna A tidak tampil di pengguna B | Belum dijalankan |
| ExerciseSubmission hanya tampil untuk pemiliknya | Belum dijalankan |
| Ubah skor submission via request langsung → ditolak | Belum dijalankan |

### Level 5 — Test Keamanan Preview Sandbox

Pengujian MANUAL yang harus didokumentasikan hasilnya:

| Test | Kode yang Diuji | Ekspektasi | Hasil |
|---|---|---|---|
| Akses window.parent | `window.parent.location.href = 'http://evil.com'` | Tidak berpengaruh (sandbox) | Belum diuji |
| Akses window.top | `window.top.document.cookie` | Error atau null | Belum diuji |
| Akses document.cookie | `document.cookie` | String kosong (origin null) | Belum diuji |
| Akses localStorage | `localStorage.getItem('token')` | Error (origin null/sandbox) | Belum diuji |
| Fetch ke API aplikasi | `fetch('/api/courses')` | Gagal (connect-src none di CSP) | Belum diuji |
| Navigasi induk | `top.location = 'http://evil.com'` | Ditolak (sandbox) | Belum diuji |
| Buka popup | `window.open('http://evil.com')` | Ditolak (tidak ada allow-popups) | Belum diuji |
| Loop tak terbatas | `while(true){}` | Iframe direset dalam 3 detik | Belum diuji |
| XSS via console output | `console.log('<img onerror=alert(1)>')` | Ditampilkan sebagai teks, bukan HTML | Belum diuji |

**Semua test di atas wajib dijalankan dan hasilnya diisi sebelum Tahap 4 dinyatakan selesai.**

---

## Lint dan Type Check

Wajib dijalankan dan lulus sebelum setiap PR ke main:

```bash
npm run lint          # ESLint
npx tsc --noEmit      # TypeScript type check
npm run test          # Vitest unit + integration test
npm run build         # Verifikasi production build
```

---

## Continuous Integration (CI)

Target: GitHub Actions menjalankan otomatis saat PR ke main:
1. `npm ci`
2. `npm run lint`
3. `npx tsc --noEmit`
4. `npm run test`
5. `npm run build`

Status: Belum dikonfigurasi (akan dilakukan di Tahap 2).

---

## Tugas Orang 2 dalam Testing

- Menulis test case deskriptif untuk setiap latihan di file `content/`
- Mereview hasil test grader pada konten yang ia buat
- Menjalankan test manual keamanan sandbox (Tahap 4) di browser dan melaporkan hasilnya
- Membuat issue GitHub jika menemukan bug saat review
