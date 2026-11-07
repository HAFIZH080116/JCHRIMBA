# SECURITY.md — Keamanan JCHRIMBA

> Dokumen ini adalah LIVING DOCUMENT. Setiap risiko yang ditemukan harus ditambahkan di sini.
> Jangan mengklaim aplikasi bebas kerentanan. Catat risiko yang belum diselesaikan.
>
> **Status review: 2026-10-30 (Tahap 9 & Hardening v2).** Status implementasi tiap item
> sudah diverifikasi langsung terhadap kode dan unit test di repository.

---

## 0. Ringkasan Eksekutif (hasil verifikasi 2026-10-30)

| Temuan | Severity | Status |
|---|---|---|
| Skor latihan ditentukan server secara otoritatif (`/api/exercise/[id]/submit`) | **Kritis** | **SELESAI — SEC-07 (`src/lib/server-grader.ts`)** |
| `ExerciseTest` (`checkConfig`) tidak dikirim ke browser | **Tinggi** | **SELESAI — SEC-08 (`src/app/exercise/[id]/page.tsx`)** |
| CSP preview (`connect-src 'none'`, `form-action 'none'`), heartbeat 500ms + unmount saat freeze, sanitasi `</style>` & `</script>`, panel konsol virtual | Tinggi | **SELESAI — SEC-09, SEC-10 (`src/components/editor/PreviewPane.tsx`)** |
| Rate limiting pada register (`5/mnt`), login Server Action (`10/mnt`), dan submit latihan (`30/mnt`) | Tinggi | **SELESAI — SEC-03 (`src/lib/rate-limit.ts`, `src/app/(auth)/login/actions.ts`)** |
| Proteksi Open Redirect pada `callbackUrl` login (`//evil.com`, `/\evil.com`) | Tinggi | **SELESAI — (`src/lib/safe-redirect.ts`)** |
| Pencegahan bocornya kredensial login di query URL GET | Tinggi | **SELESAI — Server Action POST + URL scrubber (`src/app/(auth)/login/page.tsx`)** |
| Batas ukuran kode ditegakkan di server (`maxCodeBytes` & Zod) | Sedang | **SELESAI — SEC-12** |
| Mitigasi timing enumeration pada registrasi (constant-time dummy bcrypt) | Sedang | **SELESAI — SEC-11 (`src/app/api/auth/register/route.ts`)** |
| Preview dari origin `null` (`srcdoc`), bukan subdomain terpisah | Sedang | Risiko tersisa yang diterima MVP — SEC-01 (dimitigasi dengan `sandbox="allow-scripts"` tanpa `allow-same-origin` + validasi `event.origin === "null"`) |
| Auth.js v5 (`5.0.0-beta.32`) masih berlabel beta | Sedang | Risiko tersisa — SEC-05 (`npm audit --omit=dev`: 0 kerentanan) |

**Kesimpulan:** seluruh prasyarat keamanan MVP dan pasca-MVP (SEC-03, SEC-06 s/d SEC-13, SEC-15 beserta proteksi Open Redirect, Login Rate Limit, penguatan Loop Guard pada `<script>` HTML, dan ekspor akun terisolasi) telah aktif dan teruji otomatis (35 berkas tes, 126 unit/integration tests lulus).

---

## 1. Threat Model Singkat

**Aset yang dilindungi:**
- Kredensial dan data pribadi pengguna
- Integritas skor latihan (tidak bisa dimanipulasi klien)
- Cookie dan storage aplikasi dari akses kode pengguna
- Kerahasiaan ExerciseTest (aturan tes tidak boleh bocor ke klien)

**Aktor ancaman:**
- Pengguna biasa yang mencoba memanipulasi skor
- Pengguna yang mencoba mengakses data pengguna lain
- Penyerang eksternal yang mencoba injeksi atau eksploitasi API
- Kode berbahaya yang dimasukkan ke editor (XSS via preview)

**Batas kepercayaan:**
- TIDAK DIPERCAYA: input dari browser (kode editor, form, query params)
- TIDAK DIPERCAYA: konten iframe preview
- DIPERCAYA: kode server Next.js, database Prisma, Auth.js session
- SEBAGIAN DIPERCAYA: konten dari file seed (dikelola tim, bukan pengguna)

---

## 2. Arsitektur Preview Sandbox

### Desain

```
[Browser Pengguna]
      |
      | (postMessage, validasi ketat)
      |
[Halaman Utama Next.js]
      |
      | (srcdoc, TIDAK allow-same-origin)
      |
[iframe sandbox]
   Atribut: sandbox="allow-scripts"
   Origin: null (srcdoc) atau sandbox-subdomain (fase lanjut)
   CSP dokumen preview: script-src 'unsafe-inline'; connect-src 'none'
```

