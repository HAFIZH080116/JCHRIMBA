# SECURITY.md — Keamanan JCHRIMBA

> Dokumen ini adalah LIVING DOCUMENT. Setiap risiko yang ditemukan harus ditambahkan di sini.
> Jangan mengklaim aplikasi bebas kerentanan. Catat risiko yang belum diselesaikan.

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
- Tampilkan output console dengan `textContent`, bukan `innerHTML`.

### Perlindungan Infinite Loop

- Heartbeat: iframe mengirim `postMessage({ type: 'heartbeat' })` setiap 500ms.
- Halaman utama mendeteksi jika tidak ada heartbeat selama 3 detik.
- Jika timeout: hancurkan iframe, buat ulang, tampilkan pesan "Kode Anda menyebabkan loop tak terbatas. Editor direset."
- Bersihkan iframe lama (hapus elemen DOM) sebelum membuat yang baru agar tidak ada timer atau listener yang bocor.

### Batasan Kode

- Maksimum ukuran kode per field (HTML/CSS/JS): dikonfigurasi via env `MAX_CODE_BYTES` (default: 51200 = 50 KB).
- Validasi ukuran di sisi klien (UX) DAN di sisi server (keamanan).

### Risiko Preview yang Tersisa

| Risiko | Status |
|---|---|
| Kode pengguna bisa fetch ke internet (jika connect-src tidak di-block di CSP preview) | MITIGASI: CSP preview `connect-src 'none'` |
| Service Worker bisa di-register dari iframe jika allow-same-origin ada | MITIGASI: allow-same-origin tidak diizinkan |
| Preview dari origin `null` (srcdoc) memiliki akses terbatas tapi tidak nol | RISIKO TERSISA: pertimbangkan sandbox subdomain di fase lanjut |
| Denial of Service via CPU-intensive code (tanpa loop) | RISIKO TERSISA: tidak ada VM timeout di MVP |
| Bypass CSP via data: URL di beberapa browser lama | RISIKO TERSISA: dokumentasikan di release notes |

---

## 3. Checklist OWASP Top 10:2025

### A01 — Broken Access Control
- [ ] Setiap endpoint memverifikasi sesi pengguna
- [ ] Setiap endpoint memverifikasi kepemilikan resource (WHERE userId = session.user.id)
- [ ] ExerciseTest tidak pernah dikirim ke klien
- [ ] Endpoint admin hanya accessible oleh role ADMIN
- [ ] Tidak ada IDOR (Insecure Direct Object Reference) — gunakan slug/ID yang tidak bisa ditebak

### A02 — Cryptographic Failures
- [ ] Password di-hash dengan bcrypt (cost factor >= 12)
- [ ] Tidak ada password di log atau database
- [ ] Cookie sesi: HttpOnly, Secure, SameSite=Lax
- [ ] HTTPS di production (Vercel menghandle ini)
- [ ] Secret hanya via environment variables, tidak hardcode

### A03 — Injection
- [ ] Semua query database via Prisma (parameterized query)
- [ ] Input pengguna tidak pernah di-concat ke query
- [ ] Kode pengguna di-parse (bukan di-eval) di server
- [ ] Output ke HTML menggunakan escaping (React otomatis, verify dangerouslySetInnerHTML tidak dipakai)

### A04 — Insecure Design
- [ ] Arsitektur preview sandbox didokumentasikan sebelum implementasi (dokumen ini)
- [ ] Skor latihan dihitung server, bukan klien
- [ ] Model ancaman didokumentasikan (bagian 1)

### A05 — Security Misconfiguration
- [ ] .env tidak di-commit (ada di .gitignore)
- [ ] .env.example hanya berisi nama variabel
- [ ] Header keamanan via next.config.ts: X-Frame-Options, X-Content-Type-Options, Referrer-Policy
- [ ] CSP header dikonfigurasi (frame-src hanya youtube-nocookie dan sandbox origin)
- [ ] next.config.ts tidak mengekspos informasi server

### A06 — Vulnerable and Outdated Components
- [ ] npm audit dijalankan sebelum setiap deployment
- [ ] lockfile (package-lock.json) di-commit
- [ ] Dependabot aktif di GitHub
- [ ] Tidak ada package yang sudah deprecated/abandoned

### A07 — Identification and Authentication Failures
- [ ] Pesan login tidak membocorkan apakah email terdaftar
- [ ] Rate limiting pada endpoint login dan register (5 req/menit per IP)
- [ ] Password minimum 8 karakter
- [ ] Sesi di-invalidate saat logout
- [ ] Token sesi di-rotate setelah login

### A08 — Software and Data Integrity Failures
- [ ] Seed konten dari file yang dikontrol Git (bukan dari input pengguna)
- [ ] Tidak ada eval() di kode aplikasi utama
- [ ] Subresource Integrity (SRI) untuk CDN eksternal jika digunakan

### A09 — Security Logging and Monitoring Failures
- [ ] Log event penting: login gagal, submission latihan, error 500
- [ ] Log TIDAK mengandung password, token, atau kode pengguna lengkap
- [ ] Vercel log diaktifkan untuk production

### A10 — Server-Side Request Forgery (SSRF)
- [ ] Tidak ada fitur yang mengikuti URL dari input pengguna ke server
- [ ] Fetch dari server hanya ke URL yang dikontrol tim (database, Auth.js)

---

## 4. Header Keamanan (next.config.ts)

```typescript
// Dikonfigurasi di next.config.ts
const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // unsafe-eval diperlukan Next.js dev; hapus di prod review
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      "frame-src https://www.youtube-nocookie.com", // TODO: tambahkan sandbox origin jika digunakan
      "connect-src 'self'",
    ].join('; '),
  },
];
```

**TODO_VERIFY:** Sesuaikan CSP setelah stack final dikonfirmasi (khususnya `unsafe-eval` di production).

---

## 5. Risiko Keamanan yang Tersisa (Belum Diselesaikan)

| ID | Risiko | Dampak | Kemungkinan | Rencana |
|---|---|---|---|---|
| SEC-01 | Preview dari origin null (srcdoc), bukan subdomain terpisah | Sedang | Rendah | Sandbox subdomain di fase lanjut |
| SEC-02 | Tidak ada Tingkat 3 (server-side behavioral test runner) di MVP | Sedang | Rendah | Fase lanjut dengan isolated runner |
| SEC-03 | Rate limiting belum diimplementasi (dependency middleware) | Tinggi | Sedang | Implementasi di Tahap 6 |
| SEC-04 | CPU-intensive code (tanpa loop) tidak di-timeout di iframe | Rendah | Rendah | Web Worker dengan timeout di fase lanjut |
| SEC-05 | Auth.js v5 masih beta, mungkin ada breaking changes | Sedang | Sedang | Pin versi, pantau changelog |
| SEC-06 | CSP unsafe-eval diperlukan Next.js dev mode | Rendah | Rendah | Review dan ketatkan di production build |

---

## 6. Prosedur Insiden

Jika ditemukan kerentanan:
1. Jangan publik di GitHub Issues. Hubungi Orang 1 langsung.
2. Dokumentasikan di tabel risiko di atas dengan status "DITEMUKAN".
3. Buat branch `fix/security-[deskripsi]` dan PR private jika memungkinkan.
4. Setelah fix: update tabel risiko, buat catatan di CHANGELOG API jika relevan.
