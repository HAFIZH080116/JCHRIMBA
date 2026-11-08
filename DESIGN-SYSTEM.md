# DESIGN-SYSTEM.md — Desain Sistem Pixel JCHRIMBA

Dokumen ini mendefinisikan standar visual, prinsip estetika, spesifikasi sprite pixel, tipografi, dan katalog komponen antarmuka untuk platform game edukasi **JCHRIMBA**.

---

## 1. FILOSOFI & KONSEP VISUAL

JCHRIMBA mengusung gaya **Retro 2D Pixel Minimalis** (terinspirasi estetika RPG era 16-bit / awal PC retro) yang dipadukan dengan kepraktisan antarmuka web modern:
- **Bidang Datar (Flat Surfaces):** Tidak ada gradien glossy modern yang berlebihan pada panel utama; antarmuka menggunakan blok warna tegas.
- **Border Tebal Tegas:** Border 2px solid (`border: 2px solid var(--color-pixel-border)`) dengan sudut tajam atau bevel kecil 2px-4px (tanpa radius bulat ekstrem modern).
- **Hard Drop Shadows (Tanpa Blur):** Efek kedalaman dicapai dengan bayangan kaku berjarak bilangan bulat tanpa blur (`box-shadow: 3px 3px 0px #000000` atau `2px 2px 0px #11141c`).
- **Skala Bilangan Bulat (Crisp Integer Scaling):** Semua render sprite pixel dan canvas wajib menggunakan `image-rendering: pixelated` (atau `-moz-crisp-edges`) agar tidak buram saat di-zoom.
- **Aksesibilitas (WCAG AA Baseline):** Rasio kontras teks utama terhadap latar belakang minimal 4.5:1. Indikator status tidak boleh hanya bergantung pada warna (wajib menyertakan label teks dan ikon/simbol).
- **Animasi Diskrit 2-Frame:** Efek idle NPC, api dungeon, atau indikator quest menggunakan animasi 2 frame langkah diskrit (bukan easing kontinu). Wajib mati otomatis bila browser mengaktifkan `@media (prefers-reduced-motion: reduce)`.

---

## 2. PALET WARNA RESMI (16-COLOR PIXEL PALETTE)

Palet warna dibatasi pada kumpulan nilai heksadesimal berikut untuk menjaga keselarasan atmosfer retro:

| Kategori | Nama Token | Kode HEX | Karakter & Kegunaan |
|---|---|---|---|
| **Latar & Panel** | `--pixel-bg-dark` | `#0f121a` | Latar belakang dunia utama & kanvas game |
| | `--pixel-panel-surface` | `#1a1f2c` | Permukaan panel karakter, quest, & dialog |
| | `--pixel-panel-accent` | `#252c3d` | Kontainer sekunder, slot item, & header tab |
| | `--pixel-border` | `#080a0f` | Border pembungkus panel & bingkai kaku 2px |
| **Dunia (Worlds)** | `--world-html-orange` | `#f25c2a` | HTML Dungeon — bata api, pondasi, struktur |
| | `--world-css-emerald` | `#10b981` | CSS Forest — kanopi hutan, dedaunan, tata letak |
| | `--world-js-amber` | `#facc15` | JavaScript Castle — petir kastil, energi logika |
| **Status Pemain** | `--stat-xp-purple` | `#a855f7` | Bar XP (Experience Points) & kenaikan level |
| | `--stat-ap-cyan` | `#38bdf8` | Bar AP (Action Points / Stamina Petunjuk) |
| | `--stat-coin-gold` | `#fbbf24` | Koin emas ganjaran penyelesaian stage |
| **Feedback UI** | `--feedback-success` | `#34d399` | Tes lulus / quest selesai |
| | `--feedback-danger` | `#f87171` | Tes gagal / sintaks error / peringatan |
| | `--feedback-info` | `#60a5fa` | Petunjuk / pesan sistem netral |
| **Teks & Kontras** | `--pixel-text-primary` | `#f8fafc` | Teks judul & isi materi utama (kontras > 12:1) |
| | `--pixel-text-muted` | `#94a3b8` | Subtext, label pelengkap, petunjuk tombol |
| | `--pixel-text-disabled`| `#475569` | Slot terkunci atau aksi belum tersedia |

---

## 3. SISTEM TIPOGRAFI

Untuk menjaga keterbacaan materi panjang sekaligus mempertahankan nuansa game pixel, JCHRIMBA menerapkan aturan hibrida:

1. **Pixel Font (Headings & Badges Pendek):**
   - Font: `Press Start 2P` / `Silkscreen` (dihosting sendiri dari domain lokal di `/fonts/`, tanpa ketergantungan Google Fonts CDN eksternal).
   - Penggunaan: Judul dunia, nama karakter, label Level, angka XP/Koin, tombol aksi (`PixelButton`), dan nama quest pendek.
   - Ukuran: Skala kelipatan bilangan bulat (10px, 12px, 14px, 16px). Dilarang teks materi paragraf panjang memakai pixel font karena melelahkan mata pembaca.
2. **Body Text Sans-Serif (Materi Pelajaran & Dialog Panjang):**
   - Font: `Plus Jakarta Sans`, `Inter`, atau system-ui sans-serif yang bersih.
   - Ukuran: 14px – 16px dengan line-height 1.6 untuk kenyamanan belajar materi teknis.
