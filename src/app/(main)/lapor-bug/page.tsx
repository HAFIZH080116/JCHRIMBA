import type { Metadata } from "next";
import Link from "next/link";
import { BugReportForm } from "@/components/feedback/BugReportForm";
import { IconShieldLock, IconTerminal, IconCheckCircle } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Pusat Diagnostik & Lapor Bug — JCHRIMBA",
  description:
    "Saluran khusus pelaporan kendala teknis, error latihan, dan diagnostik bug lengkap agar Developer JCHRIMBA dapat melacak dan memperbaiki masalah dengan cepat.",
};

export default function LaporBugPage() {
  return (
    <div className="catalog blueprint-surface" style={{ paddingBottom: "5rem" }}>
      <div className="container" style={{ maxWidth: "1040px" }}>
        {/* ── HEADER PUSAT DIAGNOSTIK & LAPOR BUG ─────────────────── */}
        <div className="catalog-header" style={{ marginBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.4rem" }}>
            <span className="studio-eyebrow" style={{ margin: 0 }}>
              PUSAT DIAGNOSTIK TEKNIS // TIKET BUG KE DEVELOPER
            </span>
            <span className="badge badge-accent">PRIORITAS TEKNIS</span>
          </div>
          <h1 style={{ fontSize: "2.25rem", margin: "0.4rem 0 0.85rem" }}>
            Laporan Bug &amp; <span className="editorial-serif">Diagnostik Masalah</span>
          </h1>
          <p
            style={{
              color: "var(--color-text-secondary)",
              fontSize: "1.02rem",
              lineHeight: 1.65,
              maxWidth: "780px",
              margin: 0,
            }}
          >
            Menemukan tombol latihan yang macet, kode sudah benar tetapi dinilai salah oleh grader,
            layar preview putih, atau tampilan rusak? Laporkan secara rinci di sini agar{" "}
            <strong>Developer JCHRIMBA</strong> menerima telemetri teknis, langkah reproduksi, dan
            potongan kode untuk segera melakukan perbaikan (*hotfix*).
          </p>
        </div>

        {/* ── ALUR PENANGANAN TIKET BUG DEVELOPER (3 TAHAP) ────────── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1rem",
            marginBottom: "1.75rem",
          }}
        >
          <div
            className="card"
            style={{
              padding: "1.1rem 1.25rem",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.85rem",
              background: "rgba(242, 92, 42, 0.05)",
              borderColor: "rgba(242, 92, 42, 0.25)",
            }}
          >
            <div style={{ color: "var(--color-accent)", marginTop: "0.1rem" }}>
              <IconShieldLock size={20} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  color: "var(--color-accent)",
                  fontWeight: 700,
                }}
              >
                TAHAP 01 // KLASIFIKASI &amp; TELEMETRI
              </div>
              <div style={{ fontSize: "0.9rem", fontWeight: 700, margin: "0.15rem 0" }}>
                Deteksi Perangkat &amp; Tingkat Keparahan
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
                Sistem mendeteksi OS, browser, dan resolusi layar secara otomatis serta menandai
                prioritas <strong>P0 (Kritis)</strong> hingga <strong>P3 (Ringan)</strong>.
              </div>
            </div>
          </div>

          <div
            className="card"
            style={{
              padding: "1.1rem 1.25rem",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.85rem",
              background: "rgba(56, 189, 248, 0.05)",
              borderColor: "rgba(56, 189, 248, 0.25)",
            }}
          >
            <div style={{ color: "var(--color-cyan)", marginTop: "0.1rem" }}>
              <IconTerminal size={20} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  color: "var(--color-cyan)",
                  fontWeight: 700,
                }}
              >
                TAHAP 02 // REPRODUKSI &amp; LOG KODE
              </div>
              <div style={{ fontSize: "0.9rem", fontWeight: 700, margin: "0.15rem 0" }}>
                Urutan Kejadian &amp; Cuplikan Error
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
                Sertakan langkah memunculkan bug dan potongan kode HTML/CSS/JS atau log error agar
                developer dapat menguji ulang kasusnya.
              </div>
            </div>
          </div>

          <div
            className="card"
            style={{
              padding: "1.1rem 1.25rem",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.85rem",
              background: "rgba(16, 185, 129, 0.05)",
              borderColor: "rgba(16, 185, 129, 0.25)",
            }}
          >
            <div style={{ color: "var(--color-jade)", marginTop: "0.1rem" }}>
              <IconCheckCircle size={20} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  color: "var(--color-jade)",
                  fontWeight: 700,
                }}
              >
                TAHAP 03 // TINDAK LANJUT DEVELOPER
              </div>
              <div style={{ fontSize: "0.9rem", fontWeight: 700, margin: "0.15rem 0" }}>
                Masuk ke Antrean Perbaikan Admin
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
                Tiket langsung diterima di Konsol Developer (<code>/admin#laporan-bug</code>) dengan
                nomor tiket unik untuk dipantau hingga selesai diperbaiki.
              </div>
            </div>
          </div>
        </div>

        {/* ── KOMPONEN FORMULIR DIAGNOSTIK BUG LENGKAP ────────────── */}
        <BugReportForm />

        {/* ── FOOTER NAVIGASI HALAMAN LAPOR BUG ───────────────────── */}
        <div
          className="card"
          style={{
            marginTop: "1.75rem",
            padding: "1.25rem 1.5rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            background: "var(--color-surface-900)",
          }}
        >
          <div>
            <div style={{ fontSize: "0.95rem", fontWeight: 700 }}>
              Bukan Kendala Bug, Melainkan Usulan Fitur atau Evaluasi Materi?
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
              Sampaikan aspirasi kurikulum dan ide fitur Anda melalui saluran Kritik &amp; Saran.
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/ruang-dengar" className="btn btn-secondary btn-sm">
              Ke Ruang Dengar (Kritik &amp; Saran)
            </Link>
            <Link href="/courses" className="btn btn-primary btn-sm">
              Kembali ke Kurikulum →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
