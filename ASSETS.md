# ASSETS.md — Katalog Aset & Lisensi JCHRIMBA

Dokumen ini mencatat seluruh aset grafis, ikon, tipografi, dan audio yang digunakan dalam proyek **JCHRIMBA**, beserta asal-usul dan lisensi resminya.

---

## 1. KEBIJAKAN HAK CIPTA & ORISINALITAS (ANTI-PIRACY)

- **Sprite Orisinal 100%:** JCHRIMBA **tidak menyalin, mengambil, atau menggunakan sprite atau grafis rip dari game komersial mana pun** (misal: Pokemon, Final Fantasy, Stardew Valley, Mario, dll.).
- **Prosedural & Matriks String:** Seluruh karakter, monster boss, ubin peta, dan ikon web dibuat sendiri sebagai data matriks pixel (`string[]` array + colormap hex) yang dirender secara prosedural via SVG atau Canvas.
- **Bebas Ketergantungan Eksternal:** Seluruh aset dihosting lokal di repository untuk menjamin keandalan offline dan privasi pengguna.

---

## 2. DAFTAR SPRITE PIXEL ORISINAL

| ID Sprite | Kategori | Resolusi Asli | Deskripsi Visual | Lisensi |
|---|---|---|---|---|
| `hero-architect-idle` | Karakter Pemain | 16×16 px | Petualang bertopi insinyur berpelindung mekanik | MIT / Hak Cipta JCHRIMBA |
| `hero-architect-walk` | Karakter Pemain | 16×16 px (2 frame) | Animasi melangkah petualang | MIT / Hak Cipta JCHRIMBA |
| `npc-elder-guide` | NPC Pemandu | 24×24 px (2 frame) | Mentor bijak berjubah biru penuntun quest | MIT / Hak Cipta JCHRIMBA |
| `boss-syntax-golem` | Boss Stage | 32×32 px (2 frame) | Golem batu raksasa pelindung HTML Dungeon | MIT / Hak Cipta JCHRIMBA |
| `boss-cascade-specter`| Boss Stage | 32×32 px (2 frame) | Roh bayangan prismatik penguasa CSS Forest | MIT / Hak Cipta JCHRIMBA |
| `boss-runtime-dragon` | Boss Stage | 32×32 px (2 frame) | Naga listrik kilat penjaga JavaScript Castle | MIT / Hak Cipta JCHRIMBA |
| `icon-tag-html` | Ikon UI/Skill | 16×16 px | Simbol tag `< >` pixelated oranye | MIT / Hak Cipta JCHRIMBA |
| `icon-palette-css` | Ikon UI/Skill | 16×16 px | Kuas neon pixelated hijau zamrud | MIT / Hak Cipta JCHRIMBA |
| `icon-spark-js` | Ikon UI/Skill | 16×16 px | Petir kilat pixelated kuning emas | MIT / Hak Cipta JCHRIMBA |
| `icon-coin-gold` | Ikon UI | 12×12 px (2 frame) | Koin emas berputar untuk saldo hadiah | MIT / Hak Cipta JCHRIMBA |
| `icon-ap-flask` | Ikon UI | 12×12 px | Botol ramuan biru lambang Action Points | MIT / Hak Cipta JCHRIMBA |
| `chest-treasure` | Elemen Quest | 16×16 px (2 frame) | Peti harta karun (tertutup & terbuka) | MIT / Hak Cipta JCHRIMBA |

---

## 3. TIPOGRAFI & FONT

| Nama Font | Format Berkas | Peruntukan | Lisensi Asli | Lokasi Berkas |
|---|---|---|---|---|
| **Press Start 2P** | `.woff2` | Judul retro, skor XP, tombol arcade, badge | SIL Open Font License (OFL) | `public/fonts/press-start-2p.woff2` |
| **Plus Jakarta Sans** | `.woff2` | Teks materi pelajaran, panduan, dialog NPC panjang | SIL Open Font License (OFL) | `public/fonts/plus-jakarta-sans.woff2` |
| **JetBrains Mono** | `.woff2` | Editor CodeMirror 6, tab kode, virtual console | Apache 2.0 License | `public/fonts/jetbrains-mono.woff2` |

*Catatan: Seluruh berkas font di-subset dan dihosting mandiri (self-hosted) dari folder `/public/fonts/` tanpa memanggil Google Fonts CDN untuk mematuhi CSP `font-src 'self'` yang ketat.*

---

## 4. EFEK SUARA & AUDIO RETRO (SYNTHESIZED)

- **Audio Murni Prosedural:** JCHRIMBA tidak menyimpan file `.mp3` atau `.wav` berukuran besar yang berpotensi melanggar hak cipta.
- **Web Audio API Oscillator:** Seluruh efek suara retro (SFX tombol klik 8-bit, kord petir, dentang level up, arpeggio kemenangan) disintesis secara real-time melalui Web Audio API native browser (`AudioContext` oscillator `square`, `triangle`, `sawtooth` dengan envelop gain yang aman).
- **Lisensi Audio Sintetis:** Bebas royalti penuh (Public Domain / MIT).

