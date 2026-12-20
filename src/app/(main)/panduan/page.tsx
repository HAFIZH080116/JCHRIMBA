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

import { buildCanonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Panduan Studio, Pintasan & Arsitektur Keamanan",
  description:
    "Panduan lengkap metode belajar interaktif, pintasan keyboard workbench, cara kerja mesin penilai server, dan isolasi keamanan di Studio JCHRIMBA.",
  alternates: { canonical: buildCanonicalUrl("/panduan") },
  openGraph: {
    url: buildCanonicalUrl("/panduan"),
    title: "Panduan Studio, Pintasan & Arsitektur Keamanan | JCHRIMBA",
    description:
      "Panduan lengkap metode belajar interaktif, pintasan keyboard workbench, cara kerja mesin penilai server, dan isolasi keamanan di Studio JCHRIMBA.",
  },
};

const KEYBOARD_SHORTCUTS = [
  {
    keys: "Ctrl + K / ⌘ + K",
    context: "Semua Halaman",
    action: "Membuka pencarian cepat untuk langsung menuju materi, latihan, atau menu lainnya.",
  },
  {
    keys: "Ctrl + Enter / ⌘ + Enter",
    context: "Editor Latihan & Lab",
    action: "Menjalankan ulang kode HTML/CSS/JavaScript di layar pratinjau (berguna saat mode Manual).",
  },
  {
    keys: "Esc",
    context: "Pencarian Cepat / Layar Penuh",
    action: "Menutup jendela pencarian cepat atau keluar dari mode editor layar penuh.",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Pelajari Materi & Coba Langsung",
    desc: "Tonton video panduan, baca ringkasan konsep, lalu ubah contoh kode langsung di halaman materi. Klik 'Buka di Lab Playground' jika ingin bereksperimen lebih luas.",
    icon: <IconBookBlueprint size={18} />,
  },
  {
    num: "02",
    title: "Kuis Singkat & Catatan Belajar",
    desc: "Jawab kuis pilihan ganda untuk mengecek pemahaman teori, lalu simpan rangkuman pribadi Anda di menu catatan (bisa diunduh menjadi berkas .md).",
    icon: <IconCompass size={18} />,
  },
  {
    num: "03",
    title: "Latihan Praktik & Pemeriksaan Otomatis",
    desc: "Kerjakan tugas latihan dengan bantuan petunjuk bertahap. Sistem akan memeriksa struktur HTML, gaya CSS, dan logika JavaScript Anda secara objektif di server.",
    icon: <IconTerminal size={18} />,
  },
  {
    num: "04",
    title: "Lulus & Dapatkan Sertifikat Resmi",
    desc: "Selesaikan seluruh pelajaran dalam satu jalur belajar untuk mendapatkan sertifikat siap cetak (A4) dengan nomor seri JCH-... yang bisa dicek keasliannya oleh publik.",
    icon: <IconAward size={18} />,
  },
];

export default function PanduanStudioPage() {
  return (
    <div className="catalog blueprint-surface">
      <div className="container" style={{ maxWidth: "1020px" }}>
        <div className="catalog-header">
          <span className="studio-eyebrow">PANDUAN PENGGUNA</span>
          <h1>
            Panduan Belajar &amp; <span className="editorial-serif">Cara Kerja Platform</span>
          </h1>
          <p style={{ maxWidth: "680px" }}>
            Pelajari 4 langkah belajar efektif, daftar pintasan tombol keyboard, cara kerja penilaian
            latihan, serta perlindungan keamanan saat Anda menulis kode di JCHRIMBA.
          </p>
        </div>

        {/* ── 4-STEP LEARNING WORKFLOW ─────────────────────────── */}
        <section style={{ marginBottom: "2.75rem" }} aria-label="Alur belajar 4 langkah">
          <div style={{ marginBottom: "1.15rem" }}>
            <span className="studio-eyebrow">LANGKAH BELAJAR · 4 TAHAP</span>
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
            <span className="studio-eyebrow">PINTASAN KEYBOARD</span>
            <h2 style={{ fontSize: "1.35rem", marginTop: "0.3rem" }}>
              Pintasan Tombol Cepat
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
            <span className="studio-eyebrow">TANYA JAWAB KEAMANAN &amp; PENILAIAN</span>
            <h2 style={{ fontSize: "1.35rem", marginTop: "0.3rem" }}>
              Tanya Jawab Keamanan &amp; Penilaian Kode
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
                Ya, sangat aman. Seluruh pratinjau kode dijalankan di dalam wadah terpisah (
                <code>iframe sandbox</code>) tanpa akses ke sesi login, cookie akun, atau halaman
                utama website, serta diblokir dari pengiriman data ke jaringan luar.
              </p>
            </div>

            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                <span style={{ color: "var(--color-accent)", display: "inline-flex" }}>
                  <IconTerminal size={17} />
                </span>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>
                  Bagaimana jika saya tidak sengaja menulis perulangan tanpa henti?
                </h3>
              </div>
              <p style={{ fontSize: "0.9rem", margin: 0, lineHeight: 1.65 }}>
                Editor dilengkapi <strong>Pelindung Anti-Macet</strong>. Jika kode membuat layar
                pratinjau berhenti merespons lebih dari 3,5 detik, wadah pratinjau dihentikan
                otomatis agar komputer atau HP Anda tetap lancar. Anda juga bisa memakai mode{" "}
                <strong>Manual</strong> saat sedang mengetik perulangan.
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
                Tidak. Perubahan kode Anda tersimpan otomatis di browser setiap 1 detik, dan setiap
                kali Anda menekan <strong>Periksa Jawaban</strong>, salinan kode tersimpan di akun
                sehingga dapat dibuka lagi melalui menu{" "}
                <Link href="/dashboard/submissions">Riwayat Jawaban Latihan</Link>.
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