### Status Implementasi per Item (terverifikasi kode & tes 2026-11-07)

| Item desain | File | Status |
|---|---|---|
| `sandbox="allow-scripts"` | `src/components/editor/PreviewPane.tsx` | **TERPASANG & TERUJI** ✅ |
| Tidak ada `allow-same-origin` | `src/components/editor/PreviewPane.tsx` | **TERPASANG & TERUJI** ✅ (hanya `allow-scripts`) |
| Preview via `srcdoc` | `src/components/editor/PreviewPane.tsx` | **TERPASANG & TERUJI** ✅ |
| Sanitasi `</style>` & `</script>` pada CSS/JS pengguna | `src/components/editor/PreviewPane.tsx` | **TERPASANG & TERUJI** ✅ |
| Penangkapan `console.log`/`console.warn`/`console.error`/`window.onerror` | `src/components/editor/PreviewPane.tsx` | **TERPASANG di dalam iframe** ✅ |
| Panel console di halaman utama (`ConsolePanel.tsx`) | `src/components/editor/ConsolePanel.tsx` | **TERPASANG & TERUJI (`ConsolePanel.test.tsx`)** ✅ |
| Validasi `event.source` + `event.origin === "null"` + batas 50 KB | `src/components/editor/PreviewPane.tsx` | **TERPASANG (SEC-13)** ✅ |
| CSP pada dokumen preview (`connect-src 'none'`, `form-action 'none'`) | `src/components/editor/PreviewPane.tsx` | **TERPASANG & TERUJI (SEC-10)** ✅ |
| Heartbeat 500ms + timeout 3.5s + tombol Hentikan & Reset Preview | `src/components/editor/PreviewPane.tsx` | **TERPASANG (SEC-09)** ✅ |
| Batas ukuran kode di server (`maxCodeBytes` / 50 KB → HTTP 413) | `src/app/api/exercise/[id]/submit/route.ts` | **TERPASANG & TERUJI (SEC-12)** ✅ |
| Pesan error ramah pemula | `src/lib/exercise-runner.ts` | **TERPASANG** ✅ |

### Atribut sandbox yang DIIZINKAN di MVP

| Izin | Status | Alasan |
|---|---|---|
| `allow-scripts` | DIIZINKAN | Diperlukan untuk menjalankan JS pengguna |
| `allow-same-origin` | **DILARANG** | Akan memberikan akses ke cookie dan storage aplikasi |
| `allow-top-navigation` | **DILARANG** | Bisa redirect halaman utama |
| `allow-popups` | **DILARANG** | Bisa membuka tab berbahaya |
| `allow-forms` | **DILARANG** | Bisa submit form ke origin lain |
| `allow-downloads` | **DILARANG** | Tidak diperlukan |
| `allow-modals` | **DILARANG** | Bisa mengganggu UX via alert/confirm |

### Komunikasi iframe <-> Halaman Utama

- **HANYA via `postMessage`.**
- Validasi `event.origin` di halaman utama. Terima hanya dari origin yang diketahui (null untuk srcdoc, atau sandbox subdomain).
- Validasi `event.source === iframeRef.current.contentWindow`.
- Validasi bentuk pesan dengan type guard / Zod schema.
- Batasi ukuran pesan: jika `JSON.stringify(event.data).length > 50000`, buang.
- **JANGAN PERNAH mengeksekusi isi pesan** (`eval`, `Function`, `innerHTML`).
- Tampilkan output console dengan textContent / React safe interpolation, bukan `innerHTML` (SEC-04).
- **Target origin di sisi pengirim:** `postMessage(..., '*')` untuk `srcdoc` (origin `null`), dengan validasi ketat di sisi penerima (`event.source === iframeRef.current?.contentWindow`, batasan payload 50 KB). **Status: Terpasang & terverifikasi (SEC-04).**

### Perlindungan Infinite Loop

- Heartbeat: iframe mengirim `postMessage({ type: 'jchrimba:heartbeat' })` setiap 500ms.
- Halaman utama mendeteksi jika tidak ada heartbeat selama >3.5 detik saat kode JS aktif.
- Jika timeout: memicu status `isFrozen`, membekukan eksekusi, menampilkan banner peringatan ramah, dan tombol muat ulang iframe dengan pembersihan DOM.
- **Status: Terpasang & aktif di PreviewPane.tsx (SEC-09).**

### Batasan Kode

