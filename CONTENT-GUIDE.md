# CONTENT-GUIDE.md — Panduan Pembuatan Konten JCHRIMBA

> Dokumen ini untuk **Orang 2 (Assistant Developer)** yang membuat dan merawat materi pelajaran.
> Ikuti format ini agar konten dapat dibaca oleh sistem secara otomatis.
> Jika ada pertanyaan tentang format, hubungi Orang 1 sebelum membuat konten dalam jumlah besar.

---

> ## ✅ STATUS PANDUAN — AKTIF
>
> Pipeline konten berbasis file telah diimplementasikan (keputusan D-02).
>
> **Kondisi saat ini:**
> - Folder `content/courses/` sudah tersedia di repository.
> - `prisma/seed.ts` secara dinamis membaca dan meng-upsert file JSON dari folder `content/courses/`.
> - Orang 2 dapat menambahkan atau memperbarui file materi di dalam folder `content/` lewat PR.
> - Jalankan `npm run db:seed` untuk menyinkronkan perubahan konten ke database lokal.

---

## Prinsip Konten

1. **Orisinal** — Tulis dengan kata-kata sendiri. Jangan menyalin dari MDN, W3Schools, atau platform lain.
2. **Untuk pemula** — Anggap pembaca belum pernah memprogram sebelumnya.
3. **Praktis** — Setiap konsep disertai contoh kode yang bisa langsung dicoba.
4. **Ringkas** — Satu pelajaran = satu konsep utama. Jangan terlalu panjang.
5. **Referensi resmi** — Selalu sertakan link MDN atau dokumentasi resmi sebagai bacaan lanjut.
6. **Video opsional** — Hanya sertakan jika ada video berbahasa Indonesia yang berkualitas dan ID YouTube sudah diverifikasi manual.

---

## Struktur Folder Konten

```
content/
└── courses/
    └── [course-slug]/           ← misal: html-dasar
        ├── course.json
        └── modules/
            └── [module-slug]/   ← misal: 01-struktur-dokumen
                ├── module.json
                └── lessons/
                    └── [lesson-slug]/  ← misal: 01-apa-itu-html
                        ├── lesson.json
                        └── exercises/
                            └── [exercise-slug].json
```

---

## Format File course.json

```json
{
  "slug": "html-dasar",
  "title": "HTML Dasar",
  "description": "Pelajari fondasi pembuatan halaman web dengan HTML dari nol.",
  "thumbnail": null,
  "level": "BEGINNER",
  "order": 1
}
```

**Aturan:**
- `slug`: huruf kecil, pisah dengan tanda hubung, unik, stabil (jangan diubah setelah konten ada)
- `level`: harus salah satu dari `BEGINNER`, `INTERMEDIATE`, `ADVANCED`
- `thumbnail`: null untuk MVP (akan diisi nanti)
- `order`: angka integer, menentukan urutan tampil di katalog

---

## Format File module.json

```json
{
  "slug": "01-struktur-dokumen",
  "title": "Bab 1: Struktur Dokumen",
  "description": "Memahami komponen dasar dokumen HTML dan cara browser membacanya.",
  "order": 1
}
```

---

## Format File lesson.json

```json
{
  "slug": "01-apa-itu-html",
  "title": "Apa Itu HTML?",
  "objective": "Memahami apa itu HTML, peran file .html, dan struktur dokumen HTML paling dasar.",
  "content": "...(lihat bagian Menulis Konten Markdown di bawah)...",
  "codeExample": "<html>\n  <head>\n    <title>Halaman Pertama</title>\n  </head>\n  <body>\n    <h1>Halo, Dunia!</h1>\n  </body>\n</html>",
  "starterCode": "<!-- Tulis kode HTML Anda di sini -->\n",
  "youtubeId": null,
  "version": "1.0.0",
  "order": 1,
  "references": [
    {
      "title": "HTML: HyperText Markup Language - MDN",
      "url": "https://developer.mozilla.org/id/docs/Web/HTML"
    }
  ],
  "quiz": [
    {
      "id": "html-1-q1",
      "question": "Bagian manakah dari dokumen HTML yang menyimpan elemen visual halaman?",
      "options": ["<head>", "<body>", "<!DOCTYPE html>"],
      "answerIndex": 1,
      "explanation": "Elemen <body> memuat seluruh konten visual yang tampil di jendela browser."
    }
  ]
}
```

