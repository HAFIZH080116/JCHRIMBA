"use client";

import React, { useState } from "react";
import Link from "next/link";

const LOKASI_FITUR_OPTIONS = [
  "Materi Pembelajaran (/learn)",
  "Tantangan Latihan & Editor Kode (/exercise)",
  "Lab Playground (/playground)",
  "Kamus Kode (/cheatsheet)",
  "Dashboard & Sertifikat (/dashboard / /verify)",
  "Autentikasi — Masuk / Daftar (/login / /register)",
  "Halaman Lainnya",
] as const;

const TINGKAT_KEPARAHAN_OPTIONS = [
  {
    value: "KRITIS — Fitur utama macet / tidak bisa dipakai",
    label: "KRITIS — Fitur utama macet / halaman error / tidak bisa lanjut belajar",
    badgeColor: "var(--color-danger)",
  },
  {
    value: "SEDANG — Fungsi terganggu tapi ada alternatif",
    label: "SEDANG — Fungsi terganggu sebagian namun masih bisa digunakan",
    badgeColor: "#b45309",
  },
  {
    value: "RINGAN — Tampilan kurang rapi / salah ketik",
    label: "RINGAN — Tampilan visual kurang rapi / teks salah ketik (typo)",
    badgeColor: "var(--color-primary)",
  },
] as const;