- Maksimum ukuran kode per field (HTML/CSS/JS): 51200 byte (50 KB).
- Validasi ukuran ditegakkan di sisi server di `/api/exercise/[id]/submit` (mengembalikan 413 jika melebihi batas).
- **Status: Terpasang di server & client (SEC-12).**

### Risiko Preview yang Tersisa

| Risiko | Status |
|---|---|
| Kode pengguna bisa fetch ke internet | MITIGASI TERPASANG: CSP preview `connect-src 'none'` dipasang di `buildSrcDoc()` (SEC-10) |
| Service Worker bisa di-register dari iframe jika allow-same-origin ada | MITIGASI TERPASANG: allow-same-origin tidak diizinkan |
| Preview dari origin `null` (srcdoc) memiliki akses terbatas tapi tidak nol | RISIKO TERSISA: pertimbangkan sandbox subdomain di fase lanjut |
| Denial of Service via CPU-intensive code (tanpa loop) | RISIKO TERSISA: tidak ada VM timeout di MVP |
| Bypass CSP via data: URL di beberapa browser lama | RISIKO TERSISA: dokumentasikan di release notes |
| Loop tak-ending membekukan thread preview tanpa deteksi | MITIGASI TERPASANG: heartbeat watchdog aktif di PreviewPane (SEC-09) |

---

## 3. Checklist OWASP Top 10:2025

> Legenda: ✅ terpasang & terverifikasi di kode · ⚠️ terpasang sebagian / catatan operasional.
> Diperbarui pada 2026-11-07 sesuai kode dan pengujian aktual.

### A01 — Broken Access Control
- ✅ Setiap endpoint privat memverifikasi sesi pengguna (`/api/progress`, `/api/exercise/[id]/submit`, `/api/exercises/[id]`, `/api/submissions`, `/api/dashboard`, `/api/account`, `/api/account/export`)
- ✅ Setiap endpoint memverifikasi kepemilikan resource (`WHERE userId = session.user.id`)
- ✅ `ExerciseTest` (`checkConfig`) tidak pernah dikirim ke klien baik di halaman `/exercise/[id]` maupun di API `/api/courses`, `/api/lessons/[slug]`, dan `/api/exercises/[id]` (SEC-08 selesai & teruji)
- ✅ Halaman `/admin` memverifikasi `role === "ADMIN"` secara otoritatif langsung ke PostgreSQL dan mencatat `ADMIN_ACCESS_DENIED` jika ditolak
- ✅ Tidak ada IDOR — lookup submission/progres/dashboard/ekspor selalu dibatasi `session.user.id`

### A02 — Cryptographic Failures
- ✅ Password di-hash dengan bcrypt cost factor 12 (`src/lib/auth.ts`, `src/app/api/auth/register/route.ts`, `src/app/api/account/route.ts`)
- ✅ Tidak ada password teks biasa di database maupun di respons ekspor akun (`/api/account/export`)
- ✅ Password tidak pernah di-log (`src/lib/logger.ts` meredaksi otomatis kunci sensitif)
- ✅ Cookie sesi dikelola Auth.js v5 (`HttpOnly`, `SameSite=Lax`, `Secure` otomatis pada protokol HTTPS produksi)
- ✅ HTTPS di production (Vercel)
- ✅ Secret hanya via environment variables (`AUTH_SECRET`, `DATABASE_URL`)

### A03 — Injection
- ✅ Semua query database via Prisma (parameterized, termasuk tagged template ``db.$queryRaw`SELECT 1` `` pada `/api/health`)
- ✅ Input pengguna tidak pernah di-concat ke query SQL
- ✅ Tidak ada `eval()` / `new Function()` di kode aplikasi utama
- ✅ Output Markdown ke HTML di-escape melalui `src/lib/markdown.ts` (`& < > " '` di-escape sebelum penyisipan tag format terbatas, skema URL dibatasi `https://`, `http://`, `/`, `#`)
- ✅ Output konsol pengguna dirender sebagai teks React murni di `ConsolePanel.tsx` (diuji anti-XSS di `ConsolePanel.test.tsx`)
- ✅ Kode pengguna di-parse secara aman di server via Tier-1 grader terisolasi (JSDOM tanpa `runScripts`) — SEC-07 selesai

### A04 — Insecure Design
- ✅ Arsitektur preview sandbox didokumentasikan dan diuji (`PreviewPane.test.tsx`, `SandboxEditor.test.tsx`)
- ✅ Skor latihan dihitung server secara otoritatif di `/api/exercise/[id]/submit` — SEC-07 selesai
- ✅ Model ancaman didokumentasikan (bagian 1)
- ✅ Model data tiga tingkat dirancang di `DATABASE-DESIGN.md` dan `API-CONTRACT.md`

