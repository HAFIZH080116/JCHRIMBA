# API-CONTRACT.md — Kontrak API JCHRIMBA

> Semua endpoint berada di bawah `/api/`.
> Semua request dan response menggunakan JSON kecuali disebutkan lain.
> Versi API: v1 (implisit di path, belum ada prefix /v1 di MVP).
> Perubahan kontrak harus dicatat di bagian CHANGELOG dan diberitahukan ke Orang 2.

---

## Konvensi Umum

### Autentikasi
- Sesi berbasis cookie (HttpOnly, Secure, SameSite=Lax) dikelola Auth.js.
- Endpoint yang memerlukan auth akan mengembalikan `401` jika sesi tidak ada.
- Endpoint yang memerlukan ownership akan mengembalikan `403` jika resource bukan milik pengguna.

### Format Error

```json
{
  "error": "Pesan error yang aman untuk pengguna",
  "code": "ERROR_CODE"
}
```

Tidak ada stack trace, query SQL, atau detail internal di response.

### Kode Status HTTP

| Kode | Makna |
|---|---|
| 200 | OK — request berhasil |
| 201 | Created — resource baru dibuat |
| 400 | Bad Request — validasi input gagal |
| 401 | Unauthorized — belum login |
| 403 | Forbidden — tidak punya akses |
| 404 | Not Found — resource tidak ditemukan |
| 409 | Conflict — resource sudah ada (misal: sudah enrollment) |
| 413 | Payload Too Large — kode melebihi batas ukuran |
| 429 | Too Many Requests — rate limit tercapai |
| 500 | Internal Server Error — error server (log internal, jangan ekspos detail) |

---

## Endpoint Autentikasi

Auth.js menangani endpoint berikut secara otomatis:

| Method | Path | Keterangan |
|---|---|---|
| POST | `/api/auth/signin` | Login (email/password atau OAuth) |
| POST | `/api/auth/signout` | Logout |
| GET | `/api/auth/session` | Cek sesi aktif |
| POST | `/api/auth/callback/[provider]` | OAuth callback |

Registrasi email/password (jika digunakan):
| Method | Path | Auth | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Daftar akun baru |

**Request register:**
```json
{
  "name": "string (min 2, max 50)",
  "email": "string (valid email, max 255)",
  "password": "string (min 8, max 72)"
}
```
**Response 201:**
```json
{ "message": "Akun berhasil dibuat. Silakan masuk." }
```
**Notes:**
- Password di-hash dengan bcrypt sebelum disimpan.
- Pesan error tidak membocorkan apakah email sudah terdaftar.
- Rate limit: 5 request/menit per IP.

---

## Endpoint Kursus

### GET /api/courses
**Auth:** Public  
**Deskripsi:** Daftar semua kursus yang published.

**Response 200:**
```json
{
  "courses": [
    {
      "id": "string",
      "slug": "string",
      "title": "string",
      "description": "string",
      "thumbnail": "string | null",
      "level": "BEGINNER | INTERMEDIATE | ADVANCED",
      "moduleCount": "number",
      "lessonCount": "number"
    }
  ]
}
```

### GET /api/courses/[slug]
**Auth:** Public  
**Deskripsi:** Detail satu kursus beserta modul dan daftar pelajaran.

**Response 200:**
```json
{
  "course": {
    "id": "string",
    "slug": "string",
    "title": "string",
    "description": "string",
    "level": "string",
    "modules": [
      {
        "id": "string",
        "slug": "string",
        "title": "string",
        "order": "number",
        "lessons": [
          {
            "id": "string",
            "slug": "string",
            "title": "string",
            "order": "number"
          }
        ]
      }
    ]
  }
}
```

---

## Endpoint Pelajaran

### GET /api/lessons/[slug]
**Auth:** Public (konten pelajaran publik); progres memerlukan auth  
**Deskripsi:** Konten lengkap satu pelajaran.

**Response 200:**
```json
{
  "lesson": {
    "id": "string",
    "slug": "string",
    "title": "string",
    "objective": "string",
    "content": "string (Markdown)",
    "codeExample": "string | null",
    "starterCode": "string | null",
    "youtubeId": "string | null",
    "version": "string",
    "prevLesson": { "slug": "string", "title": "string" } ,
    "nextLesson": { "slug": "string", "title": "string" }
  }
}
```

