# CONTENT-GUIDE.md — Panduan Penulisan Materi Kurikulum JCHRIMBA

Dokumen ini memandu penulisan materi pelajaran, video referensi YouTube WPU (`@sandhikagalihWPU`), kuis konsep, dan tantangan kode untuk keempat jalur kurikulum di **JCHRIMBA**:
1. **HTML Dasar** (`html-dasar`) — 4 Modul, 9 Pelajaran
2. **CSS Dasar** (`css-dasar`) — 3 Modul, 5 Pelajaran
3. **JavaScript Dasar** (`javascript-dasar`) — 3 Modul, 6 Pelajaran
4. **Proyek Akhir: Aplikasi Web Interaktif** (`proyek-akhir-web`) — 1 Modul, 3 Pelajaran Terpadu

---

## 1. STRUKTUR FOLDER KONTEN (`content/courses/`)

Seluruh materi disimpan dalam format JSON hierarkis di dalam `content/courses/` agar dapat dimuat oleh `src/lib/content-loader.ts` dan disemai (*seed*) secara idempoten ke database melalui `prisma/seed.ts`:

```text
content/courses/
└── <course-slug>/
    ├── course.json
    └── modules/
        └── <module-slug>/
            ├── module.json
            └── lessons/
                └── <lesson-slug>/
                    ├── lesson.json
                    └── exercises/
                        └── <exercise-slug>.json
```

---

## 2. SKEMA `lesson.json` (CONTOH FORMAT)

```json
{
  "slug": "apa-itu-html",
  "title": "Apa Itu HTML?",
  "objective": "Memahami fungsi HTML sebagai kerangka dasar pembentuk halaman web.",
  "order": 1,
  "version": "1.0.0",
  "youtubeId": "NBZ9Ro6UKV8",
  "content": "## Pengertian HTML\n\n**HTML** (*HyperText Markup Language*) adalah bahasa markah standar untuk menyusun struktur halaman web...",
  "codeExample": "<!DOCTYPE html>\n<html>\n  <body>\n    <h1>Halo Dunia!</h1>\n  </body>\n</html>",
  "starterCode": "<!-- Ketik kode eksperimenmu di sini -->\n<h1>Halo JCHRIMBA</h1>",
  "references": [
    {
      "title": "MDN Web Docs — Pengantar HTML",
      "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content"
    }
  ],
  "quiz": [
    {
      "id": "quiz-apa-itu-html-1",
      "question": "Apa peran utama HTML dalam pembuatan halaman web?",
      "options": [
        "Menyusun struktur dan kerangka konten halaman web",
        "Mengatur warna, font, dan animasi halaman",
        "Menyimpan data pengguna di database server"
      ],
      "answerIndex": 0,
      "explanation": "HTML bertugas membangun struktur semantik dokumen (seperti judul, paragraf, dan tautan)."
    }
  ]
}
```

---

## 3. SKEMA LATIHAN `exercises/<exercise-slug>.json`

Setiap pelajaran wajib memiliki minimal 1 latihan praktik di subfolder `exercises/` yang dievaluasi oleh `src/lib/server-grader.ts`:

```json
{
  "slug": "buat-heading-pertama",
  "title": "Buat Heading Pertama",
  "type": "HTML",
  "order": 1,
  "maxCodeBytes": 10240,
  "instructions": "Buat elemen `<h1>` yang berisi teks sapaan pertamamu minimal 3 karakter.",
  "starterCode": "<!-- Tulis elemen h1 di bawah ini -->\n",
  "hints": [
    "Gunakan tag pembuka <h1> dan tag penutup </h1>.",
    "Contoh: <h1>Halo Dunia</h1>"
  ],
  "tests": [
    {
      "slug": "cek-elemen-h1",
      "description": "Dokumen memiliki elemen <h1>",
      "checkType": "ELEMENT_EXISTS",
      "checkConfig": {
        "selector": "h1"
      },
      "order": 1
    },
    {
      "slug": "cek-isi-h1",
      "description": "Elemen <h1> memiliki teks minimal 3 karakter",
      "checkType": "ELEMENT_TEXT",
      "checkConfig": {
        "selector": "h1",
        "minLength": 3
      },
      "order": 2
    }
  ]
}
```

---

## 4. PANDUAN KUALITAS MATERI

- **Video Referensi Valid:** Field `youtubeId` wajib berisi 11 karakter ID video YouTube resmi dari kanal **Web Programming UNPAS (`@sandhikagalihWPU`)** yang sesuai dengan topik pelajaran.
- **Referensi Eksternal Aman:** Seluruh URL pada `references` wajib diawali `https://`.
- **Sinkronisasi Database:** Setelah mengubah berkas JSON di `content/courses/`, jalankan `npm run db:seed` untuk memperbarui data di PostgreSQL.
