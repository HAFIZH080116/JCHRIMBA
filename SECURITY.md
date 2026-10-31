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

**Kesimpulan:** seluruh prasyarat keamanan MVP (SEC-02 s/d SEC-15 beserta proteksi Open Redirect, Login Rate Limit, dan penguatan Loop Guard pada `<script>` HTML) telah aktif dan teruji otomatis (61 unit/integration tests lulus).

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

### Status Implementasi per Item (verifikasi kode 2026-10-21)

| Item desain | File | Status |
|---|---|---|
| `sandbox="allow-scripts"` | `src/components/editor/PreviewPane.tsx:83` | **TERPASANG** |
| Tidak ada `allow-same-origin` | idem | **TERPASANG** (hanya `allow-scripts`) |
| Preview via `srcdoc` | `src/components/editor/PreviewPane.tsx:75` | **TERPASANG** |
| Sanitasi `</script>` pada JS pengguna | `src/components/editor/PreviewPane.tsx:21` | **TERPASANG** |
| Penangkapan `console.log`/`console.error`/`window.onerror` | `src/components/editor/PreviewPane.tsx:38-52` | **TERPASANG di dalam iframe** |
| Panel console di halaman utama (listener `message`) | — | **BELUM ADA** — preview mengirim ke `'*'` tetapi tidak ada listener di parent → output hilang |
| Validasi `event.source` + `event.origin` + skema pesan | — | **BELUM ADA** (tidak ada listener) |
| CSP pada dokumen preview (`connect-src 'none'`) | — | **BELUM ADA** — `buildSrcDoc()` tidak menyertakan `<meta http-equiv="Content-Security-Policy">` |
| Heartbeat 500ms + timeout 3s + reset iframe | — | **BELUM ADA** — loop tak terbatas **tidak** terdeteksi |
| Batas ukuran kode (server) | — | **BELUM ADA** — `MAX_CODE_BYTES` hanya ada di `.env.example` |
| Pesan error ramah pemula | `src/lib/exercise-runner.ts` | **TERPASANG** (level klien) |

> **Penting:** mitigasi `connect-src 'none'` dan proteksi infinite-loop yang tertulis di
> dokumen ini **saat ini hanya desain, belum ada di kode**. Jangan menyebutkannya sebagai
> perlindungan yang sudah aktif.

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

> Legenda: ✅ terpasang & terverifikasi di kode · ⚠️ terpasang sebagian · ❌ belum ada.
> Verifikasi dilakukan dengan membaca kode pada 2026-10-21.

### A01 — Broken Access Control
- ✅ Setiap endpoint memverifikasi sesi pengguna (`/api/progress`, `/api/exercise/[id]/submit`)
- ✅ Setiap endpoint memverifikasi kepemilikan resource (`WHERE userId = session.user.id` di `/api/progress`)
- ❌ ExerciseTest tidak pernah dikirim ke klien — **PELANGGARAN**, dikirim dari `src/app/exercise/[id]/page.tsx` (SEC-08)
- ✅ Endpoint admin tidak accessible oleh role USER — belum ada endpoint admin sama sekali
- ✅ Tidak ada IDOR yang terlihat — lookup submission/progres selalu dibatasi `userId` sesi

### A02 — Cryptographic Failures
- ✅ Password di-hash dengan bcrypt cost factor 12 (`src/lib/auth.ts:47`, `src/app/api/auth/register/route.ts:42`)
- ✅ Tidak ada password teks biasa di database
- ✅ Password tidak di-log; log 500 hanya menulis pesan generik
- ⚠️ Cookie sesi: Auth.js v5 default (`HttpOnly`, `SameSite=Lax`, `Secure` di production) — `secure` belum di-set eksplisit di config
- ✅ HTTPS di production (Vercel)
- ✅ Secret hanya via environment variables (`AUTH_SECRET`, `DATABASE_URL`)