**Notes:**
- `youtubeId` adalah ID YouTube saja (bukan URL penuh). Embed dilakukan di frontend.
- ExerciseTest TIDAK disertakan dalam response ini.

---

## Endpoint Progres

### GET /api/progress/[courseSlug]
**Auth:** Required  
**Deskripsi:** Progres pengguna yang sedang login pada kursus tertentu.

**Response 200:**
```json
{
  "enrollment": {
    "enrolledAt": "datetime",
    "completedAt": "datetime | null"
  },
  "lessons": [
    {
      "lessonId": "string",
      "completed": "boolean",
      "completedAt": "datetime | null",
      "lastViewedAt": "datetime | null"
    }
  ],
  "percentComplete": "number (0-100)"
}
```

### POST /api/progress/lesson
**Auth:** Required  
**Deskripsi:** Tandai pelajaran sebagai selesai atau update lastViewedAt.

**Request:**
```json
{
  "lessonId": "string",
  "completed": "boolean"
}
```

**Response 200:**
```json
{ "message": "Progres disimpan." }
```

**Notes:**
- Server memverifikasi bahwa lessonId valid dan pengguna terdaftar di kursus terkait.
- Pengguna tidak bisa mengubah progres pengguna lain.

---

## Endpoint Submission Latihan

### GET /api/exercises/[id]
**Auth:** Required  
**Deskripsi:** Data latihan (instruksi, starterCode). ExerciseTest TIDAK dikembalikan.

**Response 200:**
```json
{
  "exercise": {
    "id": "string",
    "title": "string",
    "instructions": "string (Markdown)",
    "starterCode": "string | null",
    "type": "HTML | CSS | JS | MULTI",
    "maxCodeBytes": "number"
  }
}
```

### POST /api/submissions
**Auth:** Required  
**Deskripsi:** Kirim kode untuk dinilai server.

**Request:**
```json
{
  "exerciseId": "string",
  "codeHtml": "string | null (max maxCodeBytes)",
  "codeCss": "string | null (max maxCodeBytes)",
  "codeJs": "string | null (max maxCodeBytes)"
}
```

**Response 200:**
```json
{
  "submission": {
    "id": "string",
    "passed": "boolean",
    "score": "number",
    "testResults": [
      {
        "testId": "string",
        "description": "string",
        "passed": "boolean",
        "feedback": "string | null"
      }
    ]
  }
}
```

**Notes:**
- Ukuran total kode dibatasi (default: 50 KB per field, konfigurasi di env).
- Rate limit: 10 request/menit per pengguna.
- Skor dihitung SELURUHNYA di server. Klien tidak bisa mempengaruhi skor.
- ExerciseTest tidak pernah dikembalikan ke klien.

### GET /api/submissions?exerciseId=[id]
**Auth:** Required  
**Deskripsi:** Riwayat submission pengguna untuk satu latihan.

**Response 200:**
```json
{
  "submissions": [
    {
      "id": "string",
      "passed": "boolean",
      "score": "number",
      "submittedAt": "datetime",
      "hintsUsed": "number"
    }
  ]
}
```

---

## Endpoint Dashboard

### GET /api/dashboard
**Auth:** Required  
**Deskripsi:** Data untuk halaman dashboard pengguna.

**Response 200:**
```json
{
  "lastLesson": {
    "lessonSlug": "string",
    "lessonTitle": "string",
    "courseTitle": "string",
    "lastViewedAt": "datetime"
  },
  "enrollments": [
    {
      "courseSlug": "string",
      "courseTitle": "string",
      "percentComplete": "number"
    }
  ]
}
```

---

## Endpoint Admin (Fase Lanjut — Tidak Dibangun di MVP)

Dokumentasikan di sini sebelum implementasi:
- `GET/POST/PUT/DELETE /api/admin/courses`
- `GET/POST/PUT/DELETE /api/admin/lessons`
- Akses dibatasi hanya untuk role ADMIN.

---

## CHANGELOG API

| Tanggal | Versi | Perubahan | Oleh |
|---|---|---|---|
| 2026-10-19 | 0.1.0 | Kontrak awal MVP | Orang 1 |

*Setiap perubahan yang breaking harus diberitahukan ke Orang 2 sebelum di-merge.*
