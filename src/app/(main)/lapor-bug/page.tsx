import React from "react";
import Link from "next/link";
import { BugReportForm } from "@/components/feedback/BugReportForm";

export const metadata = {
  title: "Lapor Bug & Kendala Teknis — JCHRIMBA",
  description:
    "Halaman khusus pelaporan bug dan kendala teknis lengkap agar developer JCHRIMBA dapat mendiagnosis dan memperbaiki masalah dengan cepat.",
};

export default function LaporBugPage() {
  return (
    <div className="container" style={{ paddingBlock: "2.5rem" }}>
      {/* Header Halaman Lapor Bug */}
      <header
        className="card"
        style={{
          padding: "2rem",
          marginBottom: "2rem",
          border: "2px solid var(--border-strong)",
          background:
            "linear-gradient(135deg, rgba(220, 38, 38, 0.08) 0%, rgba(180, 83, 9, 0.07) 100%)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            alignItems: "center",
            marginBottom: "0.75rem",
          }}
        >
          <span
            className="badge"
            style={{
              background: "rgba(220, 38, 38, 0.14)",
              color: "var(--color-danger)",
              borderColor: "var(--color-danger)",
              fontWeight: 800,
            }}
          >
            PUSAT PELAPORAN BUG &amp; ERROR TEKNIS
          </span>
          <span className="badge">Terhubung Langsung ke Konsol Developer</span>
        </div>

        <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "0.75rem" }}>
          Laporan Bug &amp; Kendala Teknis Lengkap
        </h1>
        <p
          style={{
            fontSize: "1rem",
            color: "var(--text-secondary)",
            maxWidth: "78ch",
            lineHeight: 1.65,
            margin: 0,
          }}
        >
          Menemukan tombol yang tidak berfungsi, kode latihan gagal diperiksa, video tidak muncul,
          atau tampilan halaman yang rusak? Laporkan secara rinci di halaman khusus ini supaya{" "}
          <strong>Developer JCHRIMBA</strong> mengetahui letak kesalahan secara pasti dan dapat
          segera memperbaikinya.
        </p>
      </header>

      {/* Panduan 3 Informasi Penting Bagi Developer */}
      <section aria-label="Panduan Pelaporan Bug" style={{ marginBottom: "2rem" }}>
        <div className="grid-3">
          <article className="card" style={{ padding: "1.35rem" }}>
            <div style={{ marginBottom: "0.5rem" }}>
              <span
                className="badge"
                style={{
                  background: "rgba(220, 38, 38, 0.12)",
                  color: "var(--color-danger)",
                  borderColor: "var(--color-danger)",
                }}
              >
                1. Lokasi &amp; Tingkat Keparahan
              </span>
            </div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: "0.4rem" }}>
              Di Mana Bug Ditemukan?
            </h2>
            <p
              style={{
                fontSize: "0.86rem",
                color: "var(--text-secondary)",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              Pilih fitur yang bermasalah (misalnya <em>Tantangan Latihan</em> atau{" "}
              <em>Materi Belajar</em>) dan tentukan apakah bug bersifat <strong>Kritis</strong>,{" "}
              <strong>Sedang</strong>, atau <strong>Ringan</strong>.
            </p>
          </article>

          <article className="card" style={{ padding: "1.35rem" }}>
            <div style={{ marginBottom: "0.5rem" }}>
              <span className="badge badge-accent">2. Langkah Reproduksi</span>
            </div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: "0.4rem" }}>
              Bagaimana Cara Memunculkannya?
            </h2>
            <p
              style={{
                fontSize: "0.86rem",
                color: "var(--text-secondary)",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              Ceritakan urutan tindakan Anda sebelum error terjadi. Semakin jelas urutannya,
              semakin cepat developer menemukan baris kode penyebab bug.
            </p>
          </article>

          <article className="card" style={{ padding: "1.35rem" }}>
            <div style={{ marginBottom: "0.5rem" }}>
              <span className="badge badge-primary">3. Gejala &amp; Pesan Error</span>
            </div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: "0.4rem" }}>
              Apa Pesan Error yang Muncul?
            </h2>
            <p
              style={{
                fontSize: "0.86rem",
                color: "var(--text-secondary)",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              Salin pesan peringatan merah yang tampil di layar atau sebutkan perangkat &amp;
              browser yang Anda pakai saat kendala terjadi.
            </p>
          </article>
        </div>
      </section>

      {/* Formulir Laporan Bug Lengkap */}
      <div style={{ marginBottom: "2rem" }}>
        <BugReportForm />
      </div>

      {/* Navigasi Bawah */}
      <section
        className="card"
        style={{
          padding: "1.5rem",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
        }}
      >
        <div>
          <h3 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: "0.25rem" }}>
            Ingin Menyampaikan Kritik atau Usulan Fitur Baru?
          </h3>
          <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", margin: 0 }}>
            Gunakan halaman <strong>Ruang Dengar</strong> khusus untuk memberi kritik dan saran
            pengembangan kurikulum.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link href="/ruang-dengar" className="btn btn-secondary btn-sm">
            Buka Ruang Dengar (Kritik &amp; Saran)
          </Link>
          <Link href="/learn" className="btn btn-primary btn-sm">
            Kembali ke Materi Belajar
          </Link>
        </div>
      </section>
    </div>
  );
}