**Aturan:**
- `slug`: huruf kecil, tanda hubung, unik dalam modul, stabil
- `objective`: kalimat singkat yang menjelaskan apa yang dipelajari (mulai dengan kata kerja)
- `content`: konten Markdown (lihat panduan di bawah)
- `codeExample`: kode lengkap yang bisa berjalan, tampilkan di halaman pelajaran sebagai referensi
- `starterCode`: kode awal di editor (bisa null atau string)
- `youtubeId`: HANYA ID YouTube (contoh: `"dD2EISBDjWM"`), BUKAN URL lengkap. Kosongkan dengan `null` jika tidak ada.
- `version`: ikuti format semantic versioning sederhana `"X.Y.Z"`
- `references`: array objek `{ title, url }` — hanya URL resmi (MDN, web.dev, spec resmi)
- `quiz` *(opsional)*: array 1–3 soal pilihan ganda formatif `{ id, question, options, answerIndex, explanation }` untuk menguji pemahaman konsep sebelum pelajar masuk ke tantangan praktik. `answerIndex` berbasis 0 (`0` = opsi pertama).

---

## Menulis Konten Markdown (field `content`)

Gunakan Markdown standar. Panduan:

```markdown
HTML adalah singkatan dari **HyperText Markup Language**. HTML adalah bahasa yang
digunakan untuk membuat struktur halaman web — seperti kerangka bangunan.

Setiap halaman web yang Anda buka di browser pasti memiliki HTML di baliknya.

## Apa Itu Tag?

HTML bekerja dengan menggunakan **tag**. Tag adalah tanda yang ditulis di dalam
tanda `<` dan `>`. Contoh:

```html
<h1>Ini adalah judul</h1>
```

Tag biasanya memiliki **pembuka** (`<h1>`) dan **penutup** (`</h1>`).
Konten ditulis di antara keduanya.

## Struktur Dasar

Setiap dokumen HTML memiliki struktur wajib:

```html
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
```

- `<!DOCTYPE html>`: memberi tahu browser bahwa ini HTML5
- `<head>`: berisi metadata (tidak tampil di halaman)
- `<body>`: berisi konten yang tampil di halaman
```

**Aturan penulisan konten:**
- Gunakan bahasa Indonesia yang jelas dan santai
- Kode selalu dalam blok kode dengan label bahasa
- Jangan sertakan konten iklan, promosi platform lain, atau konten yang bisa kadaluarsa
- Jangan menyalin paragraf dari sumber lain secara verbatim

---

## Format File Exercise (exercises/[slug].json)

```json
{
  "slug": "01-buat-heading",
  "title": "Buat Heading Pertama",
  "instructions": "Buat sebuah heading level 1 (`<h1>`) dengan teks **\"Halo, Dunia!\"** di dalam `<body>`.\n\nPastikan:\n- Ada tag `<h1>` di dalam `<body>`\n- Teks di dalam `<h1>` adalah `Halo, Dunia!` (persis, termasuk tanda baca)",
  "starterCode": "<!DOCTYPE html>\n<html lang=\"id\">\n  <head>\n    <meta charset=\"UTF-8\" />\n    <title>Latihan</title>\n  </head>\n  <body>\n    <!-- Tulis kode Anda di sini -->\n  </body>\n</html>",
  "type": "HTML",
  "maxCodeBytes": 10240,
  "order": 1,
  "hints": [
    "Coba ketik `<h1>` di dalam tag `<body>`.",
    "Tag heading level 1 ditulis: `<h1>isi teks</h1>`.",
    "Pastikan teks di dalam tag adalah `Halo, Dunia!` termasuk tanda seru dan koma."
  ],
  "solution": "<!DOCTYPE html>\n<html lang=\"id\">\n  <head>\n    <meta charset=\"UTF-8\" />\n    <title>Latihan</title>\n  </head>\n  <body>\n    <h1>Halo, Dunia!</h1>\n  </body>\n</html>",
  "tests": [
    {
      "slug": "test-h1-exists",
      "description": "Ada elemen `<h1>` di dalam dokumen",
      "checkType": "ELEMENT_EXISTS",
      "checkConfig": {
        "selector": "h1"
      }
    },
    {
      "slug": "test-h1-text",
      "description": "Teks di dalam `<h1>` adalah \"Halo, Dunia!\"",
      "checkType": "ELEMENT_TEXT",
      "checkConfig": {
        "selector": "h1",
        "text": "Halo, Dunia!",
        "exact": true
      }
    }
  ]
}
```

