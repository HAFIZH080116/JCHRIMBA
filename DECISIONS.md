# DECISIONS.md — Keputusan Teknis JCHRIMBA

> Dokumen ini mencatat keputusan teknis yang telah dikonfirmasi oleh Orang 1.
> Jangan mengubah keputusan ini tanpa diskusi dan approval Orang 1.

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
- Package: 
ext-auth@beta + @auth/prisma-adapter
- Strategi: Credentials (email/password) + opsional OAuth Google
- Catatan: Auth.js v5 masih beta; pin versi di package.json

### K2 — CodeMirror 6
- Package: @codemirror/view, @codemirror/state, @codemirror/lang-html, @codemirror/lang-css, @codemirror/lang-javascript
- Alasan: lebih ringan dari Monaco, cocok laptop terbatas

### K3 — Identitas Visual
- Mode: Dark default
- Warna primer: ungu (HSL 265 90% 65%) + cyan (HSL 185 90% 55%)
- Tipografi: Space Grotesk (Google Fonts)
- Tone: developer modern, accessible untuk pemula

### K4 — Neon PostgreSQL
- URL format: postgresql://user:pass@host/db?sslmode=require
- Free tier: 0.5 GB storage, 10 compute hours/bulan
- Catatan: Buat project Neon terpisah untuk dev dan production

### K5 — Branching Git
- Branch utama: main (protected, wajib PR review)
- Branch fitur: feat/..., fix/..., docs/..., content/...
- Tidak ada develop branch di MVP
