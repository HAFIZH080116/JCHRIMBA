# Panduan Deployment & Operasional JCHRIMBA

Dokumen ini menjelaskan prosedur deployment aplikasi **JCHRIMBA** ke lingkungan produksi (Vercel + Neon PostgreSQL).

---

## 1. Arsitektur Produksi

- **Platform Web**: Vercel (Next.js 16 dengan Turbopack)
- **Database**: Neon (Serverless PostgreSQL)
- **Autentikasi**: Auth.js v5 (JWT session cookie)
- **Sandbox Preview**: Iframe terisolasi (`sandbox="allow-scripts"`, CSP `connect-src 'none'`)
- **Penilai Latihan**: Server-authoritative Tier-1 grader via JSDOM terisolasi

---

## 2. Persiapan Environment Variables

Konfigurasikan variabel environment berikut di dashboard Vercel (**Project Settings > Environment Variables**):

| Nama Variabel | Wajib | Keterangan | Contoh Nilai |
|---|---|---|---|
| `DATABASE_URL` | Ya | URL koneksi Neon PostgreSQL dengan parameter SSL | `postgresql://user:pass@ep-xyz.neon.tech/neondb?sslmode=require` |
| `AUTH_SECRET` | Ya | Secret 32+ karakter acak untuk enkripsi JWT cookie | Dihasilkan via `npx auth secret` atau `openssl rand -base64 33` |
| `NEXTAUTH_URL` | Opsional | URL domain produksi | `https://jchrimba.vercel.app` |
| `SEED_ADMIN_EMAIL` | Opsional | Email pengguna produksi yang dipromosikan ke `ADMIN` saat `npm run db:seed` | `admin@domain.com` |
| `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` | Opsional | Mengaktifkan tombol "Masuk dengan Google" secara otomatis di `/login` | — |
| `AUTH_GITHUB_ID` & `AUTH_GITHUB_SECRET` | Opsional | Mengaktifkan tombol "Masuk dengan GitHub" secara otomatis di `/login` | — |
| `NODE_ENV` | Ya | Lingkungan aplikasi | `production` |

> [!CAUTION]
> Jangan pernah meng-commit file `.env` atau nilai secret ke repository git.

---

## 3. Langkah Deployment

### Langkah 1: Setup Database Neon
1. Buat proyek baru di [Neon Console](https://console.neon.tech).
2. Salin string koneksi pooled atau direct (`DATABASE_URL`).
3. Jalankan migrasi Prisma dari mesin lokal (atau via pipeline CI):
   ```bash
   npm run db:migrate:deploy
   ```
4. Jalankan seed data materi awal:
   ```bash
   npm run db:seed
   ```
   *(Catatan: Script `postinstall` di `package.json` otomatis menjalankan `prisma generate` saat Vercel mengeksekusi `npm ci`.)*

### Langkah 2: Hubungkan Repository ke Vercel
1. Masuk ke [Vercel](https://vercel.com) dan impor repository GitHub `HAFIZH080116/JCHRIMBA`.
2. Framework Preset: **Next.js**.
3. Masukkan Environment Variables (`DATABASE_URL`, `AUTH_SECRET`).
4. Klik **Deploy**.

### Langkah 3: Build & Output Settings di Vercel
- **Build Command**: `npm run build`
- **Output Directory**: `.next`
- **Install Command**: `npm ci`

---

## 4. Checklist Verifikasi Pasca-Deploy (Smoke Testing)

Setelah proses deployment selesai di Vercel, lakukan verifikasi berikut pada URL produksi:

0. **Healthcheck Endpoint**:
   - Buka `/api/health` dan pastikan respons HTTP `200` mengembalikan `{"status":"ok","database":"connected"}`.
1. **Landing Page**:
   - Buka `/` dan pastikan tampilan hero, fitur, dan katalog kursus termuat dengan baik.
2. **Katalog & Materi**:
   - Buka `/courses` dan periksa apakah kursus HTML Dasar, CSS Dasar, dan JavaScript Dasar muncul.
   - Buka salah satu materi di `/courses/html-dasar`.
3. **Autentikasi**:
   - Daftar akun baru di `/register`.
   - Pastikan auto-login berhasil dan dialihkan ke `/dashboard`.
   - Coba logout dan login kembali di `/login`.
4. **Editor & Evaluasi Latihan**:
   - Buka salah satu latihan di `/exercise/[id]`.
   - Masukkan kode latihan dan klik "Cek Kode".
   - Pastikan penilaian server berjalan dan status lulus tersimpan.
5. **Dashboard & Riwayat**:
   - Buka `/dashboard` dan pastikan riwayat submission yang baru dikerjakan muncul di daftar riwayat latihan.

---

## 5. Prosedur Maintenance & Update Konten

### Menambah atau Mengubah Materi Pelajaran
Orang 2 dapat menambah modul, pelajaran, atau latihan baru langsung melalui file JSON di folder `content/courses/` sesuai petunjuk di `CONTENT-GUIDE.md`:
1. Buat branch baru: `content/nama-materi`.
2. Tambahkan file JSON materi di `content/courses/`.
3. Buka Pull Request dan pastikan CI lulus.
4. Setelah di-merge ke `main`, jalankan perintah seed di database produksi:
   ```bash
   npm run db:seed
   ```

---

## 6. Prosedur Darurat & Rollback

- **Rollback Versi di Vercel**: Buka tab **Deployments** di Vercel Dashboard, pilih deployment stabil sebelumnya, dan klik **Promote to Production**.
- **Backup & Restore Database**: Neon menyediakan fitur *point-in-time restore* (PITR) dan *branching*. Buat branch baru di Neon sebelum menjalankan migrasi schema yang besar.