**Aturan test:**
- Setiap test punya `slug` unik dalam exercise
- `checkType` yang tersedia di MVP:
  - `ELEMENT_EXISTS`: elemen dengan selector ada
  - `ELEMENT_TEXT`: teks elemen (exact atau contains)
  - `ATTRIBUTE_VALUE`: nilai atribut elemen
  - `ELEMENT_COUNT`: jumlah elemen dengan selector
  - `CSS_PROPERTY`: properti CSS di selector tertentu
  - `AST_VARIABLE_DECLARED`: variabel JS dideklarasikan
  - `AST_FUNCTION_DECLARED`: fungsi JS dideklarasikan
- `hints`: array 1–3 petunjuk bertingkat (dari umum ke spesifik)
- `solution`: kode jawaban yang benar (disimpan di server, tidak dikirim ke klien)

---

## Kurikulum yang Perlu Dibuat (MVP)

### Kursus 1: HTML Dasar

**Modul 1: Struktur Dokumen**
- Pelajaran 1: Apa Itu HTML?
- Pelajaran 2: Struktur Dasar Dokumen HTML
- Latihan: Buat halaman HTML pertama

**Modul 2: Teks dan Heading**
- Pelajaran 1: Heading (h1–h6)
- Pelajaran 2: Paragraf dan Teks
- Latihan: Buat artikel sederhana

**Modul 3: Link dan Gambar**
- Pelajaran 1: Membuat Link (`<a>`)
- Pelajaran 2: Menampilkan Gambar (`<img>`)
- Latihan: Halaman profil dengan link dan gambar

**Modul 4: List dan Tabel**
- Pelajaran 1: List (ul, ol, li)
- Pelajaran 2: Tabel Dasar
- Latihan: Buat daftar belanja dan tabel jadwal

**Modul 5: Form Dasar**
- Pelajaran 1: Elemen Form
- Latihan: Form kontak sederhana

### Kursus 2: CSS Dasar

**Modul 1: Pengenalan CSS**
- Selector dasar, cara menghubungkan CSS

**Modul 2: Warna dan Tipografi**
- color, background-color, font

**Modul 3: Box Model**
- margin, padding, border, width, height

**Modul 4: Layout Dasar**
- display, flexbox dasar

### Kursus 3: JavaScript Dasar

**Modul 1: Variabel dan Tipe Data**
- let, const, string, number, boolean

**Modul 2: Kondisi dan Perulangan**
- if/else, for, while

**Modul 3: Fungsi**
- Deklarasi fungsi, parameter, return

**Modul 4: Event dan DOM Dasar**
- querySelector, addEventListener, innerHTML

---

## Catatan untuk Orang 2

- Buat branch `content/[nama-materi]` untuk setiap batch konten
- Buat PR ke main, Orang 1 akan review format sebelum merge
- Jika ragu soal `checkType` atau cara nulis test, buat dulu konten pelajarannya dan tandai testnya sebagai `TODO_REVIEW`
- Jangan mengubah `slug` setelah konten sudah masuk ke database
- Laporan bug konten bisa dibuat via GitHub Issue dengan template "Laporan Bug Konten"
