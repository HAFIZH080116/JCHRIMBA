# CONTENT-GUIDE.md — Panduan Penulisan Konten RPG JCHRIMBA

Dokumen ini memandu penulisan materi pelajaran, dialog NPC, dan tantangan kode untuk ketiga dunia di **JCHRIMBA**:
1. **HTML Dungeon** (`html-dungeon`) — 9 Stage
2. **CSS Forest** (`css-forest`) — 5 Stage
3. **JavaScript Castle** (`js-castle`) — 6 Stage
4. **Boss Stage** (`boss-stage`) — 3 Projek Terpadu

---

## 1. STRUKTUR BERKAS KONTEN

Konten disimpan dalam format JSON terstruktur di folder `content/` agar dapat disemai (*seed*) secara idempoten ke database:

```
content/
├── worlds/
│   ├── html-dungeon.json
│   ├── css-forest.json
│   └── js-castle.json
└── stages/
    ├── html-01-pondasi.json
    ├── html-02-heading.json
    └── ...
```

---

## 2. SKEMA JSON STAGE (CONTOH FORMAT)

```json
{
  "slug": "html-01-pondasi-dungeon",
  "worldSlug": "html-dungeon",
  "title": "Membangun Pondasi Ruang Bawah Tanah",
  "order": 1,
  "xpReward": 50,
  "coinReward": 20,
  "dialogNpc": {
    "speaker": "Elder Guide",
    "intro": "Selamat datang di HTML Dungeon, petualang! Sebelum menjelajah lebih dalam, kita harus meletakkan batu bata semantik pertama menggunakan elemen <h1>.",
    "onClear": "Bagus sekali! Pondasi ruang pertama telah kokoh. Gerbang menuju stage berikutnya kini terbuka!"
  },
  "objective": "Membuat judul utama halaman menggunakan tag <h1>.",
  "content": "## Struktur Dokumen HTML\n\nSetiap halaman web membutuhkan penanda hierarki informasi. Tag `<h1>` berfungsi sebagai judul paling utama...",
  "codeExample": "<h1>Kamar Bawah Tanah</h1>\n<p>Tempat petualangan dimulai.</p>",
  "starterCode": "<!-- Buat judul utamamu di bawah ini -->\n",
  "hints": [
    {
      "hintIndex": 1,
      "costAp": 10,
      "text": "Gunakan tag pembuka <h1> dan tag penutup </h1>."
    },
    {
      "hintIndex": 2,
      "costAp": 20,
      "text": "Ketik teks judul di antara tag: <h1>Ruang Bawah Tanah</h1>."
    }
  ],
  "exercise": {
    "slug": "ex-html-01-pondasi",
    "title": "Tantangan: Batu Bata Pertama",
    "type": "HTML",
    "maxCodeBytes": 51200,
    "tests": [
      {
        "slug": "t1-has-h1",
        "description": "Dokumen harus memiliki setidaknya satu elemen <h1>",
        "checkType": "ELEMENT_EXISTS",
        "checkConfig": {
          "selector": "h1"
        }
      },
      {
        "slug": "t2-h1-not-empty",
        "description": "Elemen <h1> tidak boleh kosong",
        "checkType": "ELEMENT_TEXT",
        "checkConfig": {
          "selector": "h1",
          "minLength": 3
        }
      }
    ]
  }
}
```

---

## 3. PANDUAN NADA & GAYA PENULISAN NPC

- **Ramah & Mendukung:** NPC bertindak sebagai mentor bijak petualangan retro yang membimbing langkah demi langkah tanpa meremehkan pemula.
- **Analogi Dunia Nyata:** Gunakan metafora fisik (seperti pondasi rumah, kuas cat dinding, sakelar listrik) untuk menjelaskan konsep abstrak.
- **Singkat & Tepat Sasaran:** Dialog pengantar NPC dibatasi maksimal 2-3 kalimat agar pemain langsung terdorong mencoba di editor.
