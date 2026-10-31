import Link from "next/link";
import type { Metadata } from "next";
import {
  IconAward,
  IconBookBlueprint,
  IconCheckCircle,
  IconCompass,
  IconShieldLock,
  IconTerminal,
} from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Panduan Studio, Pintasan & Arsitektur Keamanan",
  description:
    "Panduan lengkap metode belajar interaktif, pintasan keyboard workbench, cara kerja mesin penilai server, dan isolasi keamanan di Studio JCHRIMBA.",
};

const KEYBOARD_SHORTCUTS = [
  {
    keys: "Ctrl + K / ⌘ + K",
    context: "Global (Seluruh Halaman)",
    action: "Membuka Palet Pencarian Cepat untuk melompat ke materi, latihan, atau menu studio.",
  },
  {
    keys: "Ctrl + Enter / ⌘ + Enter",
    context: "Editor Workbench & Lab",
    action: "Mengeksekusi ulang kode HTML/CSS/JS secara paksa (sangat berguna saat mode Manual).",
  },
  {
    keys: "Esc",
    context: "Palet Pencarian / Mode Zen",
    action: "Menutup dialog pencarian cepat atau keluar dari mode editor layar penuh (Zen).",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Eksplorasi Materi & Lab Live",
    desc: "Baca konsep ringkas lalu ubah contoh kode langsung di dalam halaman pelajaran. Klik 'Fork ke Lab' bila ingin bereksperimen bebas dan membagikan tautan snippet.",
    icon: <IconBookBlueprint size={18} />,
  },
  {
    num: "02",
    title: "Uji Konsep Kilat & Catatan Studi",
    desc: "Jawab kuis pilihan ganda formatif untuk menguji pemahaman teori dan simpan rangkuman pribadimu di Buku Catatan Lokal (dapat diekspor ke berkas .md).",
    icon: <IconCompass size={18} />,
  },
  {
    num: "03",
    title: "Tantangan Workbench & Penilai Server",
    desc: "Kerjakan spesifikasi latihan dengan bantuan Petunjuk Bertingkat. Server memeriksa struktur DOM HTML, deklarasi CSS, dan pohon sintaks (AST) JavaScript secara objektif.",
    icon: <IconTerminal size={18} />,
  },
  {
    num: "04",
    title: "Kelulusan & Sertifikat Terverifikasi",
    desc: "Menyelesaikan 100% pelajaran dalam satu jalur kurikulum otomatis menerbitkan sertifikat cetak A4 dengan nomor seri JCH-... yang dapat diverifikasi publik.",
    icon: <IconAward size={18} />,
  },
];

