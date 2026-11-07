# API-CONTRACT.md — Kontrak API JCHRIMBA

> Semua endpoint berada di bawah `/api/`.
> Semua request dan response menggunakan JSON kecuali disebutkan lain.
> Versi API: v1 (implisit di path, belum ada prefix /v1 di MVP).
> Perubahan kontrak harus dicatat di bagian CHANGELOG dan diberitahukan ke Orang 2.
>
> **Status dokumen: 2026-10-21.** Kolom **Status** pada setiap endpoint menunjukkan
> kondisi aktual di repository, bukan rencana saja.

---

## Konvensi Umum

### Autentikasi
- Sesi berbasis cookie (HttpOnly, Secure, SameSite=Lax) dikelola Auth.js.
- Endpoint yang memerlukan auth akan mengembalikan `401` jika sesi tidak ada.
- Endpoint yang memerlukan ownership akan mengembalikan `403` jika resource bukan milik pengguna.
- Auth.js berjalan dengan `session.strategy = "jwt"`.

### Format Error
```json
{
  "error": "Pesan error yang aman untuk pengguna",
  "code": "ERROR_CODE"
}
```

Tidak ada stack trace, query SQL, atau detail internal di response.

> **Deviasi aktual:** endpoint yang sudah ditulis memakai `{ "message": "..." }`
> (bukan `{ error, code }`). Format ini harus diseragamkan pada v1.1.

### Kode Status HTTP

| Kode | Makna |
|---|---|
| 200 | OK — request berhasil |
| 201 | Created — resource baru dibuat |
| 400 | Bad Request — validasi input gagal |
| 401 | Unauthorized — belum login |
| 403 | Forbidden — tidak punya akses |
| 404 | Not Found — resource tidak ditemukan |
| 409 | Conflict — resource sudah ada (misal: sudah terdaftar) |
| 413 | Payload Too Large — kode melebihi batas ukuran (`maxCodeBytes` / 50 KB) |
| 429 | Too Many Requests — rate limit tercapai (sliding-window limiter) |
| 500 | Internal Server Error — error server (log internal, jangan ekspos detail) |

### Batas Ukuran Body
- `MAX_CODE_BYTES` (default 51200) adalah batas **per field kode**, ditambah batas `exercise.maxCodeBytes` untuk total payload gabungan HTML+CSS+JS.
- Ditegakkan secara otoritatif di server pada `POST /api/exercise/[id]/submit` (mengembalikan `413` jika terlampaui — menutup SEC-12).

---

## Ringkasan Status Endpoint

| Method | Path | Auth | Status | Tahap |
|---|---|---|---|---|
| POST | `/api/auth/register` | Public | **AKTIF** | 6 |
| GET/POST | `/api/auth/[...nextauth]` | Public | **AKTIF** | 6 |
| POST | `/api/progress` | Required | **AKTIF** | 7 |
| GET | `/api/progress?lessonId=` | Required | **AKTIF** | 7 |
| GET | `/api/progress?courseId=` | Required | **AKTIF** | 7 |
| POST | `/api/exercise/[id]/submit` | Required | **AKTIF (Server-Otoritatif)** | 7 |
| GET | `/api/courses` | Public | **AKTIF** | 9/10 |
| GET | `/api/courses/[slug]` | Public | **AKTIF** | 9/10 |
| GET | `/api/lessons/[slug]` | Public | **AKTIF** (tanpa `ExerciseTest` / SEC-08) | 10+ |
| GET | `/api/exercises/[id]` | Required | **AKTIF** (deskripsi tes publik, tanpa `checkConfig` / SEC-08) | 10+ |
| POST | `/api/submissions` | Required | Digantikan `/api/exercise/[id]/submit` | — |
| GET | `/api/submissions?exerciseId=` | Required | **AKTIF** (riwayat submission) | 8 |
| GET | `/api/search?q=` | Public | **AKTIF** (Command Palette `Ctrl+K`) | 10+ |
| PATCH | `/api/account` | Required | **AKTIF** (nama tampilan & rotasi password) | 10+ |
| GET | `/api/account/export` | Required | **AKTIF** (unduhan JSON arsip data akun & progres) | 10+ |
| GET | `/api/dashboard` | Required | **AKTIF** (telemetri progres & sertifikat user) | 10+ |
| GET | `/api/verify?code=` | Public | **AKTIF** (verifikasi publik keaslian kode sertifikat `JCH-...`) | 10+ |
| GET | `/api/health` | Public | **AKTIF** (probe status operasional & konektivitas DB) | 10+ |
| \* | `/api/admin/*` | ADMIN | Digantikan Server Component `/admin` (RBAC) | 10+ |