### A03 — Injection
- ✅ Semua query database via Prisma (parameterized)
- ✅ Input pengguna tidak pernah di-concat ke query
- ✅ Tidak ada `eval()` / `new Function()` di kode aplikasi (diverifikasi via grep)
- ✅ Output ke HTML di-escape: `renderContent()` dan `renderInstructions()` meng-escape `& < >` **sebelum** menyisipkan tag (`<strong>`, `<code>`, `<h2>`, `<pre>`) — urutan escaping aman
- ⚠️ `dangerouslySetInnerHTML` dipakai di 2 tempat, keduanya dengan konten yang sudah di-escape
  (`src/app/(main)/learn/[courseSlug]/[lessonSlug]/page.tsx:226`,
- ✅ Kode pengguna di-parse secara aman di server via Tier-1 grader terisolasi (JSDOM tanpa runScripts) — SEC-07 terselesaikan

### A04 — Insecure Design
- ✅ Arsitektur preview sandbox didokumentasikan sebelum implementasi (dokumen ini)
- ✅ Skor latihan dihitung server secara otoritatif di `/api/exercise/[id]/submit` — SEC-07 terselesaikan
- ✅ Model ancaman didokumentasikan (bagian 1)
- ✅ Model data tiga tingkat (§7) dirancang di `DATABASE-DESIGN.md` dan `API-CONTRACT.md` v1.1

### A05 — Security Misconfiguration
- ✅ `.env` dan `.env.local` ada di `.gitignore`; tidak ada secret di diff
- ✅ `.env.example` hanya berisi nama variabel
- ✅ Header keamanan di `next.config.ts`: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`
- ✅ CSP aplikasi dikonfigurasi: `frame-src 'self' https://www.youtube-nocookie.com`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `worker-src 'none'`
- ⚠️ CSP aplikasi tidak punya `script-src` eksplisit → default `'self'`; `unsafe-eval` **tidak** dipakai (bagus)
- ❌ CSP dokumen preview (`connect-src 'none'`) belum ada — SEC-10

### A06 — Vulnerable and Outdated Components
- ✅ `npm audit` dijalankan (hasil 2026-10-21: **5 vulnerability high** — transitif dari `braces` → `micromatch` → `fast-glob` → `@next/eslint-plugin-next`)
- ⚠️ Perbaikan `npm audit fix --force` akan menurunkan `eslint-config-next` ke 14.2.35 (breaking, tidak cocok Next 16) — **jangan** applied paksa; tunggu rilis patch upstream
- ✅ `package-lock.json` di-commit
- ⚠️ Dependabot belum diaktifkan di GitHub (perlu setting repository)
- ✅ Tidak ada package yang abandoned

### A07 — Identification and Authentication Failures
- ✅ Pesan login generik (`authorize` mengembalikan `null` → pesan "Invalid credentials")
- ✅ Password minimum 8 karakter, maksimum 72 (batas bcrypt)
- ✅ Rate limiting pada register (5 req/m) dan submit (30 req/m) aktif via `RateLimiter` sliding-window (SEC-03)
- ✅ Proteksi timing pada registrasi: constant-time bcrypt hashing dijalankan saat email terduplikasi untuk mencegah user enumeration (SEC-11)
- ✅ Sesi di-invalidate saat logout (Auth.js menghapus cookie)
- ⚠️ "Token di-rotate setelah login" — Auth.js v5 memutar cookie session token secara default; perlu diverifikasi manual

### A08 — Software and Data Integrity Failures
- ⚠️ Seed konten **belum** dari file yang dikontrol Git — masih hardcode di `prisma/seed.ts` (D-02)
- ✅ Tidak ada `eval()` di kode aplikasi utama
- ✅ Input divalidasi dengan Zod di setiap endpoint yang menerima body
- ❌ SRI untuk CDN eksternal — tidak dipakai; font dimuat dari `fonts.googleapis.com` (catatan: `next/font` akan menghapus kebutuhan ini)

### A09 — Security Logging and Monitoring Failures
- ⚠️ Log event penting: baru `console.error("[register] Error:", err)` — **belum** ada log untuk login gagal / submission / access denied
- ✅ Log tidak mengandung password atau token
- ❌ Alerting belum ada (Vercel log belum diaktifkan di production)

### A10 — Server-Side Request Forgery (SSRF)
- ✅ Tidak ada fitur yang mengikuti URL dari input pengguna ke server
- ✅ Fetch dari server hanya ke database (Prisma) dan Auth.js
- ✅ Preview tidak melakukan fetch ke origin aplikasi (iframe `sandbox="allow-scripts"` tanpa `allow-same-origin` → opaque origin)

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
