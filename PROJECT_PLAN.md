# PROJECT_PLAN.md — Rencana Proyek JCHRIMBA (Solo Developer · Game Pixel)

## 1. Visi & Identitas Game

**JCHRIMBA** adalah platform game edukasi web development retro 2D pixel minimalis untuk pemula berbahasa Indonesia.
Pengguna berpetualang menembus tiga dunia digital:
1. **HTML Dungeon:** Membangun kerangka, tulang, dan struktur semantik situs web dari kegelapan.
2. **CSS Forest:** Membalut tata letak, warna, Box Model, dan Flexbox menjadi lanskap yang indah dan responsif.
3. **JavaScript Castle:** Menyalakan energi logika, event, manipulasi DOM, dan sistem state dinamis.

- **Tagline:** *"Jelajahi dunia kode, taklukkan setiap stage."*
- **Aesthetic:** Pixel art retro minimalis, bidang datar, border 2px, hard drop shadow, font pixel untuk badge/judul, dan sprite orisinal prosedural.
- **Pengembang:** 1 Orang (Solo Developer). Tanpa ketergantungan rekan tim.

---

## 2. Ruang Lingkup MVP (Wajib)

### Fitur Utama MVP:
1. **Lobi Belajar (Sesuai Referensi Tata Letak):**
   - **Menu Atas:** Navigasi dunia, status koin emas, indikator AP, tombol profil.
   - **Panel Karakter Kiri:** Level, bar XP, bar AP (Action Points), slot skin pixel aktif, stat pahlawan.
   - **Daftar Quest Tengah:** 3 quest aktif bertahap yang mengarahkan pemain ke stage berikutnya.
   - **Panel Projek Game Kanan:** Pratinjau mini Boss Stage yang dirakit sedikit demi sedikit setiap menyelesaikan stage.
   - **NPC Pemandu Bawah:** DialogBox pemandu pixel 2-frame dengan pesan misi dan petunjuk ramah pemula.
2. **Peta Quest & Halaman Stage:**
   - Dialog NPC pengantar dan penutup stage.
   - Materi penjelasan ringkas dengan contoh kode visual.
   - Video YouTube opsional via `youtube-nocookie`.
   - Editor 3 tab (HTML, CSS, JS) berbasis CodeMirror 6.
   - Live Preview sandbox iframe terisolasi (`connect-src 'none'`).
   - Tombol Run, Reset, dan Periksa Jawaban.
   - Sistem Petunjuk Bertingkat (Hint 1, 2, 3) dengan konsumsi AP yang diatur oleh server.
3. **Penilaian Otoritatif Server (Tingkat 1):**
   - Evaluasi kode dilakukan di server via parser struktural (HTML parse5 / AST JavaScript / CSS AST).
   - Server tidak mengeksekusi kode pengguna.
   - Browser sama sekali tidak dipercaya untuk penentuan skor atau kelulusan.
4. **Sistem Ganjaran Anti-Curang (Ledger Append-Only):**
   - Hadiah XP dan Koin dicatat di tabel ledger append-only (`XpLedger`, `CoinLedger`) dengan constraint unik `(userId, source, sourceId)` di dalam transaksi database transaksional untuk mencegah race condition.
   - Nilai total XP, level pemain, dan saldo koin diturunkan langsung dari perhitungan ledger di server.
5. **Autentikasi & Akun:**
   - Pendaftaran, login, logout, sesi aman berbasis Auth.js v5 (cookie HttpOnly, Secure, SameSite=Lax).
   - Proteksi timing attack, pesan login generik, dan rate limiting ketat.
6. **Inventory Kosmetik Sederhana:**
   - Katalog beberapa skin/preset avatar pixel yang dapat dibeli menggunakan koin hasil quest (pengecekan saldo dan kepemilikan di server).
7. **Leaderboard Mingguan Opt-In:**
   - Papan peringkat mingguan yang hanya menampilkan pemain yang memilih ikut serta (*opt-in*).
   - Menampilkan *nickname* dan XP mingguan saja (tidak pernah menampilkan email atau data pribadi).
8. **Pengaturan Profil & Privasi (UU PDP No. 27/2022):**
   - Ganti nickname tersaring, ekspor data profil dan riwayat latihan dalam format JSON, serta fitur hapus akun mandiri permanen.
9. **Projek Game (Boss Stage):**
   - Template kode awal untuk boss stage per dunia yang dinilai melalui serangkaian cek struktural terpadu.
10. **Konten Berbasis File JSON:**
    - Materi dunia, stage, dialog NPC, dan aturan pengujian disimpan dalam file JSON terstruktur di folder `content/`, disemai (*seed*) secara idempoten ke database.

---

## 3. Di Luar Scope MVP (Fase Lanjut — Jangan Dibangun Sekarang)

Fitur berikut hanya dicatat untuk perencanaan masa depan dan **tidak boleh dibangun di MVP**:
- CMS Admin dinamis berbasis web (konten dikelola lewat file JSON di MVP).
- Engine duel RPG waktu-nyata ber-HP interaktif melawan monster.
- Eksekusi kode server-side untuk bahasa lain (Python, Rust, C++).
- Forum diskusi publik, komentar antar-pemain, atau sistem chat real-time.
- Upload foto avatar sembarang (hanya preset skin pixel).
- Dukungan PWA offline penuh dan multi-bahasa i18n.
- Integrasi asisten NPC berbasis generative AI LLM dinamis.

---

## 4. Stack Teknologi Terpasang

