import Link from "next/link";
import type { Metadata } from "next";
import { loadContentFromFs } from "@/lib/content-loader";
import { CHEATSHEET_ENTRIES } from "@/lib/cheatsheet-data";
import {
  buildCanonicalUrl,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from "@/lib/seo";
import {
  IconHtmlStruct,
  IconCssLayers,
  IconJsLogic,
  IconCapstoneApp,
  IconDatabase,
  IconGitBranch,
  IconShieldLock,
  IconTerminal,
  IconCheckCircle,
  IconBookBlueprint,
} from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "JCHRIMBA — Atelier Pemrograman Web Interaktif",
  description:
    "Studio belajar pemrograman web interaktif untuk pemula. Kuasai HTML, CSS, dan JavaScript di dalam sandbox terisolasi dengan penilaian AST & DOM otomatis.",
  alternates: { canonical: buildCanonicalUrl("/") },
  openGraph: {
    url: buildCanonicalUrl("/"),
    title: "JCHRIMBA — Atelier Pemrograman Web Interaktif",
    description:
      "Studio belajar pemrograman web interaktif untuk pemula. Kuasai HTML, CSS, dan JavaScript di dalam sandbox terisolasi dengan penilaian AST & DOM otomatis.",
  },
};

export default function LandingPage() {
  const courses = loadContentFromFs();
  const totalLessons = courses.reduce(
    (sum, c) => sum + c.modules.reduce((ms, m) => ms + m.lessons.length, 0),
    0
  );
  const cheatsheetCount = CHEATSHEET_ENTRIES.length;
  const webSiteJsonLd = buildWebSiteJsonLd();

  return (
    <div className="landing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(webSiteJsonLd) }}
      />
      {/* ── TECHNICAL STATUS TICKER ──────────────────────────────── */}
      <div className="studio-ticker">
        <div className="container studio-ticker-inner">
          <span className="studio-status-live">
            <span className="studio-led-jade" />
            <span>Ruang Praktik Kode Aman Aktif</span>
          </span>
          <span>Jalur Belajar Terstruktur: HTML · CSS · JavaScript</span>
          <span>Pemeriksaan Jawaban Kode Otomatis</span>
        </div>
      </div>

      {/* ── EDITORIAL BLUEPRINT HERO ─────────────────────────────── */}
      <section className="hero blueprint-surface">
        <div className="container hero-grid">
          <div className="hero-inner">
            <span className="studio-eyebrow">BELAJAR PEMROGRAMAN WEB · UNTUK PEMULA &amp; PRAKTISI</span>

            <h1 className="hero-title">
              Bangun fondasi web di studio yang{" "}
              <span className="editorial-serif">presisi &amp; hidup.</span>
            </h1>

            <p className="hero-subtitle">
              Bukan sekadar menonton video pasif. Tulis HTML, rancang tata letak CSS, dan jalankan
              logika JavaScript langsung di editor kode interaktif dengan pratinjau langsung,
              simulasi layar HP/desktop, dan pemeriksaan jawaban otomatis.
            </p>

            <div className="hero-cta">
              <Link href="/courses" className="btn btn-primary btn-lg">
                Masuk ke Materi Pembelajaran →
              </Link>
              <Link href="/playground" className="btn btn-secondary btn-lg">
                Buka Lab Playground
              </Link>
              <Link href="/roadmap" className="btn btn-ghost btn-lg">
                Peta Belajar
              </Link>
            </div>

            <div className="hero-metrics" aria-label="Ringkasan platform">
              <div className="hero-metric-cell">
                <span className="hero-metric-val">{totalLessons}</span>
                <span className="hero-metric-lbl">Materi, Kuis &amp; Latihan</span>
              </div>
              <div className="hero-metric-cell">
                <span className="hero-metric-val">{cheatsheetCount}</span>
                <span className="hero-metric-lbl">Referensi Kamus Kode</span>
              </div>
              <div className="hero-metric-cell">
                <span className="hero-metric-val">Gratis</span>
                <span className="hero-metric-lbl">Baca &amp; Praktik Tanpa Login</span>
              </div>
            </div>
          </div>

          {/* ── WORKBENCH BLUEPRINT SHOWCASE ─────────────────────── */}
          <div className="hero-workbench-card" aria-label="Pratinjau editor kode JCHRIMBA">
            <div className="hero-wb-topbar">
              <div className="hero-wb-tabs">
                <span className="hero-wb-tab">index.html</span>
                <span className="hero-wb-tab">style.css</span>
                <span className="hero-wb-tab active">script.js</span>
              </div>
              <span className="hero-wb-shield">
                <IconShieldLock size={13} />
                <span>Ruang Uji Aman</span>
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
                <span>✓ Fungsi sapaPelajar() lulus pemeriksaan</span>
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
              <span className="studio-eyebrow">JALUR BELAJAR · {courses.length} KURSUS</span>
              <h2>
                Dari fondasi web ke{" "}
                <span className="editorial-serif">proyek &amp; kolaborasi nyata.</span>
              </h2>
            </div>
            <p>
              Setiap tahap memadukan kuis pemahaman konsep, ruang praktik kode langsung di dalam
              materi, petunjuk bertahap, hingga sertifikat kelulusan terverifikasi.
            </p>
          </div>

          <div className="tracks-grid">
            {[
              {
                step: "TAHAP 01 · STRUKTUR",
                title: "HTML Dasar",
                desc: "Struktur halaman web yang rapi, penulisan teks teratur, tautan navigasi, gambar, tabel data, hingga formulir.",
                topics: ["Struktur Halaman", "Tag Semantik", "Formulir", "Aksesibilitas"],
                glyph: <IconHtmlStruct size={20} />,
                href: "/courses/html-dasar",
              },
              {
                step: "TAHAP 02 · TAMPILAN & TATA LETAK",
                title: "CSS Dasar & Layout Modern",
                desc: "Mengatur warna, Box Model, Flexbox, CSS Grid responsif, variabel warna, dan transisi hover halus.",
                topics: ["Box Model", "Flexbox", "CSS Grid", "Transisi & Variabel"],
                glyph: <IconCssLayers size={20} />,
                href: "/courses/css-dasar",
              },
              {
                step: "TAHAP 03 · LOGIKA & INTERAKSI",
                title: "JavaScript Dasar & Modern",
                desc: "Variabel, fungsi, manipulasi DOM, destructuring ES6, JSON, serta penyimpanan ringan di browser.",
                topics: ["Fungsi & Array", "DOM & Event", "ES6 & JSON", "localStorage"],
                glyph: <IconJsLogic size={20} />,
                href: "/courses/javascript-dasar",
              },
              {
                step: "TAHAP 04 · PROYEK AKHIR",
                title: "Proyek Akhir: Aplikasi Web",
                desc: "Rakit aplikasi Papan Tugas interaktif setelah menuntaskan HTML, CSS, dan JavaScript Dasar di dalam satu editor HTML, CSS, dan JavaScript terpadu.",
                topics: ["HTML + CSS + JS", "Daftar Data", "DOM Aman", "🔒 Prasyarat: HTML, CSS, JS"],
                glyph: <IconCapstoneApp size={20} />,
                href: "/courses/proyek-akhir-web",
              },
              {
                step: "JALUR PENDUKUNG · KOLABORASI",
                title: "Git & GitHub Dasar",
                desc: "Kelola riwayat kode, buat branch aman, lindungi file rahasia dengan .gitignore, dan kirim Pull Request di GitHub.",
                topics: ["init & status", "Commit Rapi", "Branch & PR", ".gitignore"],
                glyph: <IconGitBranch size={20} />,
                href: "/courses/git-dan-github-dasar",
              },
              {
                step: "JALUR PENDUKUNG · JARINGAN & AMAN",
                title: "HTTP, HTTPS & Keamanan Web",
                desc: "Pahami perjalanan request DNS/HTTP, enkripsi HTTPS/TLS, pencegahan XSS, dan dasar keamanan akun web.",
                topics: ["DNS & HTTP", "HTTPS / HSTS", "Anti-XSS", "Cookie HttpOnly"],
                glyph: <IconShieldLock size={20} />,
                href: "/courses/keamanan-web-dan-http",
              },
              {
                step: "JALUR PENDUKUNG · BASIS DATA",
                title: "SQL & PostgreSQL Dasar",
                desc: "Rancang tabel relasional dengan PK/FK, tulis query SELECT/JOIN yang aman, dan cegah SQL Injection.",
                topics: ["PK & FK", "SELECT / LIMIT", "INNER & LEFT JOIN", "Parameterized $1"],
                glyph: <IconDatabase size={20} />,
                href: "/courses/sql-dan-postgresql-dasar",
              },
              {
                step: "TAHAP 04 · EKOSISTEM LANJUTAN",
                title: "TypeScript & React Dasar",
                desc: "Ketik kode lebih aman dengan tipe data TypeScript, interface, serta bangun komponen React dan state interaktif.",
                topics: ["Tipe Data TS", "Interface", "Komponen & Props", "State & Event"],
                glyph: <IconJsLogic size={20} />,
                href: "/courses/typescript-dan-react-dasar",
              },
              {
                step: "JALUR DASAR · ALGORITMA",
                title: "Python & Dasar Algoritma",
                desc: "Pahami sintaks Python yang ringkas, percabangan, struktur data List & Dictionary, serta logika algoritma.",
                topics: ["Sintaks Python", "Fungsi & Kondisi", "List & Dict", "Algoritma Dasar"],
                glyph: <IconTerminal size={20} />,
                href: "/courses/python-dan-algoritma-dasar",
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

      {/* ── ARSITEKTUR KEAMANAN & FITUR BELAJAR ──────────────────── */}
      <section className="architecture-section">
        <div className="container">
          <div className="section-split-header">
            <div>
              <span className="studio-eyebrow">FITUR &amp; KEAMANAN BELAJAR</span>
              <h2>
                Perkakas kelas produksi,{" "}
                <span className="editorial-serif">aman sejak baris pertama.</span>
              </h2>
            </div>
            <p>
              Dirancang dengan perlindungan keamanan modern agar Anda bebas mencoba kode tanpa
              takut merusak browser atau data akun.
            </p>
          </div>

          <div className="arch-grid">
            <div className="arch-card">
              <div className="arch-card-head">
                <span>01 · KEAMANAN</span>
                <IconShieldLock size={16} />
              </div>
              <h3>Ruang Praktik Terisolasi</h3>
              <p>
                Kode dijalankan di area khusus yang terpisah dari akun Anda sehingga aman dari
                kebocoran data dan tidak bisa mengirim permintaan ke jaringan luar.
              </p>
            </div>

            <div className="arch-card">
              <div className="arch-card-head">
                <span>02 · ANTI-MACET</span>
                <IconTerminal size={16} />
              </div>
              <h3>Pelindung Perulangan &amp; Mode Manual</h3>
              <p>
                Jika kode tidak sengaja macet (perulangan tanpa henti), sistem menghentikannya
                otomatis dalam 3,5 detik. Tersedia juga mode Otomatis/Manual (<kbd>Ctrl+↵</kbd>).
              </p>
            </div>

            <div className="arch-card">
              <div className="arch-card-head">
                <span>03 · PENILAIAN</span>
                <IconCheckCircle size={16} />
              </div>
              <h3>Pemeriksaan Kode Otomatis di Server</h3>
              <p>
                Setiap jawaban latihan diperiksa otomatis oleh server untuk mengecek struktur HTML,
                gaya CSS, dan logika JavaScript Anda secara objektif.
              </p>
            </div>

            <div className="arch-card">
              <div className="arch-card-head">
                <span>04 · PRAKTIS</span>
                <IconBookBlueprint size={16} />
              </div>
              <h3>Simulasi Layar &amp; Simpan Otomatis</h3>
              <p>
                Coba tampilan web di layar Komputer, Tablet (768px), dan HP (375px), lengkap dengan
                penyimpanan draf otomatis serta petunjuk bertahap.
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
              <span className="studio-eyebrow">AKSES GRATIS · TANPA BIAYA</span>
              <h2>Mulai sesi pertamamu di Studio JCHRIMBA.</h2>
              <p>
                Simpan riwayat jawaban latihan, pantau persentase kelulusan, dan kuasai dasar
                pemrograman web langkah demi langkah.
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