export default function PanduanStudioPage() {
  return (
    <div className="catalog blueprint-surface">
      <div className="container" style={{ maxWidth: "1020px" }}>
        <div className="catalog-header">
          <span className="studio-eyebrow">DOKUMENTASI OPERASIONAL // STUDIO JCHRIMBA</span>
          <h1>
            Panduan Belajar &amp; <span className="editorial-serif">Perkakas Studio</span>
          </h1>
          <p style={{ maxWidth: "680px" }}>
            Pelajari alur belajar 4 tahap, daftar pintasan papan ketik workbench, mekanisme
            penilaian kode otomatis, serta standar perlindungan sandbox JCHRIMBA.
          </p>
        </div>

        {/* ── 4-STEP LEARNING WORKFLOW ─────────────────────────── */}
        <section style={{ marginBottom: "2.75rem" }} aria-label="Alur belajar 4 langkah">
          <div style={{ marginBottom: "1.15rem" }}>
            <span className="studio-eyebrow">METODOLOGI BELAJAR // 01—04</span>
            <h2 style={{ fontSize: "1.35rem", marginTop: "0.3rem" }}>
              Cara Efektif Menguasai Web di JCHRIMBA
            </h2>
          </div>

          <div className="tracks-grid">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="track-index">{`TAHAP ${step.num}`}</span>
                  <span style={{ color: "var(--color-accent)" }}>{step.icon}</span>
                </div>
                <h3 style={{ fontSize: "1.12rem", margin: 0 }}>{step.title}</h3>
                <p style={{ fontSize: "0.9rem", lineHeight: 1.65, margin: 0 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── KEYBOARD SHORTCUTS TABLE ─────────────────────────── */}
        <section style={{ marginBottom: "2.75rem" }} aria-label="Pintasan papan ketik">
          <div style={{ marginBottom: "1.15rem" }}>
            <span className="studio-eyebrow">EFISIENSI WORKBENCH</span>
            <h2 style={{ fontSize: "1.35rem", marginTop: "0.3rem" }}>
              Pintasan Papan Ketik Studio
            </h2>
          </div>

          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Kombinasi Tombol</th>
                    <th>Konteks Layar</th>
                    <th>Fungsi</th>
                  </tr>
                </thead>
                <tbody>
                  {KEYBOARD_SHORTCUTS.map((item) => (
                    <tr key={item.keys}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <code
                          style={{
                            padding: "0.22rem 0.5rem",
                            background: "var(--color-surface-800)",
                            border: "1px solid var(--color-surface-600)",
                            borderRadius: "4px",
                            color: "var(--color-accent)",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                          }}
                        >
                          {item.keys}
                        </code>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem", color: "var(--color-text-secondary)" }}>
                        {item.context}
                      </td>
                      <td style={{ color: "var(--color-text-secondary)" }}>{item.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── SECURITY & GRADING FAQ ───────────────────────────── */}
        <section style={{ marginBottom: "2.5rem" }} aria-label="Keamanan dan sistem penilaian">
          <div style={{ marginBottom: "1.15rem" }}>
            <span className="studio-eyebrow">TRANSPARANSI TEKNIS // OWASP TOP 10:2025</span>
            <h2 style={{ fontSize: "1.35rem", marginTop: "0.3rem" }}>
              Tanya Jawab Penilaian &amp; Keamanan Sandbox
            </h2>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                <span style={{ color: "var(--color-jade)", display: "inline-flex" }}>
                  <IconShieldLock size={17} />
                </span>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>
                  Apakah aman menjalankan kode JavaScript eksperimen di browser saya?
                </h3>
              </div>
              <p style={{ fontSize: "0.9rem", margin: 0, lineHeight: 1.65 }}>
                Ya. Seluruh pratinjau kode dijalankan di dalam <code>&lt;iframe sandbox=&quot;allow-scripts&quot;&gt;</code>{" "}
                berasal-usul buram (<em>opaque origin</em>) tanpa izin <code>allow-same-origin</code>{" "}
                serta kebijakan <code>Content-Security-Policy: connect-src &apos;none&apos;</code>. Kode di
                dalam preview tidak pernah dapat membaca cookie sesi login maupun mengirim data ke
                jaringan luar.
              </p>
            </div>

            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                <span style={{ color: "var(--color-accent)", display: "inline-flex" }}>
                  <IconTerminal size={17} />
                </span>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>
                  Bagaimana jika saya tidak sengaja menulis perulangan tak berujung (infinite loop)?
                </h3>
              </div>
              <p style={{ fontSize: "0.9rem", margin: 0, lineHeight: 1.65 }}>
                Workbench dilengkapi <strong>Watchdog Heartbeat 500ms</strong>. Bila eksekusi skrip
                membekukan thread preview lebih dari 3,5 detik, kontainer otomatis dihentikan dan
                diganti layar penyelamat sehingga kamu tetap bisa mengedit kodemu dengan aman
                menggunakan mode <strong>Manual</strong>.
              </p>
            </div>

            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                <span style={{ color: "var(--color-jade)", display: "inline-flex" }}>
                  <IconCheckCircle size={17} />
                </span>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>
                  Apakah draf latihan saya hilang jika tab browser tertutup?
                </h3>
              </div>
              <p style={{ fontSize: "0.9rem", margin: 0, lineHeight: 1.65 }}>
                Tidak. Setiap perubahan kode disimpan otomatis ke penyimpanan lokal browser dalam 1
                detik, dan setiap kali kamu menekan <strong>Verifikasi Jawaban</strong>, salinan
                kodemu juga tersimpan di riwayat akun sehingga dapat dipulihkan lewat menu{" "}
                <Link href="/dashboard/submissions">Arsip Submission</Link>.
              </p>
            </div>
          </div>
        </section>

        {/* ── QUICK CTA BAR ────────────────────────────────────── */}
        <div
          className="card"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            flexWrap: "wrap",
            borderLeft: "4px solid var(--color-accent)",
          }}
        >
          <div>
            <h3 style={{ fontSize: "1.1rem", margin: "0 0 0.2rem" }}>
              Siap menerapkan panduan ini?
            </h3>
            <p style={{ fontSize: "0.88rem", margin: 0 }}>
              Mulai dari jalur kurikulum terstruktur atau buka Kamus Kilat saat membutuhkan referensi sintaks.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <Link href="/cheatsheet" className="btn btn-secondary btn-md">
              Buka Kamus Kode
            </Link>
            <Link href="/courses" className="btn btn-primary btn-md">
              Mulai Kurikulum →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

