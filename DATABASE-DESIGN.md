# DATABASE-DESIGN.md — Desain Database JCHRIMBA

## Diagram Relasi (Mermaid)

```
erDiagram
    User {
        string id PK
        string email UK
        string name
        string image
        enum role "USER | ADMIN"
        datetime createdAt
        datetime updatedAt
    }
    Account {
        string id PK
        string userId FK
        string type
        string provider
        string providerAccountId
        string refresh_token
        string access_token
        int expires_at
        string token_type
        string scope
        string id_token
        string session_state
    }
    Session {
        string id PK
        string sessionToken UK
        string userId FK
        datetime expires
    }
    VerificationToken {
        string identifier
        string token
        datetime expires
    }
    Course {
        string id PK
        string slug UK
        string title
        string description
        string thumbnail
        enum level "BEGINNER | INTERMEDIATE | ADVANCED"
        boolean published
        int order
        datetime createdAt
        datetime updatedAt
    }
    Module {
        string id PK
        string slug UK
        string courseId FK
        string title
        string description
        int order
        datetime createdAt
        datetime updatedAt
    }
    Lesson {
        string id PK
        string slug UK
        string moduleId FK
        string title
        string objective
        string content
        string codeExample
        string starterCode
        string youtubeId
        string version
        int order
        boolean published
        datetime createdAt
        datetime updatedAt
    }
    Exercise {
        string id PK
        string lessonId FK
        string title
        string instructions
        string starterCode
        enum type "HTML | CSS | JS | MULTI"
        int maxCodeBytes
        int order
        datetime createdAt
        datetime updatedAt
    }
    ExerciseTest {
        string id PK
        string exerciseId FK
        string description
        string checkType "ELEMENT_EXISTS | ATTRIBUTE | PROPERTY | STRUCTURE | AST_NODE"
        string checkConfig
        int order
    }
    Enrollment {
        string id PK
        string userId FK
        string courseId FK
        datetime enrolledAt
        datetime completedAt
    }
    LessonProgress {
        string id PK
        string userId FK
        string lessonId FK
        boolean completed
        datetime completedAt
        datetime lastViewedAt
    }
    ExerciseSubmission {
        string id PK
        string userId FK
        string exerciseId FK
        string codeHtml
        string codeCss
        string codeJs
        int score
        boolean passed
        json testResults
        int hintsUsed
        datetime submittedAt
    }

    User ||--o{ Account : "has"
    User ||--o{ Session : "has"
    User ||--o{ Enrollment : "enrolls"
    User ||--o{ LessonProgress : "tracks"
    User ||--o{ ExerciseSubmission : "submits"
    Course ||--o{ Module : "contains"
    Course ||--o{ Enrollment : "enrolled-by"
    Module ||--o{ Lesson : "contains"
    Lesson ||--o| Exercise : "has"
    Exercise ||--o{ ExerciseTest : "has"
    Exercise ||--o{ ExerciseSubmission : "receives"
    Lesson ||--o{ LessonProgress : "tracked-by"
```

---

## Deskripsi Model

### User
Pengguna aplikasi. Role USER adalah default; ADMIN dapat mengelola konten (fase lanjut).
Password tidak disimpan langsung — otentikasi via OAuth atau magic link (Auth.js).
Tidak ada kolom password di tabel ini.

### Account & Session
Dikelola oleh Auth.js (Prisma Adapter). Jangan modifikasi manual.
Account menyimpan token OAuth. Session menyimpan sesi aktif.

### Course
Kursus besar (misal: "HTML Dasar"). Memiliki slug stabil untuk URL.
`published: false` berarti tidak tampil di katalog publik.

### Module
Bagian dari kursus (misal: "Bab 1: Struktur Dokumen").
Urutan ditentukan oleh kolom `order`.

### Lesson
Satu pelajaran dalam modul. Berisi konten utama:
- `content`: penjelasan dalam Markdown
- `codeExample`: kode contoh yang ditampilkan (bukan dieksekusi server)
- `starterCode`: kode awal di editor
- `youtubeId`: ID video YouTube (diverifikasi manual, bukan URL penuh)
- `version`: versi konten untuk tracking perubahan (format: "1.0.0")

### Exercise
Satu latihan terkait pelajaran. Memiliki batas ukuran kode (`maxCodeBytes`)
untuk mencegah penyalahgunaan. `type` menentukan bahasa yang diperiksa.

### ExerciseTest
Satu aturan cek per latihan. `checkConfig` adalah JSON yang berisi parameter
spesifik pemeriksaan (misal: `{"selector": "h1", "text": "Hello"}` untuk HTML).
Data ini TIDAK dikirim ke klien sebelum latihan diselesaikan.

### Enrollment
Pendaftaran pengguna ke kursus. Dibuat saat pengguna pertama kali membuka kursus.

### LessonProgress
Status lulus/belum per pengguna per pelajaran. `lastViewedAt` digunakan
untuk fitur "Lanjutkan belajar" di dashboard.

### ExerciseSubmission
Setiap submission disimpan lengkap:
- Kode yang dikirim (HTML, CSS, JS terpisah)
- Skor dan status lulus (dihitung SERVER, bukan klien)
- Hasil per tes dalam JSON
- Jumlah hint yang digunakan

---

## Indeks

| Tabel | Kolom | Alasan |
|---|---|---|
| User | email | Login lookup, unique constraint |
| Course | slug | URL lookup |
| Module | (courseId, order) | Urutan modul dalam kursus |
| Lesson | slug | URL lookup |
| Lesson | (moduleId, order) | Urutan pelajaran dalam modul |
| LessonProgress | (userId, lessonId) | Lookup progres per pengguna, unique |
| Enrollment | (userId, courseId) | Cek enrollment, unique |
| ExerciseSubmission | (userId, exerciseId) | Riwayat submission per pengguna |
| ExerciseSubmission | (exerciseId, submittedAt) | Analytics per latihan |

---

## Aturan Kepemilikan Data

1. **LessonProgress** — Pengguna hanya boleh READ/WRITE progres miliknya sendiri.
   Terapkan WHERE `userId = session.user.id` di service layer, bukan hanya di UI.

2. **ExerciseSubmission** — Pengguna hanya boleh READ submission miliknya.
   Skor dan `testResults` HANYA ditulis oleh server grader, tidak bisa di-override klien.

3. **ExerciseTest** — Tidak pernah dikirim ke klien (tidak ada API endpoint yang mengeksposnya).

4. **Account (OAuth tokens)** — Hanya dapat diakses via Auth.js internal. Tidak ada API endpoint yang mengeksposnya.

5. **User (selain nama dan foto)** — Email tidak ditampilkan ke pengguna lain.

---

## Migrasi dan Seed

- Gunakan `prisma migrate dev` untuk development.
- Gunakan `prisma migrate deploy` untuk production (CI/CD).
- Seed (`prisma/seed.ts`) harus idempoten: gunakan `upsert` bukan `create`.
- Seed membaca file dari `content/` dan memasukkan ke database.
- Jangan seed data sensitif (password, token).

---

## Risiko Database

| Risiko | Status |
|---|---|
| Tidak ada enkripsi at-rest khusus | Bergantung pada provider (Neon mengenkripsi at-rest) |
| `testResults` disimpan sebagai JSON mentah | Ukuran perlu dibatasi; validasi schema saat simpan |
| Tidak ada soft-delete | Penghapusan permanen; tambahkan `deletedAt` jika diperlukan |