### A05 — Security Misconfiguration
- ✅ `.env` dan `.env.local` ada di `.gitignore`; tidak ada secret di diff
- ✅ `.env.example` hanya berisi nama variabel contoh
- ✅ Header keamanan di `next.config.ts`: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`
- ✅ CSP aplikasi dikonfigurasi eksplisit termasuk `script-src 'self' 'unsafe-inline'` (tanpa `'unsafe-eval'` di production — diuji di `SandboxEditor.test.tsx`)
- ✅ CSP dokumen preview (`connect-src 'none'`, `form-action 'none'`, `frame-src 'none'`) aktif di `buildSrcDoc()` — SEC-10 selesai
- ✅ Endpoint `/api/health` mengembalikan status `503` generik saat gangguan database tanpa membocorkan kredensial/host

### A06 — Vulnerable and Outdated Components
- ✅ `npm audit --omit=dev` bersih (0 kerentanan pada dependensi runtime produksi)
- ⚠️ Dev tooling memiliki advisory transitif pada rantai glob lama ESLint; terisolasi pada waktu build/lint
- ✅ `package-lock.json` dikunci di Git
- ✅ Konfigurasi Dependabot mingguan tersedia di `.github/dependabot.yml` (`npm` & `github-actions`)
- ✅ Tidak ada package runtime yang ditinggalkan (abandoned)

### A07 — Identification and Authentication Failures
- ✅ Pesan login generik (`Email atau password tidak sesuai.`)
- ✅ Password minimum 8 karakter, maksimum 72 (batas efektif bcrypt)
- ✅ Rate limiting aktif pada register (`5/mnt`), login Server Action (`10/mnt`), akun & ekspor (`10/mnt`), submit (`30/mnt`), dan pencarian/kurikulum (`60/mnt`) (SEC-03)
- ✅ Proteksi timing pada registrasi dengan constant-time dummy bcrypt hashing saat email sudah terdaftar (SEC-11)
- ✅ Sesi dihapus saat logout dan kredensial dicegah bocor ke query string URL GET

### A08 — Software and Data Integrity Failures
- ✅ Konten kurikulum dikelola via berkas JSON terstruktur di `content/courses/` dan divalidasi skema otomatis oleh `src/lib/content-loader.test.ts` (D-02 selesai)
- ✅ Tidak ada `eval()` di kode aplikasi utama
- ✅ Seluruh endpoint memvalidasi input menggunakan Zod

### A09 — Security Logging and Monitoring Failures
- ✅ Modul audit terstruktur `src/lib/logger.ts` (`logSecurityEvent`) mencatat registrasi, kegagalan/rate-limit login, perubahan password, akses `/admin` ditolak, ekspor data akun, dan rate-limit submission dengan redaksi otomatis field sensitif (SEC-15 selesai)
- ✅ Endpoint `/api/health` tersedia untuk pemantauan uptime produksi

### A10 — Server-Side Request Forgery (SSRF)
- ✅ Tidak ada fitur server yang melakukan HTTP fetch ke URL dari input pengguna
- ✅ Koneksi keluar dari server hanya menuju PostgreSQL (Prisma)
- ✅ Preview kode pengguna diblokir dari jaringan oleh `connect-src 'none'` dan opaque origin `null`

---

## 4. Header Keamanan (next.config.ts)

Kode yang benar-benar terpasang (`next.config.ts:3-36`):

```typescript
const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      "frame-src 'self' https://www.youtube-nocookie.com",
      `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
      "worker-src 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; "),
  },
];
```

Catatan:
- `script-src 'self' 'unsafe-inline'` mengikuti panduan resmi Next.js 16 App Router (`content-security-policy.md` — *Without Nonces*) agar skrip inline bootstrap hidrasi RSC (`self.__next_f`) dapat dieksekusi baik pada rute statis (`○ Static`) maupun dinamis (`ƒ Dynamic`).
- `'unsafe-eval'` dan `ws: wss:` **hanya** aktif saat `NODE_ENV !== "production"` (diperlukan React 19 & Turbopack HMR di mode development). Production build **tidak** memakai `'unsafe-eval'` (SEC-06 tetap terjaga).
- Kode HTML/CSS/JS pengguna **tidak pernah** dirender di dokumen utama — seluruh eksekusi kode pengguna diisolasi di dalam `<iframe sandbox="allow-scripts">` tanpa `allow-same-origin` (opaque origin `null`) dengan CSP internal terpisah (`connect-src 'none'`, `form-action 'none'`, `frame-src 'none'`, `base-uri 'none'`) di `buildSrcDoc()` (`src/components/editor/PreviewPane.tsx`) — SEC-10 selesai.