---

## Endpoint Autentikasi

Auth.js menangani endpoint berikut secara otomatis:

| Method | Path | Keterangan |
|---|---|---|
| POST | `/api/auth/signin` | Login (email/password) |
| POST | `/api/auth/signout` | Logout |
| GET | `/api/auth/session` | Cek sesi aktif |
| GET | `/api/auth/csrf` | Token CSRF |
| POST | `/api/auth/callback/credentials` | Callback kredensial |

### POST /api/auth/register
**Status: AKTIF** · **Auth:** Public · **Rate limit: 5 request/menit per IP**

**Request:**
```json
{
  "name": "string (min 2, max 100, di-trim)",
  "email": "string (email valid, lowercase, di-trim)",
  "password": "string (min 8, max 72)"
}
```

**Response 201:**
```json
{ "message": "Akun berhasil dibuat." }
```

**Response 400:** `{ "message": "Data tidak valid. Periksa kembali isian kamu." }`
**Response 409:** `{ "message": "Akun dengan email ini sudah terdaftar." }`
**Response 429:** `{ "message": "Terlalu banyak permintaan pendaftaran. Silakan coba lagi beberapa saat." }`
**Response 500:** `{ "message": "Terjadi kesalahan server. Silakan coba lagi." }`

**Notes:**
- Password di-hash dengan bcrypt cost factor 12 sebelum disimpan.
- **Proteksi Waktu (SEC-11):** Response 409 menjalankan hashing dummy konstan untuk mencegah kebocoran keberadaan email melalui *timing attack*.
- **Rate Limit (SEC-03):** 5 request/menit per IP via `RateLimiter` sliding-window in-memory dengan header `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, dan `X-RateLimit-Reset`.

### PATCH /api/account
**Status: AKTIF** · **Auth:** Required · **Rate limit: 10 request/menit per user+IP**

Memperbarui nama tampilan sertifikat atau mengganti password akun milik pengguna sendiri (`session.user.id`).

**Request (Perbarui Nama Tampilan):**
```json
{
  "action": "profile",
  "name": "string (min 2, max 100, di-trim, karakter kontrol dihapus)"
}
```

**Request (Rotasi Password):**
```json
{
  "action": "password",
  "currentPassword": "string (wajib cocok dengan passwordHash saat ini)",
  "newPassword": "string (min 8, max 72, wajib berbeda dari currentPassword)"
}
```

**Response 200:**
- Profil: `{ "message": "Nama tampilan berhasil diperbarui.", "name": "Rimba Pratama" }`
- Password: `{ "message": "Password berhasil diperbarui." }`

**Response 400 / 401 / 429 / 500:**
- 400 `{ "message": "Password saat ini tidak sesuai." }` (atau pesan validasi Zod)
- 401 `{ "message": "Harus login dulu." }`
- 429 `{ "message": "Terlalu banyak perubahan akun. Silakan coba lagi sebentar." }`
- 500 `{ "message": "Terjadi kesalahan server. Silakan coba lagi." }`

---

## Endpoint Progres

### POST /api/progress
**Status: ADA** · **Auth:** Required

Tandai pelajaran selesai (atau catat `lastViewedAt`).

**Request:**
```json
{
  "lessonId": "cuid",
  "completed": "boolean (opsional, default false)"
}
```

**Response 200:**
```json
{ "message": "Progres disimpan.", "progress": { "...": "LessonProgress" } }
```

**Response 400 / 401 / 404:**
- 400 `{ "message": "Data tidak valid." }`
- 401 `{ "message": "Harus login dulu." }`
- 404 `{ "message": "Pelajaran tidak ditemukan." }`

**Notes:**
- Server memverifikasi `lessonId` valid dan auto-enroll pengguna ke kursus terkait.
- `userId` selalu diambil dari sesi — klien **tidak** bisa menulis progres pengguna lain.
- `completedAt` hanya diisi saat `completed: true` (tidak pernah di-reset menjadi null).

### GET /api/progress
**Status: ADA** · **Auth:** Required

Query: `?lessonId=<cuid>` **atau** `?courseId=<cuid>` (salah satu wajib).

**Response 200 (`lessonId`):**
```json
{ "progress": { "lessonId": "cuid", "completed": true, "completedAt": "...", "lastViewedAt": "..." } }
```

**Response 200 (`courseId`):**
```json
{ "progress": [ { "lessonId": "cuid", "completed": true, "completedAt": "..." } ] }
```

**Response 400:** `{ "message": "Butuh lessonId atau courseId." }`
**Response 401:** `{ "message": "Harus login dulu." }`

**Notes:**
- Semua baris difilter `userId` dari sesi. Tidak ada endpoint untuk membaca progres user lain.
- Error 404 tidak pernah dikembalikan di sini — progres yang tidak ada menghasilkan `null`.

---

## Endpoint Submission Latihan

### POST /api/exercise/[id]/submit
**Status: AKTIF & SERVER-OTORITATIF (v1.1)** · **Auth:** Required

Mengirim kode latihan pengguna ke server untuk dievaluasi secara otoritatif oleh server-side grader.

**Request:**
```json
{
  "exerciseId": "cuid (opsional, bila dikirim wajib cocok dengan [id] di path)",
  "codeHtml": "string (opsional, maks maxCodeBytes / 50KB)",
  "codeCss": "string (opsional, maks maxCodeBytes / 50KB)",
  "codeJs": "string (opsional, maks maxCodeBytes / 50KB)",
  "hintsUsed": "integer (opsional, 0..20, default 0)"
}
```

**Response 200:**
```json
{
  "message": "Selamat, semua test lulus! 🎉",
  "score": 100,
  "passed": true,
  "testsTotal": 2,
  "testsPassed": 2,
  "testResults": [
    {
      "testId": "cuid",
      "slug": "h1-exists",
      "description": "Ada elemen `<h1>` di dalam dokumen",
      "passed": true
    }
  ],
  "lessonCompleted": true,
  "submissionId": "cuid"
}
```

**Response 400 / 401 / 404 / 413 / 429:**
- 400 `{ "message": "Data tidak valid." }`
- 401 `{ "message": "Harus login dulu." }`
- 404 `{ "message": "Exercise tidak ditemukan." }`
- 413 `{ "message": "Ukuran kode melebihi batas maksimum (10240 bytes)." }`
- 429 `{ "message": "Terlalu banyak permintaan evaluasi kode. Tunggu beberapa saat." }`

**Notes:**
- **Rate Limit (SEC-03):** 30 requests/menit per user/IP via in-memory sliding-window limiter.
- **Server-Otoritatif:** Skor dan status kelulusan dihitung di sisi server via `src/lib/server-grader.ts` (JSDOM parsing terisolasi tanpa eksekusi script).
- Input hasil penilaian dari klien tidak dipercaya server (menutup celah SEC-07).
- Kode pengguna disimpan ke tabel `ExerciseSubmission` (`codeHtml`, `codeCss`, `codeJs`) bersama hasil per tes (`testResults`).
- Auto-enrollment dan auto-completion pelajaran tetap aktif saat semua latihan lulus.

### GET /api/submissions?exerciseId=[id]&limit=[number]
**Status: AKTIF** · **Auth:** Required

Mengambil riwayat submission latihan milik pengguna sendiri. **Hanya** submission milik pemohon (`userId === session.user.id`) yang dikembalikan (memenuhi OWASP A01 / Broken Access Control).

**Query Params:**
- `exerciseId` (opsional, string cuid): Filter riwayat untuk latihan tertentu.
- `limit` (opsional, number, default 20, maks 100): Jumlah riwayat yang dikembalikan.

**Response 200:**
```json
{
  "submissions": [
    {
      "id": "cuid",
      "exerciseId": "cuid",
      "score": 100,
      "passed": true,
      "testsTotal": 2,
      "testsPassed": 2,
      "hintsUsed": 0,
      "codeHtml": "<h1>Halo</h1>",
      "codeCss": "",
      "codeJs": "",
      "testResults": [
        {
          "testId": "cuid",
          "slug": "h1-exists",
          "description": "Ada elemen `<h1>` di dalam dokumen",
          "passed": true
        }
      ],
      "submittedAt": "2026-10-23T10:00:00.000Z",
      "exercise": {
        "id": "cuid",
        "slug": "heading-html",
        "title": "Membuat Heading",
        "type": "HTML",
        "lesson": {
          "id": "cuid",
          "slug": "tag-heading",
          "title": "Tag Heading",
          "module": {
            "id": "cuid",
            "title": "HTML Dasar",
            "course": {
              "id": "cuid",
              "slug": "html-dasar",
              "title": "HTML Dasar"
            }
          }
        }
      }
    }
  ]
}
```

**Response 401 / 500:**
- 401 `{ "message": "Harus login dulu." }`
- 500 `{ "message": "Terjadi kesalahan server. Silakan coba lagi." }`

---

## Endpoint Pencarian Kurikulum

### GET /api/search?q=[query]
**Status: AKTIF** · **Auth:** Public · **Rate limit: 60 request/menit per IP**

Digunakan oleh Global Command Palette (`Ctrl+K` / `Cmd+K`) untuk mencari kursus, pelajaran, dan latihan terpublikasi secara cepat.

**Query Params:**
- `q` (string, di-trim, maks 80 karakter): Kata kunci pencarian. Jika kurang dari 2 karakter, mengembalikan `{ "results": [] }` tanpa menyentuh database.

**Response 200:**
```json
{
  "results": [
    {
      "kind": "course",
      "id": "cuid",
      "title": "HTML Dasar",
      "subtitle": "Fondasi struktur halaman web modern",
      "href": "/courses/html-dasar",
      "badge": "BEGINNER"
    },
    {
      "kind": "lesson",
      "id": "cuid",
      "title": "Menyusun Tabel Data dengan HTML",
      "subtitle": "HTML Dasar · Bab 4: List, Tabel, dan Formulir",
      "href": "/learn/html-dasar/tabel-html-dasar",
      "badge": "PELAJARAN"
    },
    {
      "kind": "exercise",
      "id": "cuid",
      "title": "Buat Tabel Jadwal Belajar",
      "subtitle": "Latihan · Menyusun Tabel Data dengan HTML",
      "href": "/exercise/cuid",
      "badge": "HTML"
    }
  ]
}
```

**Response 400 / 429 / 500:**
- 400 `{ "message": "Parameter pencarian tidak valid." }`
- 429 `{ "message": "Terlalu banyak pencarian. Tunggu sebentar." }`
- 500 `{ "message": "Gagal memuat hasil pencarian." }`

**Notes:**
- Hanya mengembalikan konten dengan `course.published = true` dan `lesson.published = true`.
- Tabel `ExerciseTest` (`checkConfig` / solusi) **tidak pernah** di-query atau diekspos di endpoint ini.

---

## Endpoint Konten Kurikulum Publik

### GET /api/courses
**Status: AKTIF** · **Auth:** Public · **Rate limit: 60 request/menit per IP**

Mengembalikan daftar seluruh kursus `published: true` beserta outline modul, pelajaran terpublikasi, serta hitungan `moduleCount` dan `lessonCount`.

### GET /api/courses/[slug]
**Status: AKTIF** · **Auth:** Public · **Rate limit: 60 request/menit per IP**

Mengembalikan detail kursus terpublikasi berdasarkan `slug` (divalidasi Zod `^[a-z0-9-]+$`), termasuk daftar modul, pelajaran, dan metadata latihan (`id`, `slug`, `title`, `type`, `order`). Aturan `ExerciseTest` (`checkConfig`) **tidak pernah** disertakan dalam respons ini (menegakkan SEC-08).

### GET /api/lessons/[slug]
**Status: AKTIF** · **Auth:** Public · **Rate limit: 60 request/menit per IP**

Mengembalikan detail pelajaran terpublikasi berdasarkan `slug` (`^[a-z0-9-]+$`), termasuk konten Markdown, contoh kode, informasi modul/kursus induk, dan daftar metadata latihan tanpa menyertakan `ExerciseTest` (`checkConfig`) (SEC-08).

### GET /api/exercises/[id]
**Status: AKTIF** · **Auth:** Required · **Rate limit: 60 request/menit per user+IP**

Mengembalikan detail latihan berdasarkan `id` untuk pengguna yang sudah login, termasuk `instructions`, `starterCode`, `type`, `maxCodeBytes`, dan deskripsi publik tes (`id`, `slug`, `description`, `order`). Field rahasia `checkType` dan `checkConfig` **tidak pernah** disertakan (menegakkan SEC-08).

### GET /api/dashboard
**Status: AKTIF** · **Auth:** Required

Mengembalikan ringkasan statistik belajar (`stats`: `enrolledCourses`, `completedLessons`, `passedExercises`, `earnedCertificates`), progres tiap kursus beserta kode seri sertifikat (`enrollments`), dan 10 riwayat submission terbaru (`recentSubmissions`) yang diisolasi ketat berdasarkan `session.user.id` (OWASP A01).

### GET /api/account/export
**Status: AKTIF** · **Auth:** Required · **Rate limit: 10 request/menit per user+IP**

Mengunduh arsip portabilitas data akun pengguna (`jchrimba-akun-data.json`) berisi profil akun (tanpa `passwordHash`), pangkat & lencana gamifikasi, daftar sertifikat, progres pelajaran, dan riwayat submission milik `session.user.id` (OWASP A01 & A02).

### GET /api/verify?code=[code]
**Status: AKTIF** · **Auth:** Public · **Rate limit: 60 request/menit per IP**

Memverifikasi keaslian Nomor Registrasi Seri sertifikat (`JCH-...`) atau tautan sertifikat secara publik. Mengembalikan HTTP `200` (`{ "valid": true, "certificate": { ... } }`) tanpa mengekspos alamat email penerima, atau HTTP `404` (`{ "valid": false }`) bila tidak ditemukan.

### GET /api/health
**Status: AKTIF** · **Auth:** Public · **Rate limit: 60 request/menit per IP**

Memeriksa kesiapan aplikasi dan konektivitas PostgreSQL (`SELECT 1`). Mengembalikan HTTP `200` (`{ "status": "ok", "database": "connected" }`) saat sehat, atau HTTP `503` (`{ "status": "degraded", "database": "unreachable" }`) tanpa membocorkan detail kredensial/host internal.

---

## CHANGELOG API

| Tanggal | Versi | Perubahan | Oleh |
|---|---|---|---|
| 2026-10-19 | 0.1.0 | Kontrak awal MVP | Orang 1 |
| 2026-10-21 | 0.1.1 | **Rekonsiliasi dengan implementasi aktual.** | Orang 1 |
| 2026-10-30 | 0.2.0 | Menambahkan `GET /api/search?q=` (rate-limited 60 req/menit/IP, tervalidasi Zod, untuk Global Command Palette `Ctrl+K`) serta field telemetri `hintsUsed` dan validasi kecocokan `exerciseId` pada `POST /api/exercise/[id]/submit`. | Orang 1 |
| 2026-10-31 | 0.3.0 | Menambahkan `PATCH /api/account` (pembaruan nama tampilan & rotasi password bcrypt), sinkronisasi kelulusan kursus otomatis (`courseCompleted`, `certificateId`), sertifikat verifikasi publik `/certificates/[id]`, dan panel RBAC `/admin`. | Orang 1 |
| 2026-11-05 | 0.4.0 | Menambahkan `GET /api/courses` dan `GET /api/courses/[slug]` (kurikulum publik aman tanpa `ExerciseTest`), serta suite pengujian integrasi penuh untuk `/api/exercise/[id]/submit`, `/api/progress`, `/api/courses`, dan `src/proxy.ts`. | Orang 1 |
| 2026-11-06 | 0.5.0 | Mengaktifkan `GET /api/lessons/[slug]`, `GET /api/exercises/[id]` (SEC-08 safe), dan `GET /api/dashboard` (OWASP A01 user-isolated) beserta unit/integration test-nya. | Orang 1 |
| 2026-11-07 | 0.6.0 | Menambahkan `GET /api/account/export` (portabilitas data akun terisolasi) dan `GET /api/health` (probe konektivitas database produksi). | Orang 1 |

*Setiap perubahan yang breaking harus diberitahukan ke Orang 2 sebelum di-merge.*