3. **Monospace Font (Editor Kode & Console):**
   - Font: `JetBrains Mono`, `Fira Code`, atau monospace sistem.
   - Ukuran: 13px – 14.5px pada CodeMirror 6 dan panel virtual console.

---

## 4. ATURAN SPRITE PIXEL ORISINAL (PIXEL MAP ARRAY)

Aset sprite karakter, musuh, NPC, dan ikon **BUKAN file gambar bajakan dari game lain**. Semua sprite dirancang orisinal menggunakan pemetaan matriks string (array of strings) yang dirender ke elemen SVG `<rect>` atau Canvas:

### Format Definisi Sprite
```typescript
export interface PixelSpriteDefinition {
  width: number;
  height: number;
  palette: Record<string, string>; // misal: { "X": "#000000", "A": "#f25c2a", ".": "transparent" }
  frame1: string[];
  frame2?: string[]; // Frame kedua untuk animasi 2-step idle
}
```

### Karakteristik Sprite
- **Grid Standar:** Matriks 16×16 atau 24×24 pixel untuk ikon & karakter; 32×32 untuk NPC utama & boss.
- **Animasi 2-Frame:** Berkedip atau berdenyut sederhana setiap 500ms.
- **Rendering:** SVG bermotif kisi `<rect x="..." y="..." width="1" height="1" fill="..." />` dengan atribut `shape-rendering="crispEdges"`, diskalakan dengan CSS integer factor (`transform: scale(2)` atau `scale(3)`).

---

## 5. TATA LETAK LOBI BELAJAR (SESUAI GAMBAR REFERENSI)

Mengacu pada arsitektur tata letak lobi game:

### 5.1 Tata Letak Desktop (3 Kolom + Header + Footer NPC)

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ 1. MENU ATAS (TOP BAR): Logo Game | Selector Dunia | Status Koin & AP | Profil Akun     │
├───────────────────┬─────────────────────────────────────┬───────────────────────────────┤
│ 2. PANEL KARAKTER │ 3. DAFTAR QUEST (TENGAH)            │ 4. PANEL PROJEK GAME (KANAN)  │
│    (KIRI)         │                                     │                               │
│  - Avatar Pixel   │  - Peta Quest Dunia Aktif           │  - Boss Stage Project Preview │
│  - Level & Bar XP │  - Quest 1: Fondasi HTML (Aktif)    │  - Miniatur Rumah/Game Canvas │
│  - Bar AP Stamina │  - Quest 2: Penataan Teks           │  - Persentase Perakitan (20%) │
│  - Stat Karakter  │  - Quest 3: Pintu Tautan (Terkunci) │  - Tombol Buka Boss Stage     │
│  - Skill Icons    │                                     │                               │
├───────────────────┴─────────────────────────────────────┴───────────────────────────────┤
│ 5. NPC PEMANDU BAWAH (DIALOG BOX): Potret NPC 2-frame + Narasi Misi + Tombol Bantuan    │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Tata Letak Mobile (< 768px)
- **Header Kompak:** Status ringkas koin & XP di atas.
- **Konten Bersekat Tab / Stack:** Pengguna berpindah antara tab `👤 Karakter`, `📜 Quest`, dan `🏰 Boss Project`.
- **Halaman Stage Mobile:** Toggle atas kaku antara `[ 📝 Editor ]` dan `[ 👁️ Preview ]`.
- **Navigasi Bawah (Bottom Bar):** Berpindah cepat antara Lobi Belajar, Editor, dan Inventori.

---

## 6. KATALOG KOMPONEN PIXEL REUSABLE

1. **`PixelPanel`:** Wadah kotak datar berlapis border 2px solid hitam, inset border 1px warna aksen, dan hard shadow 3px 3px.
2. **`PixelButton`:** Tombol arcade dengan border tebal, efek tekan kaku (`transform: translate(2px, 2px)` dan shadow berkurang saat active), varian `primary`, `secondary`, `success`, `danger`.
3. **`StatBar`:** Bilah status pixel bersegmen untuk XP dan AP, lengkap dengan angka numerik (misal: `XP: 140/200`) dan tooltip penjelasan.
4. **`QuestCard`:** Kartu misi bertingkat (Status: *Tersedia*, *Aktif*, *Selesai*, *Terkunci*) dengan ikon mini dunia dan ganjaran koin/XP.
5. **`SkillIcon`:** Slot kotak 32×32 pixel penampung emblem skill web semantik yang terbuka seiring kenaikan level.
6. **`DialogBox` (NPC):** Kotak dialog teks pemandu dengan potret wajah NPC beranimasi 2 frame di kiri dan teks instruksi bertahap di kanan.
7. **`Sprite`:** Komponen renderer SVG pixel map otomatis berbasis colormap dan frame timer.
8. **`Tab`:** Tab bernuansa arcade untuk memisahkan file `HTML`, `CSS`, dan `JS` di editor.
9. **`Toast`:** Notifikasi pop-up pixel yang muncul di pojok kanan atas saat ganjaran XP/koin berhasil didapat atau ketika quest selesai.

