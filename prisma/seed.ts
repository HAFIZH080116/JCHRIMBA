import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Starting seed...");

  // ── COURSE: HTML Dasar ──────────────────────────────────────────────
  const htmlCourse = await db.course.upsert({
    where: { slug: "html-dasar" },
    update: {},
    create: {
      slug: "html-dasar",
      title: "HTML Dasar",
      description:
        "Pelajari fondasi pembuatan halaman web dengan HTML dari nol. Mulai dari struktur dokumen, teks, tautan, gambar, hingga form.",
      level: "BEGINNER",
      order: 1,
      published: true,
    },
  });

  // ── COURSE: CSS Dasar ───────────────────────────────────────────────
  const cssCourse = await db.course.upsert({
    where: { slug: "css-dasar" },
    update: {},
    create: {
      slug: "css-dasar",
      title: "CSS Dasar",
      description:
        "Beri tampilan menarik pada halaman HTML-mu. Pelajari selector, warna, tipografi, box model, dan layout flexbox.",
      level: "BEGINNER",
      order: 2,
      published: true,
    },
  });

  // ── COURSE: JavaScript Dasar ────────────────────────────────────────
  const jsCourse = await db.course.upsert({
    where: { slug: "javascript-dasar" },
    update: {},
    create: {
      slug: "javascript-dasar",
      title: "JavaScript Dasar",
      description:
        "Tambahkan interaktivitas ke halaman web. Pelajari variabel, kondisi, perulangan, fungsi, dan manipulasi DOM.",
      level: "BEGINNER",
      order: 3,
      published: true,
    },
  });

  console.log(
    `✓ Courses: ${htmlCourse.title}, ${cssCourse.title}, ${jsCourse.title}`
  );

  // ── MODULE: HTML - Bab 1 ────────────────────────────────────────────
  const htmlModule1 = await db.module.upsert({
    where: { slug: "html-bab-1-struktur-dokumen" },
    update: {},
    create: {
      slug: "html-bab-1-struktur-dokumen",
      courseId: htmlCourse.id,
      title: "Bab 1: Struktur Dokumen",
      description: "Memahami komponen dasar dokumen HTML.",
      order: 1,
    },
  });

  const htmlModule2 = await db.module.upsert({
    where: { slug: "html-bab-2-teks-dan-heading" },
    update: {},
    create: {
      slug: "html-bab-2-teks-dan-heading",
      courseId: htmlCourse.id,
      title: "Bab 2: Teks dan Heading",
      description: "Mengatur teks dan judul di halaman web.",
      order: 2,
    },
  });

  console.log(
    `✓ Modules: ${htmlModule1.title}, ${htmlModule2.title}`
  );

  // ── LESSON: Apa Itu HTML ────────────────────────────────────────────
  const lesson1 = await db.lesson.upsert({
    where: { slug: "apa-itu-html" },
    update: {},
    create: {
      slug: "apa-itu-html",
      moduleId: htmlModule1.id,
      title: "Apa Itu HTML?",
      objective:
        "Memahami apa itu HTML, peran file .html, dan struktur dokumen HTML paling dasar.",
      content: `HTML adalah singkatan dari **HyperText Markup Language**. HTML adalah bahasa yang digunakan untuk membuat struktur halaman web — seperti kerangka bangunan.

Setiap halaman web yang kamu buka di browser pasti memiliki HTML di baliknya.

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
      version: "1.0.0",
      order: 1,
      published: true,
    },
  });

  // ── LESSON: Struktur Dasar ──────────────────────────────────────────
  const lesson2 = await db.lesson.upsert({
    where: { slug: "struktur-dasar-html" },
    update: {},
    create: {
      slug: "struktur-dasar-html",
      moduleId: htmlModule1.id,
      title: "Struktur Dasar Dokumen HTML",
      objective:
        "Memahami setiap bagian dokumen HTML dan fungsinya masing-masing.",
      content: `Setiap dokumen HTML yang valid memiliki struktur wajib yang harus ada.

## DOCTYPE

\`<!DOCTYPE html>\` harus selalu menjadi baris pertama. Tag ini memberi tahu browser bahwa dokumen ini menggunakan HTML5 — standar HTML terbaru.

## Elemen \`<html>\`

Semua konten HTML dibungkus di dalam tag \`<html>\`. Atribut \`lang="id"\` memberitahu browser bahwa bahasa halaman ini adalah Indonesia.

## Elemen \`<head>\`

Bagian \`<head>\` berisi informasi tentang halaman yang **tidak ditampilkan** secara langsung:
- \`<meta charset="UTF-8">\` — mendukung karakter Indonesia (huruf ë, dll)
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
      version: "1.0.0",
      order: 2,
      published: true,
    },
  });

  // ── LESSON: Heading ─────────────────────────────────────────────────
  const lesson3 = await db.lesson.upsert({
    where: { slug: "heading-html" },
    update: {},
    create: {
      slug: "heading-html",
      moduleId: htmlModule2.id,
      title: "Heading — Judul di Halaman Web",
      objective:
        "Menggunakan tag heading h1 hingga h6 untuk membuat hierarki judul yang baik.",
      content: `Heading adalah judul atau subjudul di halaman web. HTML menyediakan 6 tingkatan heading, dari \`<h1>\` (terbesar/terpenting) hingga \`<h6>\` (terkecil).

## Aturan Penggunaan Heading

- Gunakan **hanya satu \`<h1>\`** per halaman — ini adalah judul utama
- \`<h2>\` untuk sub-bagian utama
- \`<h3>\` untuk sub-bagian dari \`<h2>\`
- Dan seterusnya...

Heading bukan hanya soal ukuran teks. Heading membantu **screen reader** dan **mesin pencari** memahami struktur kontenmu.

## Contoh Hierarki yang Baik

\`\`\`html
<h1>Resep Nasi Goreng</h1>
  <h2>Bahan-bahan</h2>
  <h2>Cara Memasak</h2>
    <h3>Langkah 1: Siapkan Bahan</h3>
    <h3>Langkah 2: Tumis Bumbu</h3>
  <h2>Tips dan Variasi</h2>
\`\`\``,
      codeExample: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Heading HTML</title>
  </head>
  <body>
    <h1>Judul Utama (h1)</h1>
    <h2>Sub-judul (h2)</h2>
    <h3>Sub-sub-judul (h3)</h3>
    <h4>Heading level 4</h4>
    <h5>Heading level 5</h5>
    <h6>Heading level 6</h6>
  </body>
</html>`,
      starterCode: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Latihan Heading</title>
  </head>
  <body>
    <!-- Buat heading untuk halaman blog tentang teknologi -->
    <!-- h1: Judul blog, h2: nama artikel, h3: sub-bagian -->
    
  </body>
</html>`,
      version: "1.0.0",
      order: 1,
      published: true,
    },
  });

  console.log(
    `✓ Lessons: ${lesson1.title}, ${lesson2.title}, ${lesson3.title}`
  );

  // ── EXERCISE: Buat Heading Pertama ──────────────────────────────────
  const exercise1 = await db.exercise.upsert({
    where: { slug: "buat-heading-pertama" },
    update: {},
    create: {
      slug: "buat-heading-pertama",
      lessonId: lesson1.id,
      title: "Buat Heading Pertama",
      instructions: `Buat sebuah heading level 1 (\`<h1>\`) dengan teks **"Halo, Dunia!"** di dalam \`<body>\`.

Pastikan:
- Ada tag \`<h1>\` di dalam \`<body>\`
- Teks di dalam \`<h1>\` adalah \`Halo, Dunia!\` (persis, termasuk tanda baca)`,
      starterCode: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Latihan</title>
  </head>
  <body>
    <!-- Tulis kode kamu di sini -->
    
  </body>
</html>`,
      type: "HTML",
      maxCodeBytes: 10240,
      order: 1,
    },
  });

  // ── EXERCISE TESTS ──────────────────────────────────────────────────
  await db.exerciseTest.upsert({
    where: { exerciseId_slug: { exerciseId: exercise1.id, slug: "h1-exists" } },
    update: {},
    create: {
      exerciseId: exercise1.id,
      slug: "h1-exists",
      description: "Ada elemen `<h1>` di dalam dokumen",
      checkType: "ELEMENT_EXISTS",
      checkConfig: { selector: "h1" },
      order: 1,
    },
  });

  await db.exerciseTest.upsert({
    where: { exerciseId_slug: { exerciseId: exercise1.id, slug: "h1-text" } },
    update: {},
    create: {
      exerciseId: exercise1.id,
      slug: "h1-text",
      description: 'Teks di dalam `<h1>` adalah "Halo, Dunia!"',
      checkType: "ELEMENT_TEXT",
      checkConfig: { selector: "h1", text: "Halo, Dunia!", exact: true },
      order: 2,
    },
  });

  console.log(`✓ Exercise: ${exercise1.title} (with 2 tests)`);
  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
