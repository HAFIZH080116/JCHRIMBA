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
| K3 | Identitas Visual | Atelier Kode & Blueprint Editorial (Dark default + Light Paper toggle) | 2026-10-30 |
| K4 | Database Development | Neon PostgreSQL (serverless) | 2026-10-19 |
| K5 | Branching Git | main only — semua PR langsung ke main | 2026-10-19 |

## Implikasi Teknis

### K1 — Auth.js v5
- Package: `next-auth@5.0.0-beta.32` + `@auth/prisma-adapter@2.11.x`
- Strategi: Credentials (email/password) via `bcryptjs` (cost 12) secara default, ditambah aktivasi kondisional otomatis untuk OAuth Google & GitHub di `src/lib/auth.ts` apabila `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` atau `AUTH_GITHUB_ID`/`AUTH_GITHUB_SECRET` diisi di environment.
- Catatan: Auth.js v5 masih beta; versi di-pin di `package.json` (`5.0.0-beta.32`).
- Sesi memakai `strategy: "jwt"` → tabel `Session` di Prisma tidak terpakai di MVP.

### K2 — CodeMirror 6
- Package: `@codemirror/view`, `@codemirror/state`, `@codemirror/lang-html`, `@codemirror/lang-css`, `@codemirror/lang-javascript`
- Alasan: lebih ringan dari Monaco, cocok laptop terbatas
- Diimplementasikan via dynamic import (`ssr: false`) di `src/components/editor/SandboxEditor.tsx`.

### K3 — Identitas Visual (Atelier Kode & Blueprint Editorial)
- Mode: Dark Atelier (`#0b0c0e`) default + sakelar Light Blueprint Kertas (`#f6f3ec`) di `ThemeToggle.tsx`
- Warna aksen: Signal Vermilion (`#f25c2a`), Phosphor Jade (`#10b981`), Warm Ivory (`#f4f1ea`)
- Tipografi: Plus Jakarta Sans + Instrument Serif + JetBrains Mono
- Token warna diimplementasikan sebagai CSS custom properties di `src/app/globals.css` dengan override `html[data-theme="light"]`.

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

### D-01 — Penilaian latihan harus server-otoritatif (Tingkat 1) — DISETUJUI & DIIMPLEMENTASIKAN (2026-10-22)
**Keputusan:** Endpoint `POST /api/exercise/[id]/submit` menerima payload kode pengguna (`codeHtml`, `codeCss`, `codeJs`) dan menjalankan Tier-1 grader di server (`src/lib/server-grader.ts` via JSDOM terisolasi). Skor dan status kelulusan sepenuhnya dihitung oleh server, kode disimpan di `ExerciseSubmission`, dan klaim hasil dari klien tidak dipercaya (menutup SEC-07).

### D-02 — Sumber konten: file JSON vs hardcode di seed — DISETUJUI & DIIMPLEMENTASIKAN (2026-10-22)
**Keputusan:** Folder `content/courses/` dibuat dengan struktur hierarkis (`course.json`, `module.json`, `lesson.json`, `[exercise].json`). `prisma/seed.ts` membaca konten via `src/lib/content-loader.ts` dan melakukan upsert secara idempotent. Orang 2 dapat berkontribusi materi langsung via file JSON di `content/`.

### D-03 — Isolasi origin preview: srcdoc vs subdomain sandbox — DISETUJUI & DIIMPLEMENTASIKAN (2026-10-23)
**Keputusan:** Mempertahankan iframe `srcdoc` terisolasi (`sandbox="allow-scripts"`, origin `null`) untuk MVP dengan mitigasi penuh yang sudah terpasang: CSP dokumen preview (`connect-src 'none'`), listener `postMessage` tervalidasi ketat (source & size), virtual console panel aman (anti-XSS), dan heartbeat infinite-loop watchdog. Subdomain sandbox terpisah dicatat untuk fase lanjut.

### D-04 — Rate limiting: di mana dan dengan apa — DISETUJUI & DIIMPLEMENTASIKAN (2026-10-23)
**Keputusan:** Menggunakan `RateLimiter` sliding-window in-memory di `src/lib/rate-limit.ts` untuk register (`5/mnt`), login Server Action (`10/mnt`), update akun (`10/mnt`), submit latihan (`30/mnt`), dan pencarian/kurikulum (`60/mnt`), dilengkapi header standar `Retry-After` dan `X-RateLimit-*` (menutup SEC-03).

### D-05 — Infrastruktur test — DISETUJUI & DIIMPLEMENTASIKAN (2026-10-24, diperbarui 2026-11-07)
**Keputusan:** Menggunakan Vitest 5 + `@testing-library/react` + `jsdom` (35 berkas tes, 126 pengujian otomatis lulus) dengan CI otomatis di `.github/workflows/ci.yml` dan pembaruan dependensi mingguan di `.github/dependabot.yml`.