---

## 5. Risiko Keamanan yang Tersisa (Belum Diselesaikan)

| ID | Risiko | Dampak | Kemungkinan | Status | Rencana |
|---|---|---|---|---|---|
| SEC-01 | Preview dari origin null (srcdoc), bukan subdomain terpisah | Sedang | Rendah | RISIKO TERSISA | Sandbox subdomain di fase lanjut |
| SEC-02 | Tidak ada Tingkat 3 (server-side behavioral test runner) di MVP | Sedang | Rendah | RISIKO TERSISA | Fase lanjut dengan isolated runner |
| SEC-03 | Rate limiting pada register dan submit | Tinggi | Tinggi | **SELESAI** | Terpasang in-memory sliding-window limiter di `/api/auth/register` (5 req/m) dan `/api/exercise/[id]/submit` (30 req/m) |
| SEC-04 | CPU-intensive code (tanpa loop) tidak di-timeout di iframe | Rendah | Rendah | RISIKO TERSISA | Web Worker dengan timeout di fase lanjut |
| SEC-05 | Auth.js v5 masih beta, mungkin ada breaking changes | Sedang | Sedang | RISIKO TERSISA | Pin versi (`next-auth@5.0.0-beta.32`), pantau changelog |
| SEC-06 | CSP `unsafe-eval` di draft lama | — | — | **SELESAI** | Draft dibuang; production tidak memakai `unsafe-eval` |
| **SEC-07** | **Skor latihan & status lulus dikirim dari client dan dipercaya server** | **Kritis** | **Tinggi** | **SELESAI** | Server-authoritative grader Tier-1 aktif di `/api/exercise/[id]/submit` via JSDOM terisolasi (D-01) |
| **SEC-08** | **Aturan `ExerciseTest` (checkConfig) dikirim ke browser** | **Tinggi** | **Tinggi** | **SELESAI** | `checkConfig` dihapus dari props klien di `/exercise/[id]`; evaluasi murni server-side |
| **SEC-09** | **Proteksi infinite loop (heartbeat + timeout + reset iframe) belum ada** | Tinggi | Sedang | **SELESAI** | Heartbeat watchdog (3.5s timeout) aktif di `PreviewPane` |
| **SEC-10** | **CSP dokumen preview (`connect-src 'none'`) belum ada** | Tinggi | Sedang | **SELESAI** | Terpasang `<meta http-equiv="Content-Security-Policy" content="connect-src 'none'">` di `buildSrcDoc()` |
| **SEC-11** | Registrasi membocorkan keberadaan email via timing discrepancy | Sedang | Tinggi | **SELESAI** | Constant-time execution dengan bcrypt hashing pada duplicate email check |
| **SEC-12** | Batas ukuran body/kode tidak ditegakkan di server | Sedang | Sedang | **SELESAI** | Tegakkan batas ukuran kode per field (50KB) dan total maxCodeBytes di route handler |
| SEC-13 | Validasi listener `postMessage` di halaman utama | Sedang | — | **SELESAI** | Validasi skema tipe log, sanitasi format, dan isolasi iframe terpasang di `PreviewPane` |
| SEC-14 | 5 vulnerability high pada `braces`/`micromatch`/`fast-glob` (rantai eslint) | Rendah | Rendah | DITEMUKAN | Menunggu patch upstream Next.js / ESLint; dev tooling terisolasi |
| SEC-15 | Logging audit untuk event otentikasi dan submission | Sedang | Sedang | **SELESAI** | Modul `src/lib/logger.ts` aktif dengan redaksi otomatis field kredensial sensitif |

> **SEC-07, SEC-08, SEC-09, SEC-10, SEC-11, SEC-12** harus tertutup sebelum aplikasi
> dipublikasikan. SEC-07 dan SEC-08 adalah prasyarat langsung model penilaian tiga tingkat.

---

## 6. Prosedur Insiden

Jika ditemukan kerentanan:
1. Jangan publik di GitHub Issues. Hubungi Orang 1 langsung.
2. Dokumentasikan di tabel risiko di atas dengan status "DITEMUKAN".
3. Buat branch `fix/security-[deskripsi]` dan PR private jika memungkinkan.
4. Setelah fix: update tabel risiko, buat catatan di CHANGELOG API jika relevan.
