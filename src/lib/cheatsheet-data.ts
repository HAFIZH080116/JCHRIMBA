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
      html: `<form id="demo-form">\n  <label for="surel">Email Pelajar</label>\n  <input id="surel" type="email" placeholder="pelajar@jchrimba.dev" required />\n  <button type="submit">Validasi & Kirim</button>\n</form>\n<p id="info"></p>`,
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

