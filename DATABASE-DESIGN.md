# DATABASE-DESIGN.md — Desain Database JCHRIMBA

## Diagram Relasi (Mermaid)

```
erDiagram
    User {
        string id PK
        string email UK
        string name
        string image
        string passwordHash "bcrypt, nullable (hanya untuk kredensial)"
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
        string slug UK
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
        string slug
        string description
        string checkType "ELEMENT_EXISTS | ELEMENT_TEXT | ATTRIBUTE_VALUE | ELEMENT_COUNT | CSS_PROPERTY | AST_VARIABLE_DECLARED | AST_FUNCTION_DECLARED"
        json checkConfig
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
        int testsTotal
        int testsPassed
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
Pengguna aplikasi. Role `USER` adalah default; `ADMIN` dapat mengelola konten (fase lanjut).
Autentikasi memakai **Credentials (email + password)** milik Auth.js.
- `passwordHash`: hash **bcrypt cost factor 12** (`bcryptjs`). **Nullable** agar user yang
  dibuat lewat OAuth (tidak dipakai di MVP) tetap bisa dibuat. **Tidak pernah** disimpan
  dalam bentuk teks biasa, tidak pernah dikirim ke klien, tidak pernah di-log.
- `email`: unik, dinormalisasi ke lowercase saat registrasi.
- `role`: default `USER`.

> Catatan: Auth.js berjalan dengan `session.strategy = "jwt"`, jadi tabel `Session` pada
> skema memang **tidak terpakai** di MVP — cookie berisi JWT terenkripsi. Tabel tetap
> dipertahankan agar adapter Prisma tetap kompatibel bila strategi diubah ke `database`.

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
`slug` bersifat **unik global** (bukan hanya per lesson) supaya URL/lookup tidak ambigu.

### ExerciseTest
Satu aturan cek per latihan. `checkConfig` adalah JSON yang berisi parameter
spesifik pemeriksaan (misal: `{"selector": "h1", "text": "Hello"}` untuk HTML).
`slug` unik per exercise (`@@unique([exerciseId, slug])`).
Data ini **TIDAK** dikirim ke klien sebelum latihan diselesaikan — **PELANGGARAN AKTIF**,
lihat `SECURITY.md` SEC-08.

### Enrollment
Pendaftaran pengguna ke kursus. Dibuat saat pengguna pertama kali membuka kursus.

### LessonProgress
Status lulus/belum per pengguna per pelajaran. `lastViewedAt` digunakan
untuk fitur "Lanjutkan belajar" di dashboard.

### ExerciseSubmission
Setiap submission disimpan lengkap:
- Kode yang dikirim (HTML, CSS, JS terpisah)
- Skor dan status lulus — **saat ini dikirim dari klien dan dipercaya server (PELANGGARAN)**,
  lihat `SECURITY.md` SEC-07
- Hasil per tes dalam JSON (`testResults`), plus `testsTotal` dan `testsPassed`
- Jumlah hint yang digunakan (`hintsUsed`)

---

## Indeks

> Tabel berikut mencerminkan **indeks yang benar-benar ada di `prisma/schema.prisma`** per
> 2026-10-21. Kolom `@@unique` sekaligus berperan sebagai indeks unik.

| Tabel | Kolom | Jenis | Alasan |
|---|---|---|---|
| User | email | unique | Login lookup, constraint unik |
| Account | (provider, providerAccountId) | unique | Identitas OAuth per provider |
| Account | userId | index | Lookup akun per user |
| Session | sessionToken | unique | Lookup sesi |
| Session | userId | index | Lookup sesi per user |
| VerificationToken | (identifier, token) | unique | Verifikasi email |
| Course | slug | unique | URL lookup |
| Course | (published, order) | index | Katalog publik terurut |
| Module | slug | unique | **Unik global**, bukan per course |
| Module | (courseId, order) | index | Urutan modul dalam kursus |
| Lesson | slug | unique | URL lookup |
| Lesson | (moduleId, order) | index | Urutan pelajaran dalam modul |
| Lesson | published | index | Filter pelajaran yang published |
| Exercise | slug | unique | **Unik global** |
| Exercise | (lessonId, order) | index | Urutan latihan dalam pelajaran |
| ExerciseTest | (exerciseId, slug) | unique | Identitas test dalam exercise |
| ExerciseTest | (exerciseId, order) | index | Urutan test |
| Enrollment | (userId, courseId) | unique | Satu enrollment per user per course |
| Enrollment | userId | index | Lookup enrollment per user |
| LessonProgress | (userId, lessonId) | unique | Satu baris progres per user per pelajaran |
| LessonProgress | userId | index | Lookup progres per user |
| LessonProgress | lessonId | index | Lookup progres per pelajaran |
| ExerciseSubmission | (userId, exerciseId) | index | Riwayat submission per user per exercise |
| ExerciseSubmission | (exerciseId, submittedAt) | index | Analytics per latihan |

---

## Aturan Kepemilikan Data

> Status menunjukkan kondisi **aktual** per 2026-10-21, bukan target ideal.

1. **LessonProgress** — Pengguna hanya boleh READ/WRITE progres miliknya sendiri.
   Terapkan WHERE `userId = session.user.id` di service layer, bukan hanya di UI.
   **Status: OK** — `src/app/api/progress/route.ts` selalu memfilter `userId` dari sesi.
2. **ExerciseSubmission** — Pengguna hanya boleh READ submission miliknya.
   Skor dan `testResults` HANYA ditulis oleh server grader, tidak bisa di-override klien.
   **Status: BELUM TERPENUHI** — `src/app/api/exercise/[id]/submit/route.ts` menerima
   `passed`, `score`, `testsTotal`, `testsPassed` dari body request dan memercayainya.
   Lihat `SECURITY.md` SEC-07.

3. **ExerciseTest** — Tidak pernah dikirim ke klien (tidak ada API endpoint yang mengeksposnya).
   **Status: BELUM TERPENUHI** — `src/app/exercise/[id]/page.tsx` mengirim seluruh
   `tests` (termasuk `checkConfig`) ke client component `ExercisePlayer`.
   Lihat `SECURITY.md` SEC-08.

4. **Account (OAuth tokens)** — Hanya dapat diakses via Auth.js internal. Tidak ada API endpoint yang mengeksposnya.
   **Status: OK**

5. **User (selain nama dan foto)** — Email tidak ditampilkan ke pengguna lain.
   **Status: OK** — tidak ada endpoint yang mengembalikan email milik user lain.

6. **Baris `ExerciseTest`/`Exercise`** — Hanya admin (fase lanjut) yang boleh mengubah.
   **Status: belum ada endpoint admin sama sekali** — belum ada risiko di MVP.

---

## Migrasi dan Seed

- `prisma.config.ts` mendefinisikan datasource URL dan perintah seed (Prisma 7 tidak lagi
  memakai blok `datasource`/`seed` di `schema.prisma`).
- Gunakan `npm run db:migrate` (`prisma migrate dev`) untuk development.
- Gunakan `prisma migrate deploy` untuk production (CI/CD).
- Seed (`prisma/seed.ts`) **sudah idempoten**: memakai `upsert` (bukan `create`) untuk
  Course, Module, Lesson, Exercise, dan ExerciseTest.
- **Konten seed saat ini masih hardcode di dalam `prisma/seed.ts`** — belum dibaca dari
  folder `content/`. Lihat `CONTENT-GUIDE.md` dan keputusan D-02 di `DECISIONS.md`.
- Jangan seed data sensitif (password, token).

---

## Risiko Database

| Risiko | Status |
|---|---|
| Tidak ada enkripsi at-rest khusus | Bergantung pada provider (Neon mengenkripsi at-rest) |
| `testResults` disimpan sebagai JSON mentah | Ukuran perlu dibatasi; validasi schema saat simpan |
| Tidak ada soft-delete | Penghapusan permanen; tambahkan `deletedAt` jika diperlukan |
| `Module.slug` dan `Exercise.slug` unik **global**, bukan per induk | Disengaja (lookup sederhana); slug antar course harus dijaga tetap unik |
| Tabel `Session` tidak terpakai (`session.strategy = "jwt"`) | Disengaja; pertahankan untuk kompatibilitas adapter |
| `ExerciseSubmission` bisa menyimpan `score`/`passed` yang berasal dari klien | **SEC-07** — harus dihitung server |
| Tidak ada retensi/batas jumlah submission per user | Perlu ditambahkan di Tahap 7/9 (mis. keep best N) |