export function BugReportForm() {
  const [judulBug, setJudulBug] = useState("");
  const [lokasiHalaman, setLokasiHalaman] = useState<string>(LOKASI_FITUR_OPTIONS[0]);
  const [urlSpesifik, setUrlSpesifik] = useState("");
  const [tingkatKeparahan, setTingkatKeparahan] = useState<string>(
    TINGKAT_KEPARAHAN_OPTIONS[1].value
  );
  const [perangkatBrowser, setPerangkatBrowser] = useState("");
  const [langkahReproduksi, setLangkahReproduksi] = useState("");
  const [hasilAktual, setHasilAktual] = useState("");
  const [hasilHarapan, setHasilHarapan] = useState("");

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const canSubmit =
    judulBug.trim().length > 0 &&
    langkahReproduksi.trim().length > 0 &&
    hasilAktual.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const structuredBugReport = [
      `[KEPARAHAN: ${tingkatKeparahan}]`,
      `[LOKASI FITUR: ${lokasiHalaman}${urlSpesifik.trim() ? ` — ${urlSpesifik.trim()}` : ""}]`,
      `[PERANGKAT & BROWSER: ${perangkatBrowser.trim() || "Tidak disebutkan"}]`,
      `JUDUL BUG: ${judulBug.trim()}`,
      `LANGKAH MEMUNCULKAN BUG (REPRODUKSI):\n${langkahReproduksi.trim()}`,
      `MASALAH YANG TERJADI / PESAN ERROR:\n${hasilAktual.trim()}`,
      hasilHarapan.trim()
        ? `HASIL YANG SEHARUSNYA:\n${hasilHarapan.trim()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 3000);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kritik: "",
          saran: "",
          laporanBug: structuredBugReport,
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.ok) {
        setErrorMessage(
          result?.error?.message ?? "Gagal mengirim laporan bug ke server developer."
        );
        setIsSubmitting(false);
        return;
      }

      setTicketId(result.data?.id ?? null);
      setIsSubmitted(true);
    } catch {
      setErrorMessage("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setJudulBug("");
    setUrlSpesifik("");
    setPerangkatBrowser("");
    setLangkahReproduksi("");
    setHasilAktual("");
    setHasilHarapan("");
    setErrorMessage(null);
    setTicketId(null);
    setIsSubmitted(false);
  };

  return (
    <section
      className="card"
      aria-label="Formulir Laporan Bug Lengkap"
      style={{
        padding: "2rem",
        border: "2px solid var(--border-strong)",
        background: "var(--bg-surface)",
      }}
    >
      <div style={{ marginBottom: "1.5rem" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            marginBottom: "0.5rem",
          }}
        >
          <span
            className="badge"
            style={{
              background: "rgba(220, 38, 38, 0.12)",
              color: "var(--color-danger)",
              borderColor: "var(--color-danger)",
              fontWeight: 800,
            }}
          >
            TIKET DIAGNOSTIK BUG KE DEVELOPER
          </span>
          <Link
            href="/ruang-dengar"
            className="btn btn-secondary btn-sm"
            style={{ fontSize: "0.75rem" }}
          >
            Ke Ruang Dengar (Kritik &amp; Saran) →
          </Link>
        </div>

        <h2 style={{ fontSize: "1.35rem", fontWeight: 800, marginBottom: "0.4rem" }}>
          Formulir Laporan Kendala Teknis &amp; Bug Lengkap
        </h2>
        <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", margin: 0 }}>
          Isi rincian teknis di bawah ini selengkap mungkin supaya developer dapat langsung
          melacak lokasi masalah, mereproduksi error, dan memperbaiki kode dengan tepat.
        </p>
      </div>

      {isSubmitted ? (
        <div
          role="status"
          aria-live="polite"
          style={{
            padding: "1.5rem",
            borderRadius: "var(--radius-md)",
            border: "2px solid var(--color-primary)",
            background: "rgba(4, 120, 87, 0.08)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
              marginBottom: "0.5rem",
            }}
          >
            <h3
              style={{
                fontSize: "1.1rem",
                fontWeight: 800,
                color: "var(--color-primary)",
                margin: 0,
              }}
            >
              Laporan Bug Berhasil Diterima Developer!
            </h3>
            {ticketId && (
              <span
                className="badge"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.75rem",
                }}
              >
                ID Tiket: #{ticketId.slice(-8).toUpperCase()}
              </span>
            )}
          </div>
          <p
            style={{
              fontSize: "0.9rem",
              color: "var(--text-secondary)",
              marginBottom: "1rem",
              lineHeight: 1.6,
            }}
          >
            Terima kasih atas laporan diagnostik Anda. Data bug ini telah masuk ke kotak masuk{" "}
            <strong>Konsol Developer (/admin#laporan-bug)</strong> dengan status{" "}
            <strong>BARU</strong> untuk segera diperiksa dan diperbaiki.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              Laporkan Bug Lainnya
            </button>
            <Link href="/learn" className="btn btn-primary btn-sm">
              Kembali ke Materi Belajar
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}
        >
          {errorMessage && (
            <div
              role="alert"
              style={{
                padding: "0.9rem 1rem",
                borderRadius: "var(--radius-md)",
                border: "2px solid var(--color-danger)",
                background: "rgba(220, 38, 38, 0.08)",
                color: "var(--color-danger)",
                fontSize: "0.875rem",
                fontWeight: 600,
              }}
            >
              {errorMessage}
            </div>
          )}

          {/* Baris 1: Judul Bug & Tingkat Keparahan */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--border-color)",
                background: "var(--bg-canvas)",
              }}
            >
              <label
                htmlFor="input-judul-bug"
                style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--text-primary)" }}
              >
                1. Judul / Ringkasan Bug <span style={{ color: "var(--color-danger)" }}>*</span>
              </label>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                Tulis inti masalah dalam satu kalimat jelas.
              </span>
              <input
                id="input-judul-bug"
                type="text"
                required
                value={judulBug}
                onChange={(e) => setJudulBug(e.target.value)}
                placeholder="Contoh: Tombol Periksa Jawaban di Tantangan CSS tidak merespons"
                maxLength={160}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1.5px solid var(--border-strong)",
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--border-color)",
                background: "var(--bg-canvas)",
              }}
            >
              <label
                htmlFor="select-keparahan-bug"
                style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--text-primary)" }}
              >
                2. Tingkat Keparahan (Severity){" "}
                <span style={{ color: "var(--color-danger)" }}>*</span>
              </label>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                Seberapa besar dampaknya terhadap kegiatan belajar Anda?
              </span>
              <select
                id="select-keparahan-bug"
                value={tingkatKeparahan}
                onChange={(e) => setTingkatKeparahan(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1.5px solid var(--border-strong)",
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                }}
              >
                {TINGKAT_KEPARAHAN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Baris 2: Lokasi Halaman & Perangkat/Browser */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--border-color)",
                background: "var(--bg-canvas)",
              }}
            >
              <label
                htmlFor="select-lokasi-halaman"
                style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--text-primary)" }}
              >
                3. Lokasi Halaman / Fitur Bermasalah{" "}
                <span style={{ color: "var(--color-danger)" }}>*</span>
              </label>
              <select
                id="select-lokasi-halaman"
                value={lokasiHalaman}
                onChange={(e) => setLokasiHalaman(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1.5px solid var(--border-strong)",
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                }}
              >
                {LOKASI_FITUR_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={urlSpesifik}
                onChange={(e) => setUrlSpesifik(e.target.value)}
                placeholder="Sub-halaman / nama sesi spesifik (opsional, misal: Sesi 4 Flexbox)"
                maxLength={140}
                aria-label="Sub-halaman atau sesi spesifik"
                style={{
                  width: "100%",
                  marginTop: "0.25rem",
                  padding: "0.55rem 0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.82rem",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--border-color)",
                background: "var(--bg-canvas)",
              }}
            >
              <label
                htmlFor="input-perangkat-browser"
                style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--text-primary)" }}
              >
                4. Perangkat &amp; Browser yang Digunakan
              </label>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                Membantu developer mengecek kompatibilitas layar atau browser.
              </span>
              <input
                id="input-perangkat-browser"
                type="text"
                value={perangkatBrowser}
                onChange={(e) => setPerangkatBrowser(e.target.value)}
                placeholder="Contoh: Laptop Windows 11 - Chrome / HP Android - Chrome"
                maxLength={120}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1.5px solid var(--border-strong)",
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                }}
              />
            </div>
          </div>

          {/* Baris 3: Langkah Reproduksi */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.45rem",
              padding: "1rem",
              borderRadius: "var(--radius-md)",
              border: "1.5px solid var(--border-color)",
              background: "var(--bg-canvas)",
            }}
          >
            <label
              htmlFor="textarea-langkah-reproduksi"
              style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--text-primary)" }}
            >
              5. Langkah Memunculkan Bug (Steps to Reproduce){" "}
              <span style={{ color: "var(--color-danger)" }}>*</span>
            </label>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
              Urutkan langkah dari awal sampai bug muncul agar developer dapat mengulanginya.
            </span>
            <textarea
              id="textarea-langkah-reproduksi"
              rows={4}
              required
              value={langkahReproduksi}
              onChange={(e) => setLangkahReproduksi(e.target.value)}
              placeholder={
                "1. Buka halaman Tantangan Latihan HTML Sesi 2\n2. Ketik kode <h1>Halo</h1> di editor\n3. Klik tombol Jalankan & Periksa..."
              }
              maxLength={1000}
              style={{
                width: "100%",
                padding: "0.75rem",
                borderRadius: "var(--radius-sm)",
                border: "1.5px solid var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
                fontFamily: "var(--font-sans)",
                fontSize: "0.875rem",
                resize: "vertical",
              }}
            />
          </div>

          {/* Baris 4: Hasil Aktual vs Hasil Harapan */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--border-color)",
                background: "var(--bg-canvas)",
              }}
            >
              <label
                htmlFor="textarea-hasil-aktual"
                style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--color-danger)" }}
              >
                6. Masalah yang Terjadi &amp; Pesan Error{" "}
                <span style={{ color: "var(--color-danger)" }}>*</span>
              </label>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                Apa yang rusak, macet, atau teks error yang muncul di layar?
              </span>
              <textarea
                id="textarea-hasil-aktual"
                rows={4}
                required
                value={hasilAktual}
                onChange={(e) => setHasilAktual(e.target.value)}
                placeholder="Contoh: Layar preview tetap kosong putih dan muncul tulisan 'Timeout evaluasi sandbox'."
                maxLength={1000}
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1.5px solid var(--border-strong)",
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  resize: "vertical",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--border-color)",
                background: "var(--bg-canvas)",
              }}
            >
              <label
                htmlFor="textarea-hasil-harapan"
                style={{ fontWeight: 800, fontSize: "0.9rem", color: "var(--color-primary)" }}
              >
                7. Hasil yang Seharusnya (Opsional)
              </label>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                Bagaimana seharusnya fitur tersebut bekerja jika normal?
              </span>
              <textarea
                id="textarea-hasil-harapan"
                rows={4}
                value={hasilHarapan}
                onChange={(e) => setHasilHarapan(e.target.value)}
                placeholder="Contoh: Seharusnya hasil kode langsung tampil di panel preview dan skor latihan tersimpan."
                maxLength={600}
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1.5px solid var(--border-strong)",
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  resize: "vertical",
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              paddingTop: "0.5rem",
            }}
          >
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Wajib mengisi bertanda (*): <strong>Judul Bug</strong>,{" "}
              <strong>Langkah Reproduksi</strong>, dan <strong>Masalah yang Terjadi</strong>.
            </span>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!canSubmit || isSubmitting}
              style={{
                opacity: canSubmit && !isSubmitting ? 1 : 0.6,
                cursor: canSubmit && !isSubmitting ? "pointer" : "not-allowed",
              }}
            >
              {isSubmitting ? "Mengirim Laporan Bug..." : "Kirim Laporan Bug ke Developer"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
