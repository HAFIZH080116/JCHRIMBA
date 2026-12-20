export type CheatsheetCategory = "HTML" | "CSS" | "JS";

export interface CheatsheetEntry {
  id: string;
  category: CheatsheetCategory;
  topic: string;
  title: string;
  summary: string;
  syntax: string;
  lessonHref: string;
  lessonLabel: string;
  labDemo: {
    html: string;
    css: string;
    js: string;
  };
}

export const CHEATSHEET_ENTRIES: CheatsheetEntry[] = [
  // ── HTML (8 entri) ───────────────────────────────────────────
  {
    id: "html-semantic-shell",
    category: "HTML",
    topic: "STRUKTUR SEMANTIK",
    title: "Kerangka Dokumen HTML5 & Landmark",
    summary:
      "Gunakan elemen bermakna (<header>, <main>, <nav>, <footer>) alih-alih <div> generik agar struktur dokumen dipahami mesin pencari dan pembaca layar.",
    syntax: `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Judul Halaman</title>
  </head>
  <body>
    <header><nav>...</nav></header>
    <main><h1>Konten Utama</h1></main>
    <footer>...</footer>
  </body>
</html>`,
    lessonHref: "/learn/html-dasar/struktur-dasar-html",
    lessonLabel: "Struktur Dasar HTML",
    labDemo: {
      html: `<header class="bar"><strong>JCHRIMBA</strong> · Navigasi Semantik</header>\n<main class="konten">\n  <h1>Landmark &lt;main&gt;</h1>\n  <p>Hanya ada satu elemen main aktif per dokumen HTML5.</p>\n</main>`,
      css: `body { font-family: system-ui, sans-serif; margin: 0; color: #0f172a; }\n.bar { padding: 12px 18px; background: #0f172a; color: #f8fafc; }\n.konten { padding: 20px 18px; }`,
      js: "",
    },
  },
  {
    id: "html-headings",
    category: "HTML",
    topic: "TIPOGRAFI & HIERARKI",
    title: "Tingkatan Judul Berurutan (<h1> – <h6>)",
    summary:
      "Gunakan satu <h1> sebagai judul utama halaman, lalu susun subjudul secara berurutan (<h2> → <h3>) tanpa melompati level demi aksesibilitas dan SEO.",
    syntax: `<h1>Panduan Belajar Web</h1>
<h2>1. Dasar HTML</h2>
<h3>Mengenal Elemen dan Tag</h3>
<p>Penjelasan singkat berada di bawah judul terkait.</p>`,
    lessonHref: "/learn/html-dasar/heading-html",
    lessonLabel: "Heading HTML",
    labDemo: {
      html: `<h1>Judul Utama (h1)</h1>\n<h2>Subjudul Bagian (h2)</h2>\n<h3>Sub-bagian (h3)</h3>\n<p>Gunakan ukuran teks CSS bila hanya ingin mengubah tampilan visual.</p>`,
      css: `body { font-family: system-ui, sans-serif; color: #0f172a; line-height: 1.5; }`,
      js: "",
    },
  },
  {
    id: "html-paragraphs-text",
    category: "HTML",
    topic: "FORMAT TEKS",
    title: "Paragraf & Penekanan Teks (<p>, <strong>, <em>)",
    summary:
      "Pakai <strong> untuk makna penting, <em> untuk penekanan bacaan, dan <code> untuk menampilkan potongan perintah atau nama tag.",
    syntax: `<p>
  Pelajari <strong>struktur semantik</strong> sebelum
  <em>menata warna</em> dengan properti <code>color</code>.
</p>`,
    lessonHref: "/learn/html-dasar/paragraf-dan-teks-html",
    lessonLabel: "Paragraf & Teks",
    labDemo: {
      html: `<p>Pelajari <strong>struktur semantik</strong> sebelum <em>menata tampilan</em> menggunakan tag <code>&lt;style&gt;</code>.</p>`,
      css: `body { font-family: system-ui, sans-serif; line-height: 1.7; }\ncode { background: #e2e8f0; padding: 2px 6px; border-radius: 4px; }`,
      js: "",
    },
  },
  {
    id: "html-links",
    category: "HTML",
    topic: "NAVIGASI",
    title: "Tautan Internal & Eksternal (<a href>)",
    summary:
      "Tulis teks tautan yang menjelaskan tujuan (hindari 'klik di sini'). Saat memakai target=\"_blank\", selalu tambahkan rel=\"noopener noreferrer\".",
    syntax: `<a href="/courses">Lihat Kurikulum</a>
<a href="https://developer.mozilla.org" target="_blank" rel="noopener noreferrer">
  Dokumentasi MDN
</a>`,
    lessonHref: "/learn/html-dasar/tautan-html",
    lessonLabel: "Tautan HTML",
    labDemo: {
      html: `<nav class="nav">\n  <a href="#bagian-a">Ke Bagian A</a>\n  <a href="https://developer.mozilla.org" target="_blank" rel="noopener noreferrer">Buka MDN</a>\n</nav>\n<section id="bagian-a" style="margin-top:24px;">\n  <strong>Bagian A tercapai!</strong>\n</section>`,
      css: `.nav { display: flex; gap: 12px; font-family: system-ui, sans-serif; }\na { color: #c2410c; font-weight: 600; }`,
      js: "",
    },
  },
  {
    id: "html-images-figure",
    category: "HTML",
    topic: "MEDIA & A11Y",
    title: "Gambar Aksesibel (<img>, alt, <figure>)",
    summary:
      "Selalu sertakan atribut alt yang menjelaskan isi gambar bagi pembaca layar atau saat gambar gagal dimuat, serta loading=\"lazy\" untuk performa.",
    syntax: `<figure>
  <img
    src="ilustrasi.jpg"
    alt="Diagram alur permintaan HTTP dari browser ke server"
    width="640"
    height="360"
    loading="lazy"
  />
  <figcaption>Alur dasar komunikasi web</figcaption>
</figure>`,
    lessonHref: "/learn/html-dasar/gambar-html",
    lessonLabel: "Gambar HTML",
    labDemo: {
      html: `<figure class="bingkai">\n  <svg width="260" height="120" viewBox="0 0 260 120" role="img" aria-label="Ilustrasi kartu web">\n    <rect width="260" height="120" rx="10" fill="#0f172a"/>\n    <text x="130" y="66" text-anchor="middle" fill="#f8fafc" font-family="system-ui" font-size="16" font-weight="700">HTML5 + alt</text>\n  </svg>\n  <figcaption>Contoh figur dengan keterangan semantik.</figcaption>\n</figure>`,
      css: `.bingkai { margin: 0; font-family: system-ui, sans-serif; }\nfigcaption { margin-top: 8px; font-size: 13px; color: #475569; }`,
      js: "",
    },
  },
  {
    id: "html-lists",
    category: "HTML",
    topic: "DAFTAR & URUTAN",
    title: "Daftar Tak Berurut & Berurut (<ul>, <ol>, <li>)",
    summary:
      "Gunakan <ul> untuk poin tanpa urutan tertentu (seperti daftar belanja atau menu), dan <ol> untuk langkah bertahap yang memiliki nomor urutan.",
    syntax: `<ul>
  <li>HTML Dasar</li>
  <li>CSS Dasar</li>
</ul>

<ol>
  <li>Tulis kode</li>
  <li>Lihat pratinjau</li>
</ol>`,
    lessonHref: "/learn/html-dasar/list-html-dasar",
    lessonLabel: "List HTML Dasar",
    labDemo: {
      html: `<div class="cols">\n  <div><h3>Menu (ul)</h3><ul><li>Beranda</li><li>Kursus</li><li>Kamus</li></ul></div>\n  <div><h3>Langkah (ol)</h3><ol><li>Baca materi</li><li>Coba kode</li><li>Uji jawaban</li></ol></div>\n</div>`,
      css: `.cols { display: flex; gap: 28px; font-family: system-ui, sans-serif; }`,
      js: "",
    },
  },
  {
    id: "html-accessible-form",
    category: "HTML",
    topic: "FORMULIR & A11Y",
    title: "Formulir Aksesibel (<form>, <label>, <input>)",
    summary:
      "Ikat setiap <input> dengan <label for=\"...\"> yang cocok dengan atribut id, serta tetapkan type dan required untuk validasi bawaan browser.",
    syntax: `<form id="form-daftar">
  <label for="email">Alamat Email</label>
  <input id="email" name="email" type="email" required />
  <button type="submit">Kirim</button>
</form>`,
    lessonHref: "/learn/html-dasar/formulir-html-dasar",
    lessonLabel: "Formulir Interaktif",
    labDemo: {
      html: `<form id="demo-form">\n  <label for="surel">Email Pelajar</label>\n  <input id="surel" type="email" placeholder="Masukkan email Anda" required />\n  <button type="submit">Validasi &amp; Kirim</button>\n</form>\n<p id="info"></p>`,
      css: `form { display: grid; gap: 8px; max-width: 300px; font-family: system-ui, sans-serif; }\ninput { padding: 8px 10px; border: 1px solid #94a3b8; border-radius: 6px; }\nbutton { padding: 9px; background: #f25c2a; color: #fff; border: 0; border-radius: 6px; font-weight: 600; cursor: pointer; }`,
      js: `document.querySelector("#demo-form").addEventListener("submit", (e) => {\n  e.preventDefault();\n  document.querySelector("#info").textContent = "Format email valid!";\n});`,
    },
  },
  {
    id: "html-data-table",
    category: "HTML",
    topic: "DATA TABULAR",
    title: "Tabel Data Terstruktur (<thead>, <tbody>, <th>)",
    summary:
      "Pisahkan baris kepala tabel di dalam <thead> menggunakan sel <th> dan isi baris data di dalam <tbody> menggunakan <td>.",
    syntax: `<table>
  <thead>
    <tr>
      <th scope="col">Modul</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>HTML5</td>
      <td>Lulus</td>
    </tr>
  </tbody>
</table>`,
    lessonHref: "/learn/html-dasar/tabel-html-dasar",
    lessonLabel: "Tabel Data HTML",
    labDemo: {
      html: `<table>\n  <thead>\n    <tr><th>Jalur</th><th>Tingkat</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>HTML Dasar</td><td>Pemula</td></tr>\n    <tr><td>Proyek Akhir</td><td>Menengah</td></tr>\n  </tbody>\n</table>`,
      css: `table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; }\nth, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }\nth { background: #f1f5f9; }`,
      js: "",
    },
  },

  // ── CSS (8 entri) ────────────────────────────────────────────
  {
    id: "css-selectors-specificity",
    category: "CSS",
    topic: "SELEKTOR DASAR",
    title: "Selektor Elemen, Class (.), ID (#), & Hover",
    summary:
      "Utamakan class (.) untuk styling agar mudah dipakai ulang. Gunakan pseudo-class :hover dan :focus-visible untuk umpan balik interaksi yang aksesibel.",
    syntax: `p { color: #334155; }
.tombol { background: #0f172a; color: #fff; }
.tombol:hover { background: #f25c2a; }
#judul-utama { font-size: 2rem; }`,
    lessonHref: "/learn/css-dasar/css-selector-dasar",
    lessonLabel: "Selektor CSS Dasar",
    labDemo: {
      html: `<h2 id="judul-utama">Selektor CSS</h2>\n<p>Arahkan kursor ke tombol di bawah:</p>\n<button class="tombol">Uji Efek Hover</button>`,
      css: `body { font-family: system-ui, sans-serif; }\n#judul-utama { color: #0f172a; margin-bottom: 6px; }\n.tombol { background: #0f172a; color: #fff; border: 0; padding: 10px 16px; border-radius: 6px; cursor: pointer; transition: background 0.15s; }\n.tombol:hover { background: #f25c2a; }`,
      js: "",
    },
  },
  {
    id: "css-box-model",
    category: "CSS",
    topic: "BOX MODEL",
    title: "Perhitungan Ukuran Presisi dengan border-box",
    summary:
      "Aktifkan box-sizing: border-box agar padding dan border dihitung di dalam width elemen, bukan menambah lebar keluar.",
    syntax: `*, *::before, *::after {
  box-sizing: border-box;
}

.kartu {
  max-width: 480px;
  padding: 20px;
  border: 1px solid #cbd5e1;
  margin: 0 auto;
}`,
    lessonHref: "/learn/css-dasar/css-box-model",
    lessonLabel: "CSS Box Model",
    labDemo: {
      html: `<div class="kartu">\n  <strong>Kartu border-box (max-width: 320px)</strong>\n  <p>Padding 20px tetap terjaga di dalam batas lebar kartu.</p>\n</div>`,
      css: `* { box-sizing: border-box; }\n.kartu { max-width: 320px; padding: 20px; border: 2px solid #f25c2a; border-radius: 8px; font-family: system-ui, sans-serif; }`,
      js: "",
    },
  },
  {
    id: "css-custom-properties",
    category: "CSS",
    topic: "VARIABEL & TEMA",
    title: "CSS Variables (:root & var()) untuk Tema Konsisten",
    summary:
      "Simpan warna, jarak, atau ukuran font di dalam variabel CSS pada :root sehingga satu perubahan langsung memperbarui seluruh komponen.",
    syntax: `:root {
  --warna-utama: #f25c2a;
  --warna-gelap: #0f172a;
}

.badge {
  background: var(--warna-utama);
  color: #ffffff;
}`,
    lessonHref: "/learn/css-dasar/apa-itu-css",
    lessonLabel: "Apa Itu CSS?",
    labDemo: {
      html: `<span class="badge">Variabel Aktif</span>\n<p class="teks">Ubah <code>--warna-utama</code> di panel CSS untuk mengganti tema instan.</p>`,
      css: `:root { --warna-utama: #f25c2a; --warna-gelap: #0f172a; }\nbody { font-family: system-ui, sans-serif; color: var(--warna-gelap); }\n.badge { display: inline-block; padding: 6px 12px; border-radius: 999px; background: var(--warna-utama); color: #fff; font-weight: 700; font-size: 13px; }`,
      js: "",
    },
  },
  {
    id: "css-flexbox-axis",
    category: "CSS",
    topic: "TATA LETAK FLEXBOX",
    title: "Perataan Sumbu Flexbox & Celah (gap)",
    summary:
      "Gunakan justify-content untuk sumbu utama, align-items untuk sumbu silang, gap untuk jarak antar-item, dan flex: 1 untuk mengisi sisa ruang.",
    syntax: `.baris {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.baris-input {
  flex: 1;
}`,
    lessonHref: "/learn/css-dasar/css-flexbox-dasar",
    lessonLabel: "Flexbox — Layout Fleksibel",
    labDemo: {
      html: `<nav class="baris">\n  <strong>STUDIO</strong>\n  <span class="isi">Menu Fleksibel (flex: 1)</span>\n  <button>Aksi</button>\n</nav>`,
      css: `.baris { display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: #0f172a; color: #fff; border-radius: 8px; font-family: system-ui, sans-serif; }\n.isi { flex: 1; color: #94a3b8; font-size: 14px; }\nbutton { background: #10b981; color: #052e16; border: 0; padding: 6px 12px; border-radius: 4px; font-weight: 700; }`,
      js: "",
    },
  },
  {
    id: "css-grid-responsive",
    category: "CSS",
    topic: "TATA LETAK GRID",
    title: "CSS Grid Otomatis (auto-fit & minmax)",
    summary:
      "Buat deretan kartu responsif tanpa banyak media query memakai repeat(auto-fit, minmax(160px, 1fr)) yang otomatis menyesuaikan jumlah kolom.",
    syntax: `.galeri {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}`,
    lessonHref: "/learn/css-dasar/css-responsif-dasar",
    lessonLabel: "Desain Responsif Dasar",
    labDemo: {
      html: `<div class="galeri">\n  <div class="item">Kartu 1</div>\n  <div class="item">Kartu 2</div>\n  <div class="item">Kartu 3</div>\n  <div class="item">Kartu 4</div>\n</div>`,
      css: `.galeri { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; font-family: system-ui, sans-serif; }\n.item { padding: 18px; background: #0f172a; color: #f8fafc; border-radius: 8px; text-align: center; font-weight: 700; }`,
      js: "",
    },
  },
  {
    id: "css-positioning",
    category: "CSS",
    topic: "POSISI ELEMEN",
    title: "Position Relative & Absolute untuk Lencana/Overlay",
    summary:
      "Beri induk position: relative agar elemen anak ber-position: absolute mengacu tepat pada batas kartu induk, bukan pada seluruh jendela layar.",
    syntax: `.kartu {
  position: relative;
}

.lencana {
  position: absolute;
  top: 10px;
  right: 10px;
}`,
    lessonHref: "/learn/css-dasar/css-box-model",
    lessonLabel: "CSS Box Model",
    labDemo: {
      html: `<div class="kartu">\n  <span class="lencana">BARU</span>\n  <h3>Kartu Produk</h3>\n  <p>Lencana menempel di sudut kanan atas kartu.</p>\n</div>`,
      css: `.kartu { position: relative; max-width: 280px; padding: 20px; border: 1px solid #cbd5e1; border-radius: 10px; font-family: system-ui, sans-serif; }\n.lencana { position: absolute; top: 10px; right: 10px; background: #10b981; color: #052e16; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 999px; }`,
      js: "",
    },
  },
  {
    id: "css-transitions",
    category: "CSS",
    topic: "INTERAKSI & GERAK",
    title: "Transisi Halus (transition & transform)",
    summary:
      "Animasikan properti ringan seperti transform dan opacity dengan transition agar gerakan UI terasa halus dan hemat daya baterai.",
    syntax: `.kartu-interaktif {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.kartu-interaktif:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.14);
}`,
    lessonHref: "/learn/proyek-akhir-web/proyek-desain-antarmuka-responsif",
    lessonLabel: "Desain Antarmuka Responsif",
    labDemo: {
      html: `<div class="kartu-interaktif">Arahkan kursor ke kartu ini ✨</div>`,
      css: `.kartu-interaktif { max-width: 260px; padding: 22px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; font-family: system-ui, sans-serif; font-weight: 600; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }\n.kartu-interaktif:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(15, 23, 42, 0.16); }`,
      js: "",
    },
  },
  {
    id: "css-responsive-media",
    category: "CSS",
    topic: "RESPONSIVITAS",
    title: "Media Query & Adaptasi Layar Seluler",
    summary:
      "Ubah susunan baris menjadi kolom bertumpuk ketika lebar viewport menyempit di bawah titik henti (breakpoint) perangkat seluler.",
    syntax: `.grid-kartu {
  display: flex;
  gap: 16px;
}

@media (max-width: 640px) {
  .grid-kartu {
    flex-direction: column;
  }
}`,
    lessonHref: "/learn/css-dasar/css-responsif-dasar",
    lessonLabel: "Desain Responsif Dasar",
    labDemo: {
      html: `<div class="grid-kartu">\n  <div class="sel">Panel 01</div>\n  <div class="sel">Panel 02</div>\n</div>`,
      css: `.grid-kartu { display: flex; gap: 12px; font-family: system-ui, sans-serif; }\n.sel { flex: 1; padding: 18px; background: #e2e8f0; border-radius: 6px; font-weight: 700; }\n@media (max-width: 480px) { .grid-kartu { flex-direction: column; } }`,
      js: "",
    },
  },

  // ── JAVASCRIPT (8 entri) ─────────────────────────────────────
  {
    id: "js-variables-types",
    category: "JS",
    topic: "SINTAKS DASAR",
    title: "Variabel Modern (const, let) & Template Literal",
    summary:
      "Utamakan const untuk nilai yang tidak di-reassign dan let bila nilainya akan berubah. Gabungkan teks secara rapi dengan backtick (`...${variabel}`).",
    syntax: `const nama = "Alya";
let skor = 80;
skor += 20;

console.log(\`Halo \${nama}, skor kamu: \${skor}\`);`,
    lessonHref: "/learn/javascript-dasar/js-variabel",
    lessonLabel: "Variabel JavaScript",
    labDemo: {
      html: `<p style="font-family: system-ui, sans-serif;">Buka tab <strong>Konsol</strong> untuk melihat pesan sapaan.</p>`,
      css: "",
      js: `const nama = "Alya";\nlet skor = 80;\nskor += 20;\nconsole.log(\`Halo \${nama}, skor kamu: \${skor}\`);`,
    },
  },
  {
    id: "js-functions-arrow",
    category: "JS",
    topic: "FUNGSI",
    title: "Function Declaration & Arrow Function (=>)",
    summary:
      "Pecah logika berulang menjadi fungsi kecil dengan satu tanggung jawab jelas dan kembalikan hasil menggunakan return.",
    syntax: `function hitungLuas(panjang, lebar) {
  return panjang * lebar;
}

const sapa = (nama) => \`Halo, \${nama}!\`;`,
    lessonHref: "/learn/javascript-dasar/js-fungsi",
    lessonLabel: "Fungsi JavaScript",
    labDemo: {
      html: `<p style="font-family: system-ui, sans-serif;">Hasil fungsi dicetak di tab <strong>Konsol</strong>.</p>`,
      css: "",
      js: `function hitungLuas(p, l) { return p * l; }\nconst sapa = (nama) => \`Halo, \${nama}!\`;\n\nconsole.log(sapa("Pelajar"));\nconsole.log("Luas 6×4 =", hitungLuas(6, 4));`,
    },
  },
  {
    id: "js-conditionals",
    category: "JS",
    topic: "PERCABANGAN",
    title: "Perbandingan Ketat (===) & if / else if / Ternary",
    summary:
      "Selalu gunakan === agar nilai sekaligus tipe datanya dibandingkan secara presisi (menghindari bug tersembunyi akibat konversi otomatis).",
    syntax: `const nilai = 85;
if (nilai >= 80) {
  console.log("Sangat Baik");
} else if (nilai >= 60) {
  console.log("Lulus");
} else {
  console.log("Perlu Latihan");
}`,
    lessonHref: "/learn/javascript-dasar/js-kondisi",
    lessonLabel: "Percabangan & Kondisi",
    labDemo: {
      html: `<p id="hasil" style="font-family: system-ui, sans-serif; font-weight: 700;"></p>`,
      css: "",
      js: `const nilai = 85;\nconst predikat = nilai >= 80 ? "Sangat Baik" : nilai >= 60 ? "Lulus" : "Perlu Latihan";\ndocument.querySelector("#hasil").textContent = \`Nilai \${nilai}: \${predikat}\`;\nconsole.log(predikat);`,
    },
  },
  {
    id: "js-array-methods",
    category: "JS",
    topic: "DATA & ARRAY",
    title: "Transformasi Array Modern (filter, map, forEach)",
    summary:
      "Olah koleksi data secara deklaratif tanpa mengubah array asli menggunakan metode fungsional ES2024.",
    syntax: `const tugas = [
  { judul: "HTML5", selesai: true },
  { judul: "Flexbox", selesai: false },
];

const belumSelesai = tugas.filter((item) => !item.selesai);
const daftarJudul = tugas.map((item) => item.judul);`,
    lessonHref: "/learn/javascript-dasar/js-perulangan-array",
    lessonLabel: "Perulangan & Array",
    labDemo: {
      html: `<p style="font-family: system-ui, sans-serif;">Buka panel <strong>Konsol</strong> di bawah untuk melihat hasil filter &amp; map.</p>`,
      css: "",
      js: `const tugas = [\n  { judul: "HTML5 Semantik", selesai: true },\n  { judul: "CSS Flexbox", selesai: false },\n  { judul: "DOM Event", selesai: false }\n];\n\nconst aktif = tugas.filter((t) => !t.selesai).map((t) => t.judul);\nconsole.log("Tugas aktif:", aktif);`,
    },
  },
  {
    id: "js-dom-selection",
    category: "JS",
    topic: "MANIPULASI DOM",
    title: "Seleksi Elemen & Toggle Class (querySelector & classList)",
    summary:
      "Pilih elemen halaman dengan querySelector() lalu ubah tampilan melalui classList.toggle() agar logika JS tetap terpisah dari CSS.",
    syntax: `const tombol = document.querySelector("#btn-tema");
const panel = document.querySelector(".panel");

tombol.addEventListener("click", () => {
  panel.classList.toggle("aktif");
});`,
    lessonHref: "/learn/javascript-dasar/js-dom-dasar",
    lessonLabel: "DOM Dasar",
    labDemo: {
      html: `<div class="panel">Status Panel</div>\n<button id="btn-tema">Ubah Status</button>`,
      css: `body { font-family: system-ui, sans-serif; display: grid; gap: 10px; max-width: 220px; }\n.panel { padding: 14px; border: 1px solid #cbd5e1; border-radius: 8px; text-align: center; }\n.panel.aktif { background: #0f172a; color: #34d399; border-color: #10b981; font-weight: 700; }`,
      js: `const btn = document.querySelector("#btn-tema");\nconst panel = document.querySelector(".panel");\nbtn.addEventListener("click", () => {\n  const aktif = panel.classList.toggle("aktif");\n  panel.textContent = aktif ? "Panel AKTIF" : "Panel Nonaktif";\n});`,
    },
  },
  {
    id: "js-event-submit",
    category: "JS",
    topic: "INTERAKSI EVENT",
    title: "Event Listener & Pembatalan Reload Form",
    summary:
      "Tangkap interaksi pengguna dengan addEventListener dan panggil event.preventDefault() pada event submit formulir.",
    syntax: `const form = document.querySelector("#form-tugas");
const input = document.querySelector("#input-tugas");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log("Nilai dikirim:", input.value.trim());
  input.value = "";
});`,
    lessonHref: "/learn/javascript-dasar/js-event-interaktif",
    lessonLabel: "Event Interaktif",
    labDemo: {
      html: `<form id="f"><input id="inp" placeholder="Ketik lalu Enter..." /><button type="submit">Kirim</button></form>\n<p id="out"></p>`,
      css: `body { font-family: system-ui, sans-serif; } form { display: flex; gap: 6px; }`,
      js: `const f = document.querySelector("#f");\nconst inp = document.querySelector("#inp");\nconst out = document.querySelector("#out");\n\nf.addEventListener("submit", (e) => {\n  e.preventDefault();\n  out.textContent = "Terkirim tanpa reload: " + inp.value;\n  inp.value = "";\n});`,
    },
  },
  {
    id: "js-safe-dom-render",
    category: "JS",
    topic: "KEAMANAN DOM",
    title: "Seleksi & Render DOM Anti-XSS (textContent)",
    summary:
      "Gunakan document.querySelector(), document.createElement(), dan textContent (bukan innerHTML) saat merender teks masukan pengguna.",
    syntax: `const wadah = document.querySelector("#daftar");
const item = document.createElement("li");

// Aman: tag HTML dari input tidak akan dieksekusi
item.textContent = teksPengguna;
wadah.appendChild(item);`,
    lessonHref: "/learn/proyek-akhir-web/proyek-logika-interaksi-tugas",
    lessonLabel: "Integrasi State & Anti-XSS DOM",
    labDemo: {
      html: `<ul id="daftar"></ul>`,
      css: `ul { font-family: system-ui, sans-serif; padding-left: 20px; }`,
      js: `const wadah = document.querySelector("#daftar");\nconst masukanMentah = "<img src=x onerror=alert(1)> Teks Aman";\n\nconst li = document.createElement("li");\nli.textContent = masukanMentah;\nwadah.appendChild(li);\nconsole.log("Dirender aman sebagai teks murni!");`,
    },
  },
  {
    id: "js-json-destructuring",
    category: "JS",
    topic: "OBJEK & JSON",
    title: "Destructuring Objek & Serialisasi JSON",
    summary:
      "Ambil properti objek dengan cepat memakai destructuring, dan ubah objek menjadi string JSON (atau sebaliknya) untuk dikirim ke API / disimpan.",
    syntax: `const pelajar = { nama: "Rimba", level: 2 };
const { nama, level } = pelajar;

const teksJson = JSON.stringify(pelajar);
const kembaliObjek = JSON.parse(teksJson);`,
    lessonHref: "/learn/javascript-dasar/js-variabel",
    lessonLabel: "Variabel JavaScript",
    labDemo: {
      html: `<p style="font-family: system-ui, sans-serif;">Buka tab <strong>Konsol</strong> untuk melihat hasil JSON.stringify &amp; JSON.parse.</p>`,
      css: "",
      js: `const pelajar = { nama: "Rimba", level: 2, aktif: true };\nconst { nama, level } = pelajar;\nconst json = JSON.stringify(pelajar);\nconsole.log(nama, "Level", level);\nconsole.log("String JSON:", json);\nconsole.log("Parsed kembali:", JSON.parse(json));`,
    },
  },
];

export function filterCheatsheetEntries(
  entries: CheatsheetEntry[],
  category: "ALL" | CheatsheetCategory,
  query: string
): CheatsheetEntry[] {
  const normalizedQuery = query.trim().toLowerCase();

  return entries.filter((entry) => {
    if (category !== "ALL" && entry.category !== category) {
      return false;
    }
    if (!normalizedQuery) return true;

    return (
      entry.title.toLowerCase().includes(normalizedQuery) ||
      entry.topic.toLowerCase().includes(normalizedQuery) ||
      entry.summary.toLowerCase().includes(normalizedQuery) ||
      entry.syntax.toLowerCase().includes(normalizedQuery)
    );
  });
}
