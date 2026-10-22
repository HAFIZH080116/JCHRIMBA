# DECISIONS.md — Keputusan Teknis JCHRIMBA

> Dokumen ini mencatat keputusan teknis yang telah dikonfirmasi oleh Orang 1.
> Jangan mengubah keputusan ini tanpa diskusi dan approval Orang 1.
>
> **Status: 2026-10-21.** Bagian "Menunggu Approval" berisi keputusan yang masih
> terbuka dan **menghambat** pengerjaan tahap berikutnya.

## Keputusan yang Dikonfirmasi

| # | Topik | Keputusan | Tanggal |
|---|---|---|---|
| K1 | Autentikasi | Auth.js v5 (next-auth@beta) + Prisma Adapter | 2026-10-19 |
| K2 | Editor Kode | CodeMirror 6 | 2026-10-19 |
| K3 | Identitas Visual | Dark mode, ungu-cyan elektrik, Space Grotesk | 2026-10-19 |
| K4 | Database Development | Neon PostgreSQL (serverless) | 2026-10-19 |
| K5 | Branching Git | main only — semua PR langsung ke main | 2026-10-19 |

## Implikasi Teknis

### K1 — Auth.js v5
- Package: `next-auth@5.0.0-beta.32` + `@auth/prisma-adapter@2.11.x`
- Strategi: Credentials (email/password) via `bcryptjs` (cost 12).
  OAuth Google/GitHub **tidak diaktifkan** di MVP meski `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`
  ada di `.env.example` — biarkan kosong.
- Catatan: Auth.js v5 masih beta; versi di-pin di `package.json` (`5.0.0-beta.32`).
- Sesi memakai `strategy: "jwt"` → tabel `Session` di Prisma tidak terpakai di MVP.

### K2 — CodeMirror 6
- Package: `@codemirror/view`, `@codemirror/state`, `@codemirror/lang-html`, `@codemirror/lang-css`, `@codemirror/lang-javascript`
- Alasan: lebih ringan dari Monaco, cocok laptop terbatas
- Diimplementasikan via dynamic import (`ssr: false`) di `src/components/editor/SandboxEditor.tsx`.

### K3 — Identitas Visual
- Mode: Dark default
- Warna primer: ungu (HSL 265 90% 65%) + cyan (HSL 185 90% 55%)
- Tipografi: Space Grotesk (Google Fonts)
- Tone: developer modern, accessible untuk pemula
- Token warna diimplementasikan sebagai CSS custom properties di `src/app/globals.css`
  (mis. `var(--color-purple-500)`, `var(--color-success)`).

### K4 — Neon PostgreSQL
- URL format: `postgresql://user:pass@host/db?sslmode=require`
- Free tier: 0.5 GB storage, 10 compute hours/bulan
- Catatan: Buat project Neon terpisah untuk dev dan production
- Prisma 7 memakai driver adapter `@prisma/adapter-pg` + `prisma.config.ts`.

### K5 — Branching Git
- Branch utama: main (protected, wajib PR review)
- Branch fitur: feat/..., fix/..., docs/..., content/...
- Tidak ada develop branch di MVP

---

## Menunggu Approval Orang 1 (per 2026-10-21)

> Keputusan di bawah **menghambat** Tahap 7/8/9. Rekomendasi yang saya tulis adalah
> posisi default yang akan saya kerjakan jika tidak ada instruksi lain.

### D-01 — Penilaian latihan harus server-otoritatif (Tingkat 1)
**Masalah:** skor, `passed`, dan `testsPassed` dikirim dari browser dan dipercaya server
(`src/app/api/exercise/[id]/submit/route.ts`). `ExerciseTest` juga dikirim ke browser.
Pengguna bisa mengirim `{"passed": true, "score": 100}` dan langsung dianggap lulus.

**Pilihan:**
1. **Bangun Tier-1 grader sisi server** — parse5 (HTML), postcss (CSS), acorn (JS);
   server menghitung skor, ExerciseTest tidak pernah masuk ke klien. Field `hints` (Json)
   dan `solution` (String) ditambahkan ke model `Exercise` lewat migrasi.
