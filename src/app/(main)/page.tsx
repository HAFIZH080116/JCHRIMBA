import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "JCHRIMBA — Belajar kode, langsung terasa.",
  description:
    "Platform belajar pemrograman interaktif untuk pemula. Kuasai HTML, CSS, dan JavaScript dengan editor langsung di browser.",
};

export default function LandingPage() {
  return (
    <div className="landing">
      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div className="hero-badge">
              <span className="badge badge-purple">✦ Gratis untuk Pemula</span>
            </div>
            <h1 className="hero-title">
              Belajar kode,{" "}
              <span className="gradient-text">langsung terasa.</span>
            </h1>
            <p className="hero-subtitle">
              Kuasai HTML, CSS, dan JavaScript melalui pelajaran interaktif,
              editor kode langsung di browser, dan latihan dengan penilaian
              otomatis. Untuk pemula, dari nol.
            </p>
            <div className="hero-cta">
              <Link href="/courses" className="btn btn-primary btn-lg">
                Mulai Belajar Gratis →
              </Link>
              <Link href="/courses" className="btn btn-secondary btn-lg">
                Lihat Kursus
              </Link>
            </div>
            <div className="hero-stats">
              {[
                { value: "3", label: "Kursus" },
                { value: "20+", label: "Pelajaran" },
                { value: "100%", label: "Gratis" },
              ].map((stat) => (
                <div key={stat.label} className="hero-stat">
                  <span className="hero-stat-value gradient-text">{stat.value}</span>
                  <span className="hero-stat-label">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-code-card">
            <div className="code-card-header">
              <div className="code-card-dots">
                <span /><span /><span />
              </div>
              <span className="code-card-title">index.html</span>
            </div>
            <pre className="code-card-body">
              <code>{`<!DOCTYPE html>
<html lang="id">
  <head>
    <title>Halaman Pertamaku</title>
  </head>
  <body>
    <h1>Halo, Dunia!</h1>
    <p>Aku baru belajar HTML 🎉</p>
  </body>
</html>`}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* ── JALUR BELAJAR ─────────────────────────────────────────── */}
      <section className="tracks">
        <div className="container">
          <div className="section-header">
            <h2>Jalur Belajar</h2>
            <p>Dari nol sampai bisa membuat halaman web interaktif, langkah demi langkah.</p>
          </div>
          <div className="tracks-grid">
            {[
              { icon: "🏗️", step: "01", title: "HTML Dasar", desc: "Struktur dokumen, teks, tautan, gambar, tabel, dan form.", color: "orange", href: "/courses/html-dasar" },
              { icon: "🎨", step: "02", title: "CSS Dasar", desc: "Warna, tipografi, box model, dan layout flexbox.", color: "cyan", href: "/courses/css-dasar" },
              { icon: "⚡", step: "03", title: "JavaScript Dasar", desc: "Variabel, kondisi, fungsi, dan manipulasi DOM.", color: "purple", href: "/courses/javascript-dasar" },
            ].map((track) => (
              <Link key={track.step} href={track.href} className="track-card">
                <div className={`track-icon track-icon-${track.color}`}>{track.icon}</div>
                <div className="track-step">Tahap {track.step}</div>
                <h3 className="track-title">{track.title}</h3>
                <p className="track-desc">{track.desc}</p>
                <span className="track-link">Mulai belajar →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── CARA KERJA ────────────────────────────────────────────── */}
      <section className="how-it-works">
        <div className="container">
          <div className="section-header">
            <h2>Cara Kerja JCHRIMBA</h2>
            <p>Belajar dengan cara yang efektif dan menyenangkan.</p>
          </div>
          <div className="steps-grid">
            {[
              { num: "1", title: "Baca Penjelasan", desc: "Penjelasan konsep yang singkat dan mudah dipahami.", icon: "📖" },
              { num: "2", title: "Lihat Contoh Kode", desc: "Contoh kode yang bisa langsung kamu jalankan.", icon: "👀" },
              { num: "3", title: "Tulis Kode Sendiri", desc: "Editor kode langsung di browser — tulis dan lihat hasilnya seketika.", icon: "⌨️" },
              { num: "4", title: "Kerjakan Latihan", desc: "Latihan dengan penilaian otomatis dan petunjuk bertingkat.", icon: "✅" },
            ].map((step) => (
              <div key={step.num} className="step-card">
                <div className="step-icon">{step.icon}</div>
                <div className="step-num">{step.num}</div>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────── */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <h2>Siap mulai belajar?</h2>
            <p>Gratis selamanya. Tidak perlu kartu kredit.</p>
            <Link href="/register" className="btn btn-primary btn-lg">
              Daftar Sekarang — Gratis
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