| Komponen | Pilihan Teknologi | Versi Terpasang |
|---|---|---|
| **Framework** | Next.js App Router | `next@16.4.x` (App Router, Turbopack, `src/proxy.ts`) |
| **Bahasa** | TypeScript (strict mode) | `typescript@5.8.x` |
| **Styling** | Tailwind CSS v4 + Pixel CSS Tokens | `tailwindcss@4.3.x` (konfigurasi via `globals.css`) |
| **Database** | PostgreSQL terkelola (Neon) | PostgreSQL 16/17 serverless |
| **ORM** | Prisma 7 + Driver Adapter PG | `prisma@7.10.x` + `@prisma/adapter-pg` (`prisma.config.ts`) |
| **Autentikasi** | Auth.js v5 (NextAuth beta) | `next-auth@5.0.0-beta.32` |
| **Hash Sandi** | bcryptjs | `bcryptjs@3.0.x` (cost factor 12) |
| **Validasi** | Zod | `zod@4.6.x` |
| **Editor Kode** | CodeMirror 6 | `@codemirror/*@6.x` |
| **Sandbox Preview** | iframe `srcdoc` + `sandbox="allow-scripts"` | Terisolasi tanpa `allow-same-origin` |
| **Pengujian** | Vitest 5 + Testing Library | `vitest@5.0.x` |
| **Linting** | ESLint 9 (Flat Config) | `eslint@9.39.x` (`eslint .`) |

---

## 5. Struktur Folder Proyek

```
jchrimba/
├── .github/                  ← Workflow CI (.github/workflows/ci.yml)
├── content/
│   ├── worlds/               ← Data dunia: html-dungeon, css-forest, js-castle
│   └── stages/               ← File JSON stage: dialog NPC, materi, starter code, test rules
├── prisma/
│   ├── schema.prisma         ← Skema database RPG (User, PlayerProfile, World, Stage, Ledgers, Items)
│   ├── seed.ts               ← Seeder idempoten membaca content/
│   └── migrations/           ← Riwayat migrasi database
├── public/
│   ├── fonts/                ← Font pixel (Press Start 2P) & font pendukung self-hosted
│   └── sprites/              ← Metadata / SVG sprite pixel orisinal
├── src/
│   ├── proxy.ts              ← Proxy keamanan rute privat Next.js 16
│   ├── app/
│   │   ├── (auth)/           ← Halaman /login & /register
│   │   ├── (game)/           ← /lobi (Lobi Utama), /dunia/[slug], /stage/[slug], /boss/[slug]
│   │   ├── inventory/        ← Halaman katalog skin kosmetik
│   │   ├── leaderboard/      ← Papan peringkat mingguan opt-in
│   │   ├── profile/          ← Profil pemain, ganti skin, ekspor data, hapus akun
│   │   └── api/              ← Endpoint backend REST & validasi Zod
│   ├── components/
│   │   ├── pixel/            ← PixelPanel, PixelButton, StatBar, Sprite, DialogBox, Toast
│   │   ├── lobby/            ← CharacterPanel, QuestList, GameProjectPanel, NpcDialogueBar
│   │   ├── stage/            ← StageLayout, LessonReader, HintAccordion
│   │   ├── editor/           ← CodeMirrorEditor, SandboxPreview, VirtualConsole
│   │   └── layout/           ← TopNavbar, BottomMobileNav
│   ├── lib/                  ← auth.ts, db.ts, server-grader.ts, ledger.ts, rate-limit.ts, logger.ts
│   └── tests/                ← Unit & integration test suites
├── DESIGN-SYSTEM.md          ← Panduan desain pixel minimalis
├── ASSETS.md                 ← Daftar aset grafis & lisensi
├── DATABASE-DESIGN.md        ← Desain skema & relasi ERD
├── API-CONTRACT.md           ← Spesifikasi kontrak REST endpoint
├── SECURITY.md               ← Threat model & mitigasi keamanan
└── TESTING.md                ← Strategi & checklist pengujian
```

---

## 6. Tahapan Pengerjaan

1. **Tahap 1:** Perencanaan, Dokumentasi Fondasi, dan Alignment Arsitektur (**Sedang Berjalan**).
2. **Tahap 2:** Desain Sistem Pixel & Komponen Dasar (PixelPanel, PixelButton, StatBar, Sprite 2-frame).
3. **Tahap 3:** Lobi Belajar (Menu atas, Panel Karakter, 3 Quest, Panel Boss Project, NPC Pemandu) & Peta Quest.
4. **Tahap 4:** Editor & Preview Terisolasi (CodeMirror 6, sandbox iframe `connect-src 'none'`, console panel, loop guard).
5. **Tahap 5:** Database RPG & Seed Konten File (Prisma schema, PlayerProfile, Stage, Exercise, Xp/CoinLedger).
6. **Tahap 6:** Autentikasi & Akun Pemain (Auth.js v5, sesi, registrasi aman, proteksi timing, rate limit).
7. **Tahap 7:** Penilaian Otoritatif Server & Sistem Ganjaran (Tier 1 structural grader + append-only ledger transaction).
8. **Tahap 8:** Inventory Skin Preset, Leaderboard Opt-In, dan Pengaturan Privasi (UU PDP).
9. **Tahap 9:** Boss Stage (Projek Game Terpadu dengan penilaian struktural bertingkat).
10. **Tahap 10:** Security Review (S1 & S2), Penetration Testing Sandbox, dan Pengujian Menyeluruh.
11. **Tahap 11:** Deployment Produksi (Vercel + Neon) & Dokumentasi Operasional (S3).
