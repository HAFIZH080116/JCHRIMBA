# DATABASE-DESIGN.md — Desain Database JCHRIMBA (Pixel RPG)

Dokumen ini mendefinisikan skema data, diagram relasi entitas (ERD), indeks, aturan otorisasi data, dan arsitektur ledger append-only untuk platform game **JCHRIMBA**.

---

## 1. Diagram Relasi Entitas (Mermaid ERD)

```mermaid
erDiagram
    User ||--o| PlayerProfile : "memiliki"
    User ||--o{ Account : "memiliki"
    User ||--o{ Session : "memiliki"
    User ||--o{ StageProgress : "mencatat"
    User ||--o{ ExerciseSubmission : "mengirim"
    User ||--o{ XpLedger : "menerima"
    User ||--o{ CoinLedger : "menerima"
    User ||--o{ UserItem : "mengoleksi"

    World ||--o{ Stage : "memuat"
    Stage ||--o{ Exercise : "memiliki"
    Stage ||--o{ StageProgress : "dilacak"
    Exercise ||--o{ ExerciseTest : "diuji"
    Exercise ||--o{ ExerciseSubmission : "dievaluasi"

    Item ||--o{ UserItem : "dimiliki"

    User {
        string id PK
        string email UK
        string name
        string passwordHash
        enum role "USER | ADMIN"
        datetime createdAt
        datetime updatedAt
    }

    PlayerProfile {
        string id PK
        string userId FK, UK
        string nickname UK
        string avatarPreset
        string currentSkinId
        int level
        int apCurrent
        int apMax
        string currentWorldSlug
        boolean ikutLeaderboard
        datetime createdAt
        datetime updatedAt
    }

    World {
        string id PK
        string slug UK
        string title
        string description
        string themeColor
        int order
        boolean published
        datetime createdAt
        datetime updatedAt
    }

    Stage {
        string id PK
        string worldId FK
        string slug UK
        string title
        string objective
        string dialogNpc
        string content
        string codeExample
        string starterCode
        string youtubeId
        int xpReward
        int coinReward
        int order
        boolean published
        datetime createdAt
        datetime updatedAt
    }

    Exercise {
        string id PK
        string stageId FK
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
        enum checkType "ELEMENT_EXISTS | ELEMENT_TEXT | ATTRIBUTE_VALUE | ELEMENT_COUNT | CSS_PROPERTY | AST_VARIABLE_DECLARED | AST_FUNCTION_DECLARED"
        json checkConfig
        int order
    }

    StageProgress {
        string id PK
        string userId FK
        string stageId FK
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

    XpLedger {
        string id PK
        string userId FK
        int amount
        enum source "STAGE_CLEAR | EXERCISE_PASS | BOSS_CLEAR"
        string sourceId
        datetime createdAt
    }

    CoinLedger {
        string id PK
        string userId FK
        int amount
        enum source "STAGE_CLEAR | EXERCISE_PASS | ITEM_PURCHASE"
        string sourceId
        datetime createdAt
    }

    Item {
        string id PK
        string slug UK
        string name
        string description
        enum category "SKIN | BADGE | TITLE"
        int priceCoins
        json assetConfig
        boolean published
        datetime createdAt
        datetime updatedAt
    }

    UserItem {
        string id PK
        string userId FK
        string itemId FK
        boolean isEquipped
        datetime purchasedAt
    }
```

---

## 2. Prinsip Desain Database & Anti-Curang

### 2.1 Arsitektur Ledger Append-Only (XpLedger & CoinLedger)
- **Klien tidak pernah mengirim skor, XP, atau koin:** Klien hanya mengirimkan berkas kode teks untuk dinilai oleh server.
- **Idempotensi Transaksional:** Setiap pemberian XP atau koin dicatat dalam tabel ledger append-only dengan constraint unik:
  - `XpLedger`: `@@unique([userId, source, sourceId])`
  - `CoinLedger`: `@@unique([userId, source, sourceId])` (untuk ganjaran positif)
- **Pemberian ganjaran dalam satu transaksi database:** Saat evaluasi latihan berhasil (`passed = true`), pembaruan `StageProgress`, penyimpanan `ExerciseSubmission`, penambahan record `XpLedger`, dan penambahan `CoinLedger` dieksekusi dalam satu transaksi atomik Prisma (`$transaction`). Upaya klaim ganda secara bersamaan (*race condition*) akan tertolak otomatis oleh database unique constraint.
- **Nilai Total Diturunkan di Server:** Nilai total XP dan koin pemain dihitung melalui query agregat `SUM(amount)` dari ledger, lalu level pemain diturunkan menggunakan formula matematis server:
  $$\text{Level} = \left\lfloor \frac{\sqrt{\text{Total XP}}}{10} \right\rfloor + 1$$

### 2.2 Inventori & Transaksi Pembelian Item
- Pembelian item kosmetik dicek di server:
  1. Verifikasi saldo koin pengguna dari `SUM(amount)` di `CoinLedger`.
  2. Pastikan pengguna belum memiliki item tersebut (`UserItem` unik `[userId, itemId]`).
  3. Dalam transaksi atomik: masukkan `CoinLedger` bernilai negatif (`-priceCoins`, source `ITEM_PURCHASE`) dan buat entri di `UserItem`.

### 2.3 Aturan Otorisasi Data & Privasi (Data Isolation)
- **Kepemilikan Wajib (Ownership Enforcement):** Setiap operasi baca/tulis data pemain (progress, submission, inventory, catatan) wajib menyertakan filter `userId = session.user.id`.
- **Server-Only Test Rules (SEC-08):** Kolom `checkConfig` pada `ExerciseTest` hanya diakses oleh evaluator server (`server-grader.ts`) dan TIDAK PERNAH dikirim ke browser sebelum atau saat latihan dikerjakan.
- **Pembersihan Data Sensitif:** Tabel `User` tidak pernah menyimpan password dalam teks biasa (wajib hash `bcryptjs` cost 12). Query profil pengguna selalu mengecualikan `passwordHash`.
- **Hak Penghapusan Akun (UU PDP):** Jika pengguna meminta hapus akun, relasi cascade (`onDelete: Cascade`) membersihkan seluruh data profil, submission, progress, ledger, dan item milik pengguna bersangkutan secara bersih dan permanen.

---

## 3. Indeks & Optimalisasi Query

1. `User`: `@@unique([email])`
2. `PlayerProfile`: `@@unique([userId])`, `@@unique([nickname])`, `@@index([ikutLeaderboard])`
3. `World`: `@@unique([slug])`, `@@index([published, order])`
4. `Stage`: `@@unique([slug])`, `@@index([worldId, order])`, `@@index([published])`
5. `Exercise`: `@@unique([slug])`, `@@index([stageId, order])`
6. `ExerciseTest`: `@@unique([exerciseId, slug])`, `@@index([exerciseId, order])`
7. `StageProgress`: `@@unique([userId, stageId])`, `@@index([userId])`, `@@index([stageId])`
8. `ExerciseSubmission`: `@@index([userId, exerciseId])`, `@@index([exerciseId, submittedAt])`
9. `XpLedger`: `@@unique([userId, source, sourceId])`, `@@index([userId, createdAt])`
10. `CoinLedger`: `@@unique([userId, source, sourceId])`, `@@index([userId, createdAt])`
11. `UserItem`: `@@unique([userId, itemId])`, `@@index([userId, isEquipped])`
