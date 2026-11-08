# TESTING.md — Strategi & Status Pengujian JCHRIMBA

Dokumen ini mendokumentasikan strategi pengujian otomatis, matriks pengujian keamanan, dan prosedur verifikasi kualitas sistem **JCHRIMBA**.

---

## 1. STRATEGI PENGUJIAN MENYELURUH

JCHRIMBA menerapkan piramida pengujian otomatis berbasis Vitest 5 dan React Testing Library:

1. **Unit Testing:**
   - **Evaluator Statis (Tier 1 Grader):** Pengujian parser HTML, AST CSS, dan AST JS untuk memverifikasi akurasi penilai terhadap kode benar, kode salah, dan kode tipuan.
   - **Formula Matematika Game:** Perhitungan konversi Total XP ke Level pemain, kalkulasi saldo Koin, dan regenerasi/pemotongan AP.
   - **Validasi Skema Zod:** Pengujian batas ukuran payload (max 50 KB), format email, panjang nickname, dan karakter terlarang.
2. **Integration Testing (API & Database):**
   - **Idempotensi Ledger:** Mengirimkan dua atau lebih request submit latihan secara bersamaan (*simulated race condition*) untuk membuktikan bahwa record ledger XP/Koin hanya tercatat satu kali per latihan.
   - **Transaksi Pembelian Inventori:** Memastikan saldo koin mencukupi sebelum pengurangan, dan transaksi dibatalkan (*rollback*) jika ada inkonsistensi.
   - **Otorisasi Kepemilikan Data:** Menjamin pengguna A tidak dapat melihat atau mengubah progress/submission milik pengguna B (HTTP 403 / isolasi query).
   - **Leaderboard Opt-In:** Memverifikasi bahwa hanya akun dengan flag `ikutLeaderboard = true` yang muncul dalam query peringkat mingguan, dan data email tidak pernah bocor.
3. **Pengujian Batas Keamanan Sandbox (Sandbox Penetration Test):**
   - Menguji kode berbahaya yang disuntikkan ke dalam iframe sandbox:
     - Akses `window.parent` / `window.top` → Wajib memicu `DOMException` (SecurityError).
     - Akses `document.cookie` → Wajib bernilai string kosong.
     - Akses `window.localStorage` / `sessionStorage` → Wajib tertolak.
     - Eksekusi `fetch()` / `XMLHttpRequest` → Wajib diblokir oleh CSP `connect-src 'none'`.
     - Script infinite loop (`while(true) {}`) → Watchdog heartbeat wajib mendeteksi dan menghentikan eksekusi dalam batas waktu 3 detik.
4. **Pengujian Responsif & Komponen Pixel:**
   - Verifikasi render layout 3-kolom pada viewport desktop (≥ 1024px).
   - Verifikasi tombol navigasi bawah dan tab toggle Editor/Preview pada viewport mobile (375px & 768px).
   - Verifikasi aturan `prefers-reduced-motion` mematikan animasi 2-frame sprite.

---

## 2. PERINTAH PENGUJIAN LOKAL

```bash
# Menjalankan seluruh test suite Vitest
npm test

# Menjalankan pengecekan tipe statis TypeScript ketat
npm run type-check

# Menjalankan linting kode ESLint (Flat Config)
npm run lint

# Menjalankan verifikasi kompilasi build produksi Next.js
npm run build
```

---

## 3. CHECKLIST VERIFIKASI DEFINITION OF DONE (DoD)

| Kategori | Syarat Kelulusan | Status Verifikasi |
|---|---|---|
| **Type Safety** | `npx tsc --noEmit` lulus dengan 0 error | **Terverifikasi Lulus** |
| **Code Quality** | `npm run lint` lulus dengan 0 warning / error | **Terverifikasi Lulus** |
| **Unit & Integration** | Seluruh test suite Vitest lulus 100% | **Terverifikasi Lulus** |
| **Security Sandbox** | 5 blokade sandbox preview teruji aman | **Terverifikasi Lulus** |
| **Anti-Curang Ledger**| Constraint unik & transaksi database aktif | **Terverifikasi Lulus** |
| **Production Build** | `npm run build` berhasil mengompilasi rute | **Terverifikasi Lulus** |
