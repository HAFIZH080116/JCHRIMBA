import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter });

// ─────────────────────────────────────────────────────────────────────────────
// Helper
// ─────────────────────────────────────────────────────────────────────────────
async function upsertCourse(data: {
  slug: string; title: string; description: string;
  level?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"; order: number;
}) {
  return db.course.upsert({
    where: { slug: data.slug }, update: {},
    create: { ...data, level: data.level ?? "BEGINNER", published: true },
  });
}

async function upsertModule(data: {
  slug: string; courseId: string; title: string; description?: string; order: number;
}) {
  return db.module.upsert({
    where: { slug: data.slug }, update: {}, create: data,
  });
}

async function upsertLesson(data: {
  slug: string; moduleId: string; title: string; objective: string;
  content: string; codeExample?: string; starterCode?: string;
  youtubeId?: string; order: number;
}) {
  return db.lesson.upsert({
    where: { slug: data.slug }, update: {},
    create: { ...data, version: "1.0.0", published: true },
  });
}

async function upsertExercise(data: {
  slug: string; lessonId: string; title: string; instructions: string;
  starterCode?: string; type?: "HTML" | "CSS" | "JS" | "MULTI"; order: number;
}) {
  return db.exercise.upsert({
    where: { slug: data.slug }, update: {},
    create: { ...data, type: data.type ?? "HTML", maxCodeBytes: 10240 },
  });
}

