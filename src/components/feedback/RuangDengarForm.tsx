"use client";

import { useState } from "react";
import Link from "next/link";
import { IconCheckCircle } from "@/components/ui/Icons";

export function RuangDengarForm() {
  const [kritik, setKritik] = useState("");
  const [saran, setSaran] = useState("");
  const [laporanBug, setLaporanBug] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasContent =
    kritik.trim().length > 0 ||
    saran.trim().length > 0 ||
    laporanBug.trim().length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasContent) {
      setErrorMsg("Mohon isi setidaknya salah satu kolom komentar (Kritik, Saran, atau Laporan Bug).");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kritik, saran, laporanBug }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal mengirim masukan.");
      }

      setSubmitted(true);
      setKritik("");
      setSaran("");
      setLaporanBug("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim masukan. Silakan coba kembali."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div style={{ marginTop: "2rem" }}>
      {submitted ? (
        <div
          className="card"
          style={{
            padding: "2.5rem 2rem",
            textAlign: "center",
            borderColor: "rgba(16, 185, 129, 0.4)",
            background: "rgba(16, 185, 129, 0.05)",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              padding: "0.75rem",
              borderRadius: "var(--radius-full)",
              background: "rgba(16, 185, 129, 0.15)",
              color: "var(--color-jade)",
              marginBottom: "1rem",
            }}
          >
            <IconCheckCircle size={32} />
          </div>
          <h2 style={{ fontSize: "1.35rem", marginBottom: "0.5rem" }}>
            Masukan Berhasil Diterima di Ruang Dengar!
          </h2>
          <p
            style={{
              color: "var(--color-text-secondary)",
              maxWidth: "520px",
              marginInline: "auto",
              marginBottom: "1.75rem",
              lineHeight: 1.6,
            }}
          >
            Terima kasih telah meluangkan waktu memberikan kritik, saran, dan laporan bug. Setiap
            evaluasi Anda sangat berharga bagi peningkatan kenyamanan dan kualitas studio JCHRIMBA.
          </p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/dashboard" className="btn btn-primary btn-md">
              Menuju ke Dashboard →
            </Link>
            <button
              type="button"
              className="btn btn-secondary btn-md"
              onClick={() => setSubmitted(false)}
            >
              Kirim Masukan Lain
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {errorMsg && (
            <div
              className="card"
              style={{
                padding: "0.85rem 1.25rem",
                marginBottom: "1.5rem",
                borderColor: "rgba(239, 68, 68, 0.4)",
                background: "rgba(239, 68, 68, 0.1)",
                color: "#fca5a5",
                fontSize: "0.875rem",
              }}
              role="alert"
            >
              ⚠️ {errorMsg}
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "1.5rem",
              marginBottom: "2rem",
            }}
          >
            {/* ── KOLOM 1: KRITIK ─────────────────────────────────── */}
            <div className="card" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.75rem",
                    color: "var(--color-accent)",
                    fontWeight: 700,
                  }}
                >
                  KOLOM 01
                </span>
                <span className="badge badge-accent">KRITIK</span>
              </div>
              <h3 style={{ fontSize: "1.1rem", marginBottom: "0.35rem" }}>Kritik &amp; Evaluasi</h3>
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", marginBottom: "1rem", minHeight: "42px" }}>
                Bagian mana dari antarmuka, alur belajar, atau materi yang terasa kaku, membingungkan, atau mengecewakan?
              </p>
              <textarea
                value={kritik}
                onChange={(e) => setKritik(e.target.value)}
                placeholder="Tuliskan kritik konstruktif Anda di sini..."
                rows={7}
                maxLength={3000}
                style={{
                  width: "100%",
                  background: "var(--color-surface-950)",
                  border: "1px solid var(--color-surface-700)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.75rem",
                  color: "var(--color-text-primary)",
                  fontSize: "0.875rem",
                  lineHeight: 1.5,
                  resize: "vertical",
                }}
              />
              <div style={{ textAlign: "right", fontSize: "0.7rem", color: "var(--color-text-muted)", marginTop: "0.35rem" }}>
                {kritik.length}/3000
              </div>
            </div>

            {/* ── KOLOM 2: SARAN ──────────────────────────────────── */}
            <div className="card" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.75rem",
                    color: "var(--color-jade)",
                    fontWeight: 700,
                  }}
                >
                  KOLOM 02
                </span>
                <span className="badge badge-jade">SARAN</span>
              </div>
              <h3 style={{ fontSize: "1.1rem", marginBottom: "0.35rem" }}>Saran &amp; Ide Fitur</h3>
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", marginBottom: "1rem", minHeight: "42px" }}>
                Punya ide topik materi baru, tantangan kode, atau fitur tambahan yang ingin dihadirkan di studio ini?
              </p>
              <textarea
                value={saran}
                onChange={(e) => setSaran(e.target.value)}
                placeholder="Tuliskan saran atau ide fitur masa depan di sini..."
                rows={7}
                maxLength={3000}
                style={{
                  width: "100%",
                  background: "var(--color-surface-950)",
                  border: "1px solid var(--color-surface-700)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.75rem",
                  color: "var(--color-text-primary)",
                  fontSize: "0.875rem",
                  lineHeight: 1.5,
                  resize: "vertical",
                }}
              />
              <div style={{ textAlign: "right", fontSize: "0.7rem", color: "var(--color-text-muted)", marginTop: "0.35rem" }}>
                {saran.length}/3000
              </div>
            </div>

            {/* ── KOLOM 3: LAPORAN BUG ────────────────────────────── */}
            <div className="card" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.75rem",
                    color: "var(--color-amber)",
                    fontWeight: 700,
                  }}
                >
                  KOLOM 03
                </span>
                <span className="badge badge-amber">LAPORAN BUG</span>
              </div>
              <h3 style={{ fontSize: "1.1rem", marginBottom: "0.35rem" }}>Laporan Bug Teknis</h3>
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", marginBottom: "1rem", minHeight: "42px" }}>
                Menemukan kendala teknis, error konsol, tombol yang macet, atau tampilan yang berantakan?
              </p>
              <textarea
                value={laporanBug}
                onChange={(e) => setLaporanBug(e.target.value)}
                placeholder="Jelaskan langkah terjadinya bug atau pesan error yang muncul..."
                rows={7}
                maxLength={3000}
                style={{
                  width: "100%",
                  background: "var(--color-surface-950)",
                  border: "1px solid var(--color-surface-700)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.75rem",
                  color: "var(--color-text-primary)",
                  fontSize: "0.875rem",
                  lineHeight: 1.5,
                  resize: "vertical",
                }}
              />
              <div style={{ textAlign: "right", fontSize: "0.7rem", color: "var(--color-text-muted)", marginTop: "0.35rem" }}>
                {laporanBug.length}/3000
              </div>
            </div>
          </div>

          {/* ── BAGIAN BAWAH: BUTTON ENTER & BUTTON KE DASHBOARD ───── */}
          <div
            className="card"
            style={{
              padding: "1.5rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "1rem",
              background: "var(--color-surface-900)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <button
                type="submit"
                disabled={isSubmitting || !hasContent}
                className="btn btn-primary btn-lg"
                style={{ minWidth: "160px" }}
              >
                {isSubmitting ? "Mengirim..." : "Enter (Kirim Masukan) ↵"}
              </button>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
                {hasContent
                  ? "Klik Enter untuk mengirim masukan ke studio."
                  : "Isi salah satu kolom untuk mengaktifkan tombol Enter."}
              </span>
            </div>

            <Link
              href="/dashboard"
              className="btn btn-secondary btn-lg"
              title="Lewati pengisian komentar dan langsung menuju ke Dashboard"
            >
              Menuju ke Dashboard →
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
