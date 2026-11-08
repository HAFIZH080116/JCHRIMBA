# SECURITY.md — Kebijakan & Threat Model Keamanan JCHRIMBA

> **Baseline Awareness:** OWASP Top 10:2025, OWASP ASVS v4.0, dan UU Pelindungan Data Pribadi No. 27 Tahun 2022.  
> **Status:** Terverifikasi aktif per Tahap 1.

---

## 1. STRATIFIKASI KEAMANAN (S1, S2, S3)

### Tingkat S1 — Wajib sebelum ada akun nyata (Fondasi MVP)
- [x] **Validasi & Otorisasi Server:** Semua input divalidasi skema Zod di server. Akses data pengguna dibatasi ketat (`userId = session.user.id`).
- [x] **Autentikasi Aman:** Auth.js v5 dengan cookie `HttpOnly`, `SameSite=Lax`, dan `Secure` (pada produksi). Rotasi sesi saat login untuk mencegah session fixation.
- [x] **Kriptografi Password:** Menggunakan `bcryptjs` cost factor 12 (salt unik per akun). Syarat minimal password 10 karakter.
- [x] **Pesan Error Generik:** Respon kegagalan login tidak membocorkan apakah email terdaftar atau tidak (anti-user enumeration).
- [x] **Sandbox Preview Terisolasi:** Preview kode pengguna berada di dalam iframe sandbox berizin minimum (`sandbox="allow-scripts"` saja, tanpa `allow-same-origin`).
- [x] **CSP Dokumen Preview:** `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'`.
- [x] **Ganjaran Transaksional Idempoten:** XP dan Koin hanya diberikan melalui ledger append-only dengan constraint unik `(userId, source, sourceId)` di dalam transaksi atomik database.
- [x] **Bebas Secret di Repository:** File `.env` masuk `.gitignore`. `.env.example` hanya berisi nama variabel tanpa nilai rahasia.

### Tingkat S2 — Wajib sebelum rilis publik
- [x] **Security Headers HTTP:** CSP aplikasi utama (membatasi `frame-src` hanya ke origin sandbox dan `youtube-nocookie`), HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- [x] **Rate Limiting Berlapis:** Pembatasan frekuensi pada register (5/mnt), login (10/mnt), submit kode (30/mnt), pembukaan petunjuk (15/mnt), dan pembelian item (15/mnt).
- [x] **Perlindungan Infinite Loop:** Heartbeat watchdog pada sandbox preview. Jika frame macet melebihi 3 detik, frame dihancurkan dan dimuat ulang dengan pesan peringatan ramah pemula.
- [x] **Mitigasi XSS pada Console:** Log dari sandbox preview ditangkap via `postMessage`, divalidasi struktur dan ukurannya (max 50 KB), dan ditampilkan sebagai teks ter-escape (bukan `innerHTML`).
- [x] **Privasi & UU PDP No. 27/2022:** Data pemain diminimalkan (tanpa tanggal lahir/identitas sensitif), avatar hanya preset skin pixel (tanpa upload file sembarang), leaderboard opt-in hanya menampilkan nickname, serta tersedia fitur ekspor arsip JSON dan hapus akun mandiri permanen.
- [x] **Audit Dependensi:** `package-lock.json` di-commit secara konsisten, `npm audit` dipantau rutin, dan Dependabot aktif.

### Tingkat S3 — Pasca Rilis & Operasional
- [ ] **Logging Terstruktur & Alerting:** Pencatatan log keamanan (percobaan login gagal berturut-turut, rate limit terpicu) tanpa mencetak credential atau token.
- [ ] **Backup Database Terjadwal:** Snapshot Neon PostgreSQL otomatis harian dengan prosedur uji pemulihan berkala.
- [ ] **Pemindaian Kerentanan Statis (SAST):** Pemindaian Semgrep / GitHub CodeQL terjadwal pada branch utama.

---

## 2. ARSITEKTUR KEAMANAN EDITOR & SANDBOX PREVIEW

Kode HTML, CSS, dan JavaScript yang ditulis pengguna di browser **TIDAK PERNAH dijalankan di konteks window aplikasi utama**.

```
┌─────────────────────────────────────────────────────────────┐
│ APLIKASI UTAMA JCHRIMBA (Origin: jchrimba.id / localhost)  │
│  - Memuat Auth Token, Session Cookie, LocalStorage         │
│  - CSP Utama: frame-src 'self' data: https://youtube-nocookie│
└──────────────────────────────┬──────────────────────────────┘
                               │
            <iframe sandbox="allow-scripts" srcdoc="...">
            (Origin: null / opaque sandbox)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ KANVAS PREVIEW SANDBOX TERISOLASI                           │
│  - Atribut: sandbox="allow-scripts"                         │
│  - Dilarang: allow-same-origin, allow-top-navigation        │
│  - Dilarang: allow-popups, allow-forms                      │
│  - CSP Preview: connect-src 'none'; form-action 'none'      │
│                                                             │
│  [Blokade Keamanan Teruji]:                                │
│   ✗ window.parent / window.top -> Blocked (DOMException)   │
│   ✗ document.cookie            -> Blocked (Cookie kosong)   │
│   ✗ localStorage / sessionStorage -> Blocked                │
│   ✗ fetch() / XMLHttpRequest   -> Blocked oleh CSP 'none'   │
│   ✗ Form Submission            -> Blocked oleh 'none'       │
│                                                             │
│  [Komunikasi Aman via postMessage]:                         │
│   - Event origin & event.source tervalidasi                 │
│   - Skema pesan divalidasi (type guard / Zod)               │
│   - Ukuran payload dibatasi maksimal 50 KB                  │
│   - Output console dieksekusi sebagai plain text            │
│   - Watchdog Heartbeat mematikan infinite loop              │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. ARSITEKTUR EVALUATOR SERVER (TIER-1 GRADER)

- **Browser Tidak Dipercaya:** Evaluasi kelulusan resmi latihan dilakukan secara eksklusif oleh server melalui endpoint `POST /api/exercise/[id]/submit`.
- **Eksekusi Statis (Tanpa Eval):** Grader server menggunakan parser AST dan DOM statis (`parse5`, PostCSS, Acorn) di lingkungan terisolasi untuk memeriksa keberadaan elemen semantik, properti gaya, dan deklarasi variabel/fungsi. Server **tidak pernah memanggil `eval()` atau menjalankan kode pengguna**.
- **Kerahasiaan Kunci Tes (SEC-08):** Konfigurasi uji (`checkConfig`) disimpan di database dan tidak pernah diekspos melalui API materi publik.

---

## 4. DAFTAR RISIKO TERSISA & BATASAN SISTEM

1. **Subdomain Sandbox Terpisah:** Saat ini sandbox preview menggunakan `iframe` ber-origin `null` (`srcdoc` + `sandbox="allow-scripts"`). Pada rilis skala besar masa depan, memindahkan rendering preview ke subdomain khusus yang berbeda origin (misal: `sandbox.jchrimba.id`) akan memberikan isolasi cookie DNS tingkat kedua.
2. **Keterbatasan Evaluasi Statis (Tier 1):** Grader tingkat 1 memverifikasi struktur kode secara akurat, namun belum mengevaluasi perilaku dinamis multi-asinkron kompleks (Tier 3), yang memang ditujukan untuk kurikulum lanjutan pasca-MVP.