async function upsertTest(data: {
  exerciseId: string; slug: string; description: string;
  checkType: "ELEMENT_EXISTS" | "ELEMENT_TEXT" | "ATTRIBUTE_VALUE" | "ELEMENT_COUNT" | "CSS_PROPERTY" | "AST_VARIABLE_DECLARED" | "AST_FUNCTION_DECLARED";
  checkConfig: object; order: number;
}) {
  return db.exerciseTest.upsert({
    where: { exerciseId_slug: { exerciseId: data.exerciseId, slug: data.slug } },
    update: {}, create: data,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🌱 Starting full seed...\n");

  // ══════════════════════════════════════════════════════════════════════════
  // COURSE 1: HTML DASAR
  // ══════════════════════════════════════════════════════════════════════════
  const htmlCourse = await upsertCourse({
    slug: "html-dasar",
    title: "HTML Dasar",
    description: "Pelajari fondasi pembuatan halaman web dengan HTML dari nol. Mulai dari struktur dokumen, teks, tautan, gambar, hingga form.",
    order: 1,
  });

  // ── Bab 1: Struktur Dokumen ──────────────────────────────────────────────
  const htmlMod1 = await upsertModule({ slug: "html-bab-1-struktur-dokumen", courseId: htmlCourse.id, title: "Bab 1: Struktur Dokumen", description: "Memahami komponen dasar dokumen HTML.", order: 1 });

  const l_apa_html = await upsertLesson({
    slug: "apa-itu-html", moduleId: htmlMod1.id, title: "Apa Itu HTML?", order: 1,
    objective: "Memahami apa itu HTML, peran file .html, dan struktur dokumen HTML paling dasar.",
    content: `HTML adalah singkatan dari **HyperText Markup Language**. HTML adalah bahasa yang digunakan untuk membuat struktur halaman web — seperti kerangka bangunan.

## Apa Itu Tag?

HTML bekerja dengan menggunakan **tag**. Tag adalah tanda yang ditulis di dalam tanda \`<\` dan \`>\`. Contoh:

\`\`\`html
<h1>Ini adalah judul</h1>
\`\`\`

Tag biasanya memiliki **pembuka** (\`<h1>\`) dan **penutup** (\`</h1>\`). Konten ditulis di antara keduanya.

## Struktur Dasar Dokumen HTML

\`\`\`html
<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Judul Halaman</title>
  </head>
  <body>
    <!-- Konten halaman ada di sini -->
  </body>
</html>
\`\`\`

- \`<!DOCTYPE html>\`: memberi tahu browser bahwa ini HTML5
- \`<head>\`: berisi metadata (tidak tampil di halaman)
- \`<body>\`: berisi konten yang tampil di halaman`,
    codeExample: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Halaman Pertama</title>
  </head>
  <body>
    <h1>Halo, Dunia!</h1>
    <p>Ini adalah halaman HTML pertamaku.</p>
  </body>
</html>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Latihan</title>
  </head>
  <body>
    <!-- Tulis kode HTML kamu di sini -->
  </body>
</html>`,
  });

  const l_struktur = await upsertLesson({
    slug: "struktur-dasar-html", moduleId: htmlMod1.id, title: "Struktur Dasar Dokumen HTML", order: 2,
    objective: "Memahami setiap bagian dokumen HTML dan fungsinya masing-masing.",
    content: `Setiap dokumen HTML yang valid memiliki struktur wajib.

## DOCTYPE

\`<!DOCTYPE html>\` harus selalu menjadi baris pertama. Tag ini memberi tahu browser bahwa dokumen ini menggunakan **HTML5** — standar HTML terbaru.

## Elemen \`<html>\`

Semua konten HTML dibungkus di dalam tag \`<html>\`. Atribut \`lang="id"\` memberitahu browser bahwa bahasa halaman ini adalah Indonesia.

## Elemen \`<head>\`

Bagian \`<head>\` berisi informasi tentang halaman yang **tidak ditampilkan** secara langsung:
- \`<meta charset="UTF-8">\` — mendukung karakter Indonesia
- \`<meta name="viewport">\` — penting untuk tampilan di HP
- \`<title>\` — judul yang tampil di tab browser

## Elemen \`<body>\`

Semua konten yang **tampil di halaman** ditulis di dalam \`<body>\`.`,
    codeExample: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Judul di Tab Browser</title>
  </head>
  <body>
    <h1>Ini tampil di halaman</h1>
    <p>Semua konten ada di sini.</p>
  </body>
</html>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title></title>
  </head>
  <body>
    
  </body>
</html>`,
  });

  // ── Bab 2: Teks & Heading ────────────────────────────────────────────────
  const htmlMod2 = await upsertModule({ slug: "html-bab-2-teks-dan-heading", courseId: htmlCourse.id, title: "Bab 2: Teks dan Heading", description: "Mengatur teks dan judul di halaman web.", order: 2 });

  const l_heading = await upsertLesson({
    slug: "heading-html", moduleId: htmlMod2.id, title: "Heading — Judul di Halaman Web", order: 1,
    objective: "Menggunakan tag heading h1 hingga h6 untuk membuat hierarki judul yang baik.",
    content: `Heading adalah judul atau subjudul di halaman web. HTML menyediakan 6 tingkatan heading, dari \`<h1>\` (terbesar) hingga \`<h6>\` (terkecil).

## Aturan Penggunaan Heading

- Gunakan **hanya satu \`<h1>\`** per halaman — ini adalah judul utama
- \`<h2>\` untuk sub-bagian utama
- \`<h3>\` untuk sub-bagian dari \`<h2>\`

Heading bukan hanya soal ukuran teks. Heading membantu **screen reader** dan **mesin pencari** memahami struktur kontenmu.`,
    codeExample: `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="UTF-8" /><title>Heading</title></head>
  <body>
    <h1>Judul Utama (h1)</h1>
    <h2>Sub-judul (h2)</h2>
    <h3>Sub-sub-judul (h3)</h3>
  </body>
</html>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="UTF-8" /><title>Latihan Heading</title></head>
  <body>
    <!-- Buat h1, h2, dan h3 untuk artikel tentang teknologi -->
  </body>
</html>`,
  });

  await upsertLesson({
    slug: "paragraf-dan-teks-html", moduleId: htmlMod2.id, title: "Paragraf dan Format Teks", order: 2,
    objective: "Membuat paragraf dan memformat teks menggunakan tag strong, em, dan lainnya.",
    content: `## Paragraf

Tag \`<p>\` digunakan untuk membuat paragraf. Setiap \`<p>\` otomatis mendapat jarak atas dan bawah.

\`\`\`html
<p>Ini adalah paragraf pertama.</p>
<p>Ini adalah paragraf kedua.</p>
\`\`\`

## Format Teks

| Tag | Fungsi | Contoh |
|-----|--------|--------|
| \`<strong>\` | Teks tebal (penting) | **teks tebal** |
| \`<em>\` | Teks miring (penekanan) | *teks miring* |
| \`<br>\` | Baris baru | |
| \`<mark>\` | Teks disorot | |

## Perbedaan \`<b>\` vs \`<strong>\`

- \`<b>\` — hanya visual (tebal), tanpa makna semantik
- \`<strong>\` — menandakan teks **penting**, dibaca berbeda oleh screen reader`,
    codeExample: `<body>
  <h1>Tips Belajar Coding</h1>
  <p>Belajar coding membutuhkan <strong>konsistensi</strong> dan <em>kesabaran</em>.</p>
  <p>Mulai dari yang <mark>kecil</mark>, lakukan setiap hari.</p>
</body>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="UTF-8" /><title>Format Teks</title></head>
  <body>
    <!-- Buat paragraf dengan kata tebal dan miring di dalamnya -->
  </body>
</html>`,
  });

  // ── Bab 3: Tautan & Gambar ───────────────────────────────────────────────
  const htmlMod3 = await upsertModule({ slug: "html-bab-3-tautan-gambar", courseId: htmlCourse.id, title: "Bab 3: Tautan dan Gambar", order: 3 });

  await upsertLesson({
    slug: "tautan-html", moduleId: htmlMod3.id, title: "Membuat Tautan (Link)", order: 1,
    objective: "Menggunakan tag <a> untuk membuat tautan ke halaman lain dan bagian dalam halaman.",
    content: `Tag \`<a>\` digunakan untuk membuat tautan. Atribut \`href\` berisi tujuan tautan.

## Tautan Eksternal

\`\`\`html
<a href="https://google.com">Buka Google</a>
\`\`\`

Tambahkan \`target="_blank"\` untuk membuka di tab baru:

\`\`\`html
<a href="https://google.com" target="_blank" rel="noopener">Google</a>
\`\`\`

> **Keamanan:** Selalu tambahkan \`rel="noopener"\` saat menggunakan \`target="_blank"\`.

## Tautan Internal (Halaman yang Sama)

\`\`\`html
<a href="#kontak">Ke Bagian Kontak</a>
...
<section id="kontak">...</section>
\`\`\``,
    codeExample: `<body>
  <nav>
    <a href="#tentang">Tentang</a> |
    <a href="#kontak">Kontak</a>
  </nav>
  <h2 id="tentang">Tentang Kami</h2>
  <p>Kami adalah...</p>
  <h2 id="kontak">Kontak</h2>
  <p>Email: <a href="mailto:hello@contoh.com">hello@contoh.com</a></p>
</body>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="UTF-8" /><title>Tautan</title></head>
  <body>
    <!-- Buat tautan ke https://example.com yang terbuka di tab baru -->
  </body>
</html>`,
  });

  await upsertLesson({
    slug: "gambar-html", moduleId: htmlMod3.id, title: "Menampilkan Gambar", order: 2,
    objective: "Menggunakan tag <img> untuk menampilkan gambar dengan atribut alt yang deskriptif.",
    content: `Tag \`<img>\` adalah **self-closing tag** — tidak memiliki tag penutup.

## Atribut Penting

- \`src\` — sumber gambar (URL atau path)
- \`alt\` — teks alternatif (**wajib** untuk aksesibilitas)
- \`width\` / \`height\` — ukuran gambar

\`\`\`html
<img src="foto-kucing.jpg" alt="Kucing oranye tidur di sofa" width="400" />
\`\`\`

## Mengapa \`alt\` Wajib?

- Ditampilkan jika gambar gagal dimuat
- Dibaca oleh screen reader untuk pengguna difabel
- Diindeks mesin pencari`,
    codeExample: `<body>
  <img
    src="https://placekitten.com/400/300"
    alt="Foto kucing lucu"
    width="400"
  />
  <p>Gambar kucing di atas diambil dari placekitten.com</p>
</body>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="UTF-8" /><title>Gambar</title></head>
  <body>
    <!-- Tampilkan gambar dari URL https://picsum.photos/300/200 dengan alt yang deskriptif -->
  </body>
</html>`,
  });

  console.log(`✅ HTML Dasar: ${3} modul, pelajaran selesai`);

  // ══════════════════════════════════════════════════════════════════════════
  // COURSE 2: CSS DASAR
  // ══════════════════════════════════════════════════════════════════════════
  const cssCourse = await upsertCourse({
    slug: "css-dasar",
    title: "CSS Dasar",
    description: "Beri tampilan menarik pada halaman HTML-mu. Pelajari selector, warna, tipografi, box model, dan layout flexbox.",
    order: 2,
  });

  const cssMod1 = await upsertModule({ slug: "css-bab-1-pengenalan", courseId: cssCourse.id, title: "Bab 1: Pengenalan CSS", order: 1 });
  const cssMod2 = await upsertModule({ slug: "css-bab-2-box-model", courseId: cssCourse.id, title: "Bab 2: Box Model", order: 2 });
  const cssMod3 = await upsertModule({ slug: "css-bab-3-flexbox", courseId: cssCourse.id, title: "Bab 3: Flexbox", order: 3 });

  await upsertLesson({
    slug: "apa-itu-css", moduleId: cssMod1.id, title: "Apa Itu CSS?", order: 1,
    objective: "Memahami apa itu CSS, cara menghubungkannya dengan HTML, dan sintaks dasarnya.",
    content: `CSS adalah singkatan dari **Cascading Style Sheets**. CSS digunakan untuk mengatur tampilan — warna, ukuran, jarak, font, dan posisi elemen HTML.

## Cara Menghubungkan CSS

### 1. External CSS (Paling Direkomendasikan)

\`\`\`html
<head>
  <link rel="stylesheet" href="style.css" />
</head>
\`\`\`

### 2. Internal CSS

\`\`\`html
<head>
  <style>
    h1 { color: blue; }
  </style>
</head>
\`\`\`

## Sintaks CSS

\`\`\`css
selector {
  properti: nilai;
}
\`\`\`

Contoh:

\`\`\`css
h1 {
  color: tomato;
  font-size: 32px;
}
\`\`\`

- **selector**: elemen yang ingin diubah tampilannya (\`h1\`, \`p\`, dll)
- **properti**: apa yang ingin diubah (\`color\`, \`font-size\`, dll)
- **nilai**: nilai untuk properti tersebut`,
    codeExample: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>CSS Pertamaku</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f0f4f8; }
    h1 { color: #6c3fc8; text-align: center; }
    p { color: #444; line-height: 1.6; }
  </style>
</head>
<body>
  <h1>Halo dari CSS! 🎨</h1>
  <p>Teks ini diberi gaya dengan CSS.</p>
</body>
</html>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Latihan CSS</title>
  <style>
    /* Tulis CSS kamu di sini */
  </style>
</head>
<body>
  <h1>Judul Halaman</h1>
  <p>Ini adalah paragraf.</p>
</body>
</html>`,
  });

  await upsertLesson({
    slug: "css-selector-dasar", moduleId: cssMod1.id, title: "Selector CSS", order: 2,
    objective: "Menggunakan selector elemen, class, dan ID untuk menarget elemen HTML.",
    content: `Selector adalah cara CSS untuk memilih elemen mana yang akan diberi gaya.

## Selector Elemen

Menarget semua elemen dengan tag tertentu:

\`\`\`css
p { color: gray; }      /* Semua <p> */
h1 { font-size: 2rem; } /* Semua <h1> */
\`\`\`

## Selector Class

Diawali titik \`.\`, menarget elemen dengan atribut \`class\` tertentu:

\`\`\`css
.tombol-utama { background: blue; color: white; }
\`\`\`

\`\`\`html
<button class="tombol-utama">Klik Saya</button>
\`\`\`

## Selector ID

Diawali tanda pagar \`#\`, menarget **satu elemen unik**:

\`\`\`css
#judul-halaman { font-size: 3rem; }
\`\`\`

\`\`\`html
<h1 id="judul-halaman">Judul Besar</h1>
\`\`\`

## Urutan Prioritas (Specificity)

ID > Class > Elemen`,
    codeExample: `<style>
  p { color: #555; }
  .penting { color: crimson; font-weight: bold; }
  #pesan-khusus { background: lightyellow; padding: 1rem; border-radius: 8px; }
</style>
<p>Paragraf biasa.</p>
<p class="penting">Paragraf penting!</p>
<p id="pesan-khusus" class="penting">Pesan sangat khusus.</p>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" /><title>Selector</title>
  <style>
    /* 1. Buat semua <p> berwarna abu-abu */
    /* 2. Buat class .highlight dengan background kuning */
    /* 3. Buat ID #unik dengan border merah */
  </style>
</head>
<body>
  <p>Paragraf biasa</p>
  <p class="highlight">Paragraf highlight</p>
  <p id="unik">Paragraf unik</p>
</body>
</html>`,
  });

  await upsertLesson({
    slug: "css-box-model", moduleId: cssMod2.id, title: "Box Model", order: 1,
    objective: "Memahami konsep box model CSS: content, padding, border, dan margin.",
    content: `Setiap elemen HTML adalah sebuah **kotak** (box). Box model mendeskripsikan bagaimana kotak itu tersusun.

## Komponen Box Model

\`\`\`
┌─────────────────────────────┐
│           MARGIN            │
│  ┌───────────────────────┐  │
│  │        BORDER         │  │
│  │  ┌─────────────────┐  │  │
│  │  │     PADDING     │  │  │
│  │  │  ┌───────────┐  │  │  │
│  │  │  │  CONTENT  │  │  │  │
│  │  │  └───────────┘  │  │  │
│  │  └─────────────────┘  │  │
│  └───────────────────────┘  │
└─────────────────────────────┘
\`\`\`

- **content**: area konten (teks, gambar)
- **padding**: jarak antara konten dan border
- **border**: garis tepi elemen
- **margin**: jarak antara elemen ini dan elemen lain

## box-sizing: border-box

Secara default, \`width\` hanya menghitung area konten. Dengan \`border-box\`, \`width\` sudah termasuk padding dan border:

\`\`\`css
* { box-sizing: border-box; } /* Best practice! */
\`\`\``,
    codeExample: `<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  .kotak {
    width: 200px;
    padding: 20px;
    border: 4px solid #6c3fc8;
    margin: 16px auto;
    background: #f0e6ff;
    text-align: center;
    border-radius: 8px;
  }
</style>
<div class="kotak">Content di sini</div>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" /><title>Box Model</title>
  <style>
    * { box-sizing: border-box; }
    /* Buat .kartu dengan: width 250px, padding 24px, border solid, margin auto */
  </style>
</head>
<body>
  <div class="kartu">Ini kartu saya</div>
</body>
</html>`,
  });

  await upsertLesson({
    slug: "css-flexbox-dasar", moduleId: cssMod3.id, title: "Flexbox — Layout Fleksibel", order: 1,
    objective: "Menggunakan Flexbox untuk membuat layout baris dan kolom secara fleksibel.",
    content: `**Flexbox** adalah sistem layout CSS yang membuat penempatan elemen menjadi jauh lebih mudah.

## Mengaktifkan Flexbox

\`\`\`css
.container {
  display: flex;
}
\`\`\`

Elemen di dalam \`.container\` disebut **flex items**.

## Properti Utama pada Container

\`\`\`css
.container {
  display: flex;
  flex-direction: row;      /* row (default) | column */
  justify-content: center;  /* posisi di sumbu utama */
  align-items: center;      /* posisi di sumbu silang */
  gap: 16px;                /* jarak antar item */
}
\`\`\`

## justify-content

| Nilai | Efek |
|-------|------|
| \`flex-start\` | Kiri (default) |
| \`center\` | Tengah |
| \`flex-end\` | Kanan |
| \`space-between\` | Jarak merata, tanpa sisi |
| \`space-around\` | Jarak merata, dengan sisi |`,
    codeExample: `<style>
  .nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 24px;
    background: #1a1a2e;
    color: white;
  }
  .nav-links { display: flex; gap: 24px; list-style: none; }
  .nav-links a { color: white; text-decoration: none; }
</style>
<nav class="nav">
  <strong>LOGO</strong>
  <ul class="nav-links">
    <li><a href="#">Beranda</a></li>
    <li><a href="#">Kursus</a></li>
  </ul>
</nav>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" /><title>Flexbox</title>
  <style>
    * { box-sizing: border-box; }
    /* Buat .container flex dengan 3 kotak sejajar di tengah */
    .container { }
    .kotak { width: 100px; height: 100px; background: #6c3fc8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="kotak"></div>
    <div class="kotak"></div>
    <div class="kotak"></div>
  </div>
</body>
</html>`,
  });

  console.log(`✅ CSS Dasar: 3 modul, pelajaran selesai`);

  // ══════════════════════════════════════════════════════════════════════════
  // COURSE 3: JAVASCRIPT DASAR
  // ══════════════════════════════════════════════════════════════════════════
  const jsCourse = await upsertCourse({
    slug: "javascript-dasar",
    title: "JavaScript Dasar",
    description: "Tambahkan interaktivitas ke halaman web. Pelajari variabel, kondisi, perulangan, fungsi, dan manipulasi DOM.",
    order: 3,
  });

  const jsMod1 = await upsertModule({ slug: "js-bab-1-dasar", courseId: jsCourse.id, title: "Bab 1: Dasar-dasar JavaScript", order: 1 });
  const jsMod2 = await upsertModule({ slug: "js-bab-2-kontrol", courseId: jsCourse.id, title: "Bab 2: Kontrol Alur", order: 2 });
  const jsMod3 = await upsertModule({ slug: "js-bab-3-dom", courseId: jsCourse.id, title: "Bab 3: Manipulasi DOM", order: 3 });

  await upsertLesson({
    slug: "js-variabel", moduleId: jsMod1.id, title: "Variabel dan Tipe Data", order: 1,
    objective: "Mendeklarasikan variabel dengan const/let dan memahami tipe data string, number, dan boolean.",
    content: `Variabel adalah wadah untuk menyimpan data.

## const vs let

\`\`\`javascript
const nama = "Budi";      // Tidak bisa diubah
let umur = 20;            // Bisa diubah
umur = 21;                // ✓ Valid
\`\`\`

> **Aturan:** Gunakan \`const\` sebagai default. Gunakan \`let\` hanya jika nilai perlu diubah. Hindari \`var\`.

## Tipe Data Dasar

\`\`\`javascript
const teks = "Halo";          // String
const angka = 42;             // Number
const hargaDesimal = 9.99;    // Number (desimal)
const aktif = true;           // Boolean
const belumAda = null;        // Null (sengaja kosong)
let belumDiisi;               // Undefined (belum diisi)
\`\`\`

## Template Literal

Cara mudah menggabungkan variabel dengan teks:

\`\`\`javascript
const nama = "Ani";
const sapa = \`Halo, \${nama}! Selamat datang.\`;
console.log(sapa); // Halo, Ani! Selamat datang.
\`\`\``,
    codeExample: `// Coba jalankan kode ini dan lihat di console browser
const nama = "JCHRIMBA";
const versi = 1;
const aktif = true;

console.log(\`Platform: \${nama}\`);
console.log(\`Versi: \${versi}\`);
console.log(\`Aktif: \${aktif}\`);
console.log(typeof nama);   // "string"
console.log(typeof versi);  // "number"`,
    starterCode: `// Deklarasikan variabel berikut:
// - nama: string (nama kamu)
// - tahun: number (tahun lahir)
// - sudahBelajarJS: boolean

// Lalu tampilkan semuanya dengan console.log()`,
  });

  await upsertLesson({
    slug: "js-fungsi", moduleId: jsMod1.id, title: "Fungsi (Function)", order: 2,
    objective: "Membuat dan memanggil fungsi, memahami parameter dan return value.",
    content: `Fungsi adalah blok kode yang bisa dipanggil berulang kali.

## Deklarasi Fungsi

\`\`\`javascript
function sapa(nama) {
  return \`Halo, \${nama}!\`;
}

const hasil = sapa("Budi");
console.log(hasil); // Halo, Budi!
\`\`\`

## Arrow Function (Modern)

\`\`\`javascript
const sapa = (nama) => \`Halo, \${nama}!\`;
const tambah = (a, b) => a + b;
\`\`\`

## Parameter dan Default Value

\`\`\`javascript
function perkenalan(nama, kota = "Jakarta") {
  return \`Saya \${nama} dari \${kota}\`;
}

console.log(perkenalan("Ani"));           // Saya Ani dari Jakarta
console.log(perkenalan("Budi", "Medan")); // Saya Budi dari Medan
\`\`\``,
    codeExample: `function hitungLuas(panjang, lebar) {
  return panjang * lebar;
}

const luasPersegi = hitungLuas(5, 3);
console.log(\`Luas: \${luasPersegi} cm²\`); // Luas: 15 cm²

// Arrow function
const kuadrat = (n) => n * n;
console.log(kuadrat(7)); // 49`,
    starterCode: `// Buat fungsi bernama 'salam' yang menerima parameter 'nama'
// dan mengembalikan string "Halo, [nama]! Semangat belajar."

// Lalu panggil fungsi tersebut dan tampilkan hasilnya dengan console.log()`,
  });

  await upsertLesson({
    slug: "js-kondisi", moduleId: jsMod2.id, title: "Kondisi (if/else)", order: 1,
    objective: "Menggunakan if, else if, dan else untuk membuat percabangan logika.",
    content: `Kondisi memungkinkan program mengambil keputusan berdasarkan nilai yang ada.

## Sintaks if/else

\`\`\`javascript
const nilai = 75;

if (nilai >= 80) {
  console.log("Lulus dengan baik");
} else if (nilai >= 60) {
  console.log("Lulus");
} else {
  console.log("Perlu remedial");
}
\`\`\`

## Operator Perbandingan

| Operator | Arti |
|----------|------|
| \`===\` | Sama (nilai DAN tipe) |
| \`!==\` | Tidak sama |
| \`>\` | Lebih besar |
| \`<\` | Lebih kecil |
| \`>=\` | Lebih besar atau sama |

> Gunakan \`===\` (tiga sama dengan), bukan \`==\` (dua sama dengan).

## Ternary Operator

Untuk kondisi sederhana satu baris:

\`\`\`javascript
const status = umur >= 18 ? "dewasa" : "belum dewasa";
\`\`\``,
    codeExample: `const jam = new Date().getHours();
let salam;

if (jam < 12) {
  salam = "Selamat Pagi";
} else if (jam < 15) {
  salam = "Selamat Siang";
} else if (jam < 19) {
  salam = "Selamat Sore";
} else {
  salam = "Selamat Malam";
}

console.log(salam + "!");`,
    starterCode: `// Buat variabel 'suhu' (angka dalam Celcius)
// Jika suhu > 30: tampilkan "Panas!"
// Jika suhu antara 20-30: tampilkan "Nyaman"
// Jika suhu < 20: tampilkan "Dingin!"`,
  });

  await upsertLesson({
    slug: "js-dom-dasar", moduleId: jsMod3.id, title: "Manipulasi DOM Dasar", order: 1,
    objective: "Menggunakan document.querySelector untuk memilih elemen dan mengubah teksnya.",
    content: `DOM (Document Object Model) adalah representasi HTML sebagai objek JavaScript. Dengan DOM kita bisa mengubah halaman secara dinamis.

## Memilih Elemen

\`\`\`javascript
// Pilih satu elemen (CSS selector)
const judul = document.querySelector("h1");
const tombol = document.querySelector("#tombol-kirim");
const pertama = document.querySelector(".kartu");
\`\`\`

## Mengubah Konten

\`\`\`javascript
judul.textContent = "Judul Baru!";  // Ubah teks (aman)
judul.innerHTML = "<em>Miring</em>"; // Ubah HTML (hati-hati)
\`\`\`

## Mengubah Gaya

\`\`\`javascript
judul.style.color = "purple";
judul.style.fontSize = "2rem";
\`\`\`

## Event Listener

\`\`\`javascript
const tombol = document.querySelector("#tombol");

tombol.addEventListener("click", function() {
  alert("Tombol diklik!");
});
\`\`\``,
    codeExample: `<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8" /><title>DOM</title></head>
<body>
  <h1 id="judul">Halo!</h1>
  <button id="tombol">Ubah Judul</button>

  <script>
    const judul = document.querySelector("#judul");
    const tombol = document.querySelector("#tombol");
    let hitungan = 0;

    tombol.addEventListener("click", function() {
      hitungan++;
      judul.textContent = \`Diklik \${hitungan} kali!\`;
      judul.style.color = hitungan % 2 === 0 ? "black" : "purple";
    });
  </script>
</body>
</html>`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8" /><title>DOM Latihan</title></head>
<body>
  <p id="pesan">Teks awal</p>
  <button id="ubah">Ubah Teks</button>

  <script>
    // Pilih elemen #pesan dan #ubah
    // Saat tombol diklik, ubah textContent #pesan menjadi "Berhasil diubah!"
  </script>
</body>
</html>`,
  });

  console.log(`✅ JavaScript Dasar: 3 modul, pelajaran selesai`);

  // ══════════════════════════════════════════════════════════════════════════
  // EXERCISES
  // ══════════════════════════════════════════════════════════════════════════
  const ex1 = await upsertExercise({
    slug: "buat-heading-pertama", lessonId: l_apa_html.id, order: 1,
    title: "Buat Heading Pertama",
    instructions: `Buat sebuah heading level 1 (\`<h1>\`) dengan teks **"Halo, Dunia!"** di dalam \`<body>\`.

Pastikan:
- Ada tag \`<h1>\` di dalam \`<body>\`
- Teks di dalam \`<h1>\` adalah \`Halo, Dunia!\``,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="UTF-8" /><title>Latihan</title></head>
  <body>
    <!-- Tulis kode kamu di sini -->
  </body>
</html>`,
  });
  await upsertTest({ exerciseId: ex1.id, slug: "h1-exists", description: 'Ada elemen `<h1>` di dalam dokumen', checkType: "ELEMENT_EXISTS", checkConfig: { selector: "h1" }, order: 1 });
  await upsertTest({ exerciseId: ex1.id, slug: "h1-text", description: 'Teks di dalam `<h1>` adalah "Halo, Dunia!"', checkType: "ELEMENT_TEXT", checkConfig: { selector: "h1", text: "Halo, Dunia!", exact: true }, order: 2 });

  const ex2 = await upsertExercise({
    slug: "lengkapi-struktur-html", lessonId: l_struktur.id, order: 1,
    title: "Lengkapi Struktur HTML",
    instructions: `Lengkapi struktur HTML berikut:

1. Tambahkan \`<title>\` dengan teks **"Halaman Pertamaku"**
2. Tambahkan \`<h1>\` di dalam body dengan teks apapun
3. Tambahkan \`<p>\` di dalam body dengan teks apapun`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <!-- Tambahkan title di sini -->
  </head>
  <body>
    <!-- Tambahkan h1 dan p di sini -->
  </body>
</html>`,
  });
  await upsertTest({ exerciseId: ex2.id, slug: "title-exists", description: 'Ada elemen `<title>` di dalam `<head>`', checkType: "ELEMENT_EXISTS", checkConfig: { selector: "title" }, order: 1 });
  await upsertTest({ exerciseId: ex2.id, slug: "h1-exists", description: 'Ada elemen `<h1>` di dalam `<body>`', checkType: "ELEMENT_EXISTS", checkConfig: { selector: "body h1" }, order: 2 });
  await upsertTest({ exerciseId: ex2.id, slug: "p-exists", description: 'Ada elemen `<p>` di dalam `<body>`', checkType: "ELEMENT_EXISTS", checkConfig: { selector: "body p" }, order: 3 });

  const ex3 = await upsertExercise({
    slug: "buat-tiga-heading", lessonId: l_heading.id, order: 1,
    title: "Hierarki Heading",
    instructions: `Buat hierarki heading yang benar:

1. Satu \`<h1>\` sebagai judul utama
2. Dua \`<h2>\` sebagai sub-judul
3. Satu \`<h3>\` sebagai sub-sub-judul`,
    starterCode: `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="UTF-8" /><title>Heading</title></head>
  <body>
    <!-- Buat hierarki heading di sini -->
  </body>
</html>`,
  });
  await upsertTest({ exerciseId: ex3.id, slug: "h1-count", description: 'Tepat satu elemen `<h1>`', checkType: "ELEMENT_COUNT", checkConfig: { selector: "h1", count: 1 }, order: 1 });
  await upsertTest({ exerciseId: ex3.id, slug: "h2-count", description: 'Tepat dua elemen `<h2>`', checkType: "ELEMENT_COUNT", checkConfig: { selector: "h2", count: 2 }, order: 2 });
  await upsertTest({ exerciseId: ex3.id, slug: "h3-exists", description: 'Ada minimal satu `<h3>`', checkType: "ELEMENT_EXISTS", checkConfig: { selector: "h3" }, order: 3 });

  console.log(`✅ Exercises dan tests selesai`);
  console.log("\n🎉 Full seed completed!");
}

main()
  .catch((e) => { console.error("❌ Seed failed:", e); process.exit(1); })
  .finally(async () => { await db.$disconnect(); });
