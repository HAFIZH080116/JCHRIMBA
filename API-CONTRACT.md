# API-CONTRACT.md — Kontrak API JCHRIMBA (Pixel RPG)

> Semua endpoint berada di bawah prefix `/api/`.  
> Semua request dan response bertipe JSON (`application/json`).  
> Versi API: v1 (implisit).  
> Autentikasi: Sesi cookie HttpOnly (`SameSite=Lax`, `Secure` pada produksi) dikelola Auth.js v5.

---

## 1. Konvensi Umum

### 1.1 Format Response Sukses
```json
{
  "success": true,
  "data": { ... }
}
```

### 1.2 Format Response Error
```json
{
  "error": "Pesan error yang aman bagi pengguna",
  "code": "BAD_REQUEST | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | RATE_LIMITED | SERVER_ERROR"
}
```
*Tidak ada stack trace, query SQL, atau detail internal yang dibocorkan ke klien.*

### 1.3 Kode Status HTTP
| Kode | Makna | Kondisi Penggunaan |
|---|---|---|
| `200` | OK | Permintaan berhasil diproses |
| `201` | Created | Resource baru berhasil dibuat |
| `400` | Bad Request | Validasi skema Zod gagal |
| `401` | Unauthorized | Pengguna belum login |
| `403` | Forbidden | Resource bukan milik pengguna |
| `404` | Not Found | Entitas (stage, dunia, item) tidak ditemukan |
| `409` | Conflict | Data duplikat (misal: email atau nickname sudah dipakai) |
| `413` | Payload Too Large | Ukuran kode melebihi batas (50 KB) |
| `429` | Too Many Requests | Melebihi batas frekuensi rate limit |
| `500` | Internal Server Error | Kesalahan internal server (dilog secara aman) |

---

## 2. Ringkasan Endpoint

| Method | Path | Auth | Rate Limit | Deskripsi |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | 5 req / menit | Pendaftaran akun baru |
| `GET/POST`| `/api/auth/[...nextauth]` | Public | 10 req / menit | Autentikasi sesi Auth.js |
| `GET` | `/api/player/profile` | Required | 60 req / menit | Ambil profil, level, XP, AP, & koin |
| `PATCH`| `/api/player/profile` | Required | 10 req / menit | Perbarui nickname atau avatar skin aktif |
| `GET` | `/api/worlds` | Public | 60 req / menit | Daftar dunia game aktif |
| `GET` | `/api/worlds/[slug]` | Public | 60 req / menit | Rincian dunia & daftar stage quest |
| `GET` | `/api/stages/[slug]` | Public | 60 req / menit | Konten stage & materi (tanpa test config) |
| `POST` | `/api/exercise/[id]/submit` | Required | 30 req / menit | Evaluasi kode Tier-1 & ganjaran ledger |
| `POST` | `/api/exercise/[id]/hints` | Required | 15 req / menit | Buka petunjuk stage & kurangi AP di server |
| `GET` | `/api/inventory` | Required | 60 req / menit | Katalog kosmetik & item yang dimiliki |
| `POST` | `/api/inventory/purchase` | Required | 15 req / menit | Beli skin kosmetik via transaksi koin |
| `POST` | `/api/inventory/equip` | Required | 30 req / menit | Pakai skin avatar pada profil |
| `GET` | `/api/leaderboard` | Public | 30 req / menit | Peringkat mingguan pemain opt-in |
| `PATCH`| `/api/account` | Required | 10 req / menit | Ganti nama akun / password |
| `GET` | `/api/account/export` | Required | 5 req / jam | Unduh arsip data pemain (UU PDP) |
| `DELETE`| `/api/account` | Required | 5 req / jam | Hapus akun & data permanen (UU PDP) |
| `GET` | `/api/health` | Public | Unlimited | Probe kesiapan sistem & database |

---

## 3. Rincian Endpoint Inti

### 3.1 POST /api/exercise/[id]/submit
Evaluasi kode server-otoritatif (Tingkat 1) dan pencatatan ganjaran idempoten.

**Request Body:**
```json
{
  "codeHtml": "string (opsional, max 51200 bytes)",
  "codeCss": "string (opsional, max 51200 bytes)",
  "codeJs": "string (opsional, max 51200 bytes)"
}
```

**Response Sukses (200 OK):**
```json
{
  "success": true,
  "passed": true,
  "score": 100,
  "testsTotal": 3,
  "testsPassed": 3,
  "testResults": [
    { "slug": "t1", "description": "Elemen <h1> ada", "passed": true, "error": null }
  ],
  "rewards": {
    "xpEarned": 50,
    "coinsEarned": 20,
    "isFirstCompletion": true,
    "newTotalXp": 150,
    "newLevel": 2
  }
}
```

---

### 3.2 POST /api/exercise/[id]/hints
Membuka petunjuk bertingkat dengan pemotongan AP (Action Points) yang ditegakkan server.

**Request Body:**
```json
{
  "hintIndex": 1
}
```

**Response Sukses (200 OK):**
```json
{
  "success": true,
  "hintIndex": 1,
  "hintText": "Gunakan tag <h1> untuk judul utama.",
  "apRemaining": 80
}
```

---

### 3.3 POST /api/inventory/purchase
Membeli item kosmetik skin preset dalam transaksi atomik database.

**Request Body:**
```json
{
  "itemId": "item_skin_pixel_wizard"
}
```

**Response Sukses (200 OK):**
```json
{
  "success": true,
  "message": "Skin berhasil dibeli!",
  "item": { "id": "item_skin_pixel_wizard", "name": "Penyihir CSS" },
  "coinsRemaining": 120
}
```

---

### 3.4 DELETE /api/account
Menghapus seluruh data pribadi, profil, progres, dan ledger secara permanen (kepatuhan UU PDP No. 27/2022).

**Request Body:**
```json
{
  "confirmPassword": "password_saat_ini"
}
```

**Response Sukses (200 OK):**
```json
{
  "success": true,
  "message": "Akun dan seluruh data Anda telah dihapus secara permanen."
}
```