2. Biarkan client-side, labeli hasil sebagai "latihan mandiri" dan Official skor
   dihitung lain (mis. tidak ada skor resmi sama sekali di MVP).
3. Campur: Tier-1 server untuk HTML/CSS (sederhana), client untuk JS.

**Rekomendasi saya: (1).** Ini adalah inti dari model tiga tingkat di §7 dan satu-satunya
cara "lulus" berarti sesuatu. Butuh ~2 hari + 1 migrasi + penyesuaian `ExercisePlayer`.
Butuh persetujuan karena menyentuh schema dan kontrak API (lihat `API-CONTRACT.md` v1.1).

### D-02 — Sumber konten: file JSON vs hardcode di seed — DISETUJUI & DIIMPLEMENTASIKAN (2026-10-22)
**Keputusan:** Folder `content/courses/` dibuat dengan struktur hierarkis (`course.json`, `module.json`, `lesson.json`, `[exercise].json`). `prisma/seed.ts` membaca konten via `src/lib/content-loader.ts` dan melakukan upsert secara idempotent. Orang 2 dapat berkontribusi materi langsung via file JSON di `content/`.

### D-03 — Isolasi origin preview: srcdoc vs subdomain sandbox
**Masalah:** preview memakai `srcdoc` → origin `null`. Cookie/storage aplikasi tidak
bisa dibaca, tapi `null` origin punya karakteristik unik pada beberapa browser.

**Pilihan:**
1. Tetap `srcdoc` di MVP, tutup mitigasi yang hilang (CSP preview, heartbeat, listener
   `postMessage` tervalidasi) dan catat `srcdoc` sebagai risk tersisa.
2. Sediakan subdomain sandbox (mis. `preview.jchrimba.id`) yang menyajikan dokumen
   preview — butuh DNS + konfigurasi Vercel + CSP `frame-src`.

**Rekomendasi saya: (1) untuk MVP**, dengan (2) dicatat sebagai fase lanjut. Butuh
subdomain dan origin terpisah; nilainya baru terasa kalau Tier-3 (runner terisolasi)
juga dibangun.

### D-04 — Rate limiting: di mana dan dengan apa
**Masalah:** tidak ada rate limit di `/api/auth/register`, login, atau submission.
Dampak: brute force password, spam submission, penyalahgunaan endpoint.

**Pilihan:**
1. Counter in-memory di `src/proxy.ts` (Edge) — sederhana, **tidak** durable di serverless
   (setiap instance Vercel punya counter sendiri), restart mereset.
2. Store terdistribusi (Upstash Redis / Vercel KV) — durable, tapi menambah dependensi
   dan akun layanan.
3. Rate limit di sisi platform (Vercel WAF / Cloudflare) — tanpa kode, tapi tidak portable.

**Rekomendasi saya: (1) sekarang + (3) sebagai lapisan produksi.** (1) cukup untuk
menghentikan skrip sederhana, (3) menutup przypotesis multi-instance. (2) baru perlu
kalau traffic naik.

### D-05 — Infrastruktur test
**Masalah:** `npm run test` gagal (`jsdom` belum terpasang, 0 test file).
`npm run lint` juga rusak (`next lint` dihapus di Next.js 16).

**Pilihan:**
1. `jsdom` + suite Vitest lokal; integration test memakai **branch database Neon** khusus
   test (env `DATABASE_URL` test) — tanpa dependensi baru selain `jsdom`.
2. Tambahkan `testcontainers`/`PGlite` untuk database test terisolasi — lebih hassle di laptop terbatas.
3. E2E dengan Playwright sekarang — menambah browser download besar, belum perlu.

**Rekomendasi saya: (1).** `jsdom` adalah dev dependency kecil; database test memakai
branch Neon yang dibuat/di-reset via skrip. Playwright ditunda ke Tahap 10.
