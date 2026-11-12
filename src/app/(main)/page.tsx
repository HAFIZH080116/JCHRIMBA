import Link from "next/link";
import type { Metadata } from "next";
import {
  IconHtmlStruct,
  IconCssLayers,
  IconJsLogic,
  IconCapstoneApp,
  IconShieldLock,
  IconTerminal,
  IconCheckCircle,
  IconBookBlueprint,
} from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "JCHRIMBA — Atelier Pemrograman Web Interaktif",
  description:
    "Studio belajar pemrograman web interaktif untuk pemula. Kuasai HTML, CSS, dan JavaScript di dalam sandbox terisolasi dengan penilaian AST & DOM otomatis.",
};

export default function LandingPage() {
  return (
    <div className="landing">
      {/* ── TECHNICAL STATUS TICKER ──────────────────────────────── */}
      <div className="studio-ticker">
        <div className="container studio-ticker-inner">
          <span className="studio-status-live">
            <span className="studio-led-jade" />
            <span>SYS.SANDBOX: OPAQUE-ORIGIN ISOLATION AKTIF</span>
          </span>
          <span>KURIKULUM TERSTRUKTUR: HTML5 · CSS3 · ES2024</span>
          <span>SERVER GRADER: AST + DOM VERIFICATION</span>
        </div>
      </div>

      {/* ── EDITORIAL BLUEPRINT HERO ─────────────────────────────── */}
      <section className="hero blueprint-surface">
        <div className="container hero-grid">
          <div className="hero-inner">
            <span className="studio-eyebrow">ATELIER PEMROGRAMAN WEB // EDISI PEMULA</span>

            <h1 className="hero-title">
              Bangun fondasi web di studio yang{" "}
              <span className="editorial-serif">presisi &amp; hidup.</span>
            </h1>

            <p className="hero-subtitle">
              Bukan sekadar menonton video pasif. Tulis HTML, rancang tata letak CSS, dan jalankan
              logika JavaScript langsung di workbench terisolasi dengan konsol virtual, simulasi
              layar responsif, serta verifikasi otomatis di sisi server.
            </p>

            <div className="hero-cta">
              <Link href="/courses" className="btn btn-primary btn-lg">
                Masuk ke Materi Pembelajaran →
              </Link>
              <Link href="/playground" className="btn btn-secondary btn-lg">
                Buka Lab Playground
              </Link>
            </div>

            <div className="hero-metrics" aria-label="Ringkasan platform">
              <div className="hero-metric-cell">
                <span className="hero-metric-val">23</span>
                <span className="hero-metric-lbl">Materi, Kuis &amp; Tantangan</span>
              </div>
              <div className="hero-metric-cell">
                <span className="hero-metric-val">AST+DOM</span>
                <span className="hero-metric-lbl">Mesin Penilai Server</span>
              </div>
              <div className="hero-metric-cell">
                <span className="hero-metric-val">Ctrl+K</span>
                <span className="hero-metric-lbl">Navigasi Cepat &amp; Lab Live</span>
              </div>
            </div>
          </div>

          {/* ── WORKBENCH BLUEPRINT SHOWCASE ─────────────────────── */}
          <div className="hero-workbench-card" aria-label="Pratinjau workbench JCHRIMBA">
            <div className="hero-wb-topbar">
              <div className="hero-wb-tabs">
                <span className="hero-wb-tab">index.html</span>
                <span className="hero-wb-tab">style.css</span>
                <span className="hero-wb-tab active">script.js</span>
              </div>
              <span className="hero-wb-shield">
                <IconShieldLock size={13} />
                <span>connect-src &apos;none&apos;</span>
              </span>
            </div>

            <pre className="hero-wb-code">
              <code>{`// Latihan 03 — Fungsi & Manipulasi Data
function sapaPelajar(nama, modulAktif) {
  const status = "SIAP PRAKTIK";
  return \`[\${status}] Halo \${nama}, lanjut ke \${modulAktif}\`;
}

console.log(sapaPelajar("Rimba", "Flexbox Architecture"));`}</code>
            </pre>

            <div className="hero-wb-output">
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.73rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                <span style={{ color: "var(--color-text-muted)" }}>[LOG 22:45:01]</span>{" "}
                [SIAP PRAKTIK] Halo Rimba, lanjut ke Flexbox Architecture
              </div>
              <div className="hero-wb-grader-row">
                <span>✓ AST_FUNCTION_DECLARED: sapaPelajar() terverifikasi</span>
                <span>SKOR 100%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MATRIKS KURIKULUM ────────────────────────────────────── */}
      <section className="curriculum-section">
        <div className="container">
          <div className="section-split-header">
            <div>
              <span className="studio-eyebrow">MATRIKS KURIKULUM // 01—04</span>
              <h2>
                Dari tiga fondasi ke{" "}
                <span className="editorial-serif">proyek aplikasi utuh.</span>
              </h2>
            </div>
            <p>
              Setiap modul memadukan kuis pemahaman konsep, laboratorium kode live di dalam materi,
              petunjuk bertingkat, hingga sertifikat kelulusan terverifikasi.
            </p>
          </div>

          <div className="tracks-grid">
            {[
              {
                step: "MODUL 01 // STRUKTUR",
                title: "HTML Dasar",
                desc: "Arsitektur dokumen semantik, hierarki tipografi, navigasi tautan, media, tabel data, hingga struktur formulir.",
                topics: ["DOM Tree", "Semantic Tags", "Forms", "A11y"],
                glyph: <IconHtmlStruct size={20} />,
                href: "/courses/html-dasar",
              },
              {
                step: "MODUL 02 // VISUAL & TATA LETAK",
                title: "CSS Dasar",
                desc: "Selektor presisi, sistem warna, perhitungan Box Model, hingga penyusunan komponen responsif dengan Flexbox.",
                topics: ["Selectors", "Box Model", "Flexbox", "Viewport"],
                glyph: <IconCssLayers size={20} />,
                href: "/courses/css-dasar",
              },
              {
                step: "MODUL 03 // LOGIKA & INTERAKSI",
                title: "JavaScript Dasar",
                desc: "Deklarasi variabel modern, tipe data, struktur fungsi modular, alur logika, serta manipulasi event DOM.",
                topics: ["const / let", "Functions", "DOM Events", "AST Checked"],
                glyph: <IconJsLogic size={20} />,
                href: "/courses/javascript-dasar",
              },
              {
                step: "MODUL 04 // CAPSTONE MULTI-FILE",
                title: "Proyek Akhir: Aplikasi Web",
                desc: "Rakit aplikasi Papan Tugas interaktif setelah menuntaskan HTML, CSS, dan JavaScript Dasar di dalam satu workbench multi-file.",
                topics: ["3-File Studio", "State Array", "Anti-XSS DOM", "🔒 Prasyarat: HTML, CSS, JS"],
                glyph: <IconCapstoneApp size={20} />,
                href: "/courses/proyek-akhir-web",
              },
            ].map((track) => (
              <Link key={track.step} href={track.href} className="track-card">
                <div className="track-card-top">
                  <span className="track-index">{track.step}</span>
                  <div className="track-glyph">{track.glyph}</div>
                </div>
                <h3 className="track-title">{track.title}</h3>
                <p className="track-desc">{track.desc}</p>
                <div className="track-topics">
                  {track.topics.map((t) => (
                    <span key={t} className="track-topic-chip">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="track-link">
                  <span>BUKA SILABUS</span>
                  <span>→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── ARSITEKTUR WORKBENCH & KEAMANAN ──────────────────────── */}
      <section className="architecture-section">
        <div className="container">
          <div className="section-split-header">
            <div>
              <span className="studio-eyebrow">PERKAKAS &amp; KEAMANAN STUDIO</span>
              <h2>
                Perkakas kelas produksi,{" "}
                <span className="editorial-serif">aman sejak baris pertama.</span>
              </h2>
            </div>
            <p>
              Dirancang dengan standar keamanan OWASP Top 10:2025 agar kamu bebas bereksperimen
              tanpa risiko merusak sesi atau membekukan browser.
            </p>
          </div>

          <div className="arch-grid">
            <div className="arch-card">
              <div className="arch-card-head">
                <span>01 / ISOLATION</span>
                <IconShieldLock size={16} />
              </div>
              <h3>Sandbox Opaque-Origin</h3>
              <p>
                Kode dieksekusi di iframe terisolasi penuh tanpa akses cookie, penyimpanan sesi,
                maupun jaringan eksternal (<code>connect-src &apos;none&apos;</code>).
              </p>
            </div>

            <div className="arch-card">
              <div className="arch-card-head">
                <span>02 / WATCHDOG</span>
                <IconTerminal size={16} />
              </div>
              <h3>Loop Guard &amp; Mode Manual</h3>
              <p>
                Detektor heartbeat 500ms otomatis memutus eksekusi <em>infinite loop</em> dalam
                3.5 detik, dilengkapi sakelar Auto/Manual &amp; pintasan <kbd>Ctrl+↵</kbd>.
              </p>
            </div>

            <div className="arch-card">
              <div className="arch-card-head">
                <span>03 / VERIFICATION</span>
                <IconCheckCircle size={16} />
              </div>
              <h3>Server AST &amp; CSS Grader</h3>
              <p>
                Penilaian dilakukan secara otoritatif di server menggunakan parser HTML, aturan
                deklarasi CSS, dan Abstract Syntax Tree (Acorn) JavaScript.
              </p>
            </div>

            <div className="arch-card">
              <div className="arch-card-head">
                <span>04 / WORKFLOW</span>
                <IconBookBlueprint size={16} />
              </div>
              <h3>Simulasi Layar &amp; Draft Lokal</h3>
              <p>
                Uji responsivitas di viewport Desktop, Tablet (768px), dan Seluler (375px) dengan
                penyimpanan draft otomatis serta petunjuk bertingkat.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA BLUEPRINT ────────────────────────────────────────── */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <div>
              <span className="studio-eyebrow">AKSES TERBUKA // TANPA BIAYA</span>
              <h2>Mulai sesi pertamamu di Studio JCHRIMBA.</h2>
              <p>
                Simpan riwayat submission latihan, pantau persentase kelulusan, dan kuasai dasar
                rekayasa web langkah demi langkah.
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Link href="/register" className="btn btn-primary btn-lg">
                Daftar Akun Gratis →
              </Link>
              <Link href="/courses" className="btn btn-secondary btn-lg">
                Jelajahi Materi
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
