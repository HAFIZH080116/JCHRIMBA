import Link from "next/link";
import type { Metadata } from "next";
import { loadContentFromFs, type CourseContent } from "@/lib/content-loader";
import { CHEATSHEET_ENTRIES } from "@/lib/cheatsheet-data";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { Badge } from "@/components/ui/Badge";
import { CourseTechGlyph, IconCheckCircle } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Peta Belajar & Roadmap Pemrograman Web",
  description:
    "Panduan urutan belajar pemrograman web dari nol hingga siap membangun proyek nyata di JCHRIMBA: HTML, CSS, JavaScript, Proyek Akhir, Git & GitHub, serta HTTP & Keamanan Web.",
  alternates: { canonical: buildCanonicalUrl("/roadmap") },
  openGraph: {
    url: buildCanonicalUrl("/roadmap"),
    title: "Peta Belajar & Roadmap Pemrograman Web | JCHRIMBA",
    description:
      "Urutan belajar pemrograman web terstruktur dari dasar HTML/CSS/JS hingga kolaborasi GitHub dan keamanan web.",
  },
};

interface RoadmapStage {
  stageLabel: string;
  title: string;
  subtitle: string;
  slugs: string[];
}

const ACTIVE_STAGES: RoadmapStage[] = [
  {
    stageLabel: "TAHAP 01 · FONDASI WEB",
    title: "Kuasai Tiga Pilar Halaman Web",
    subtitle:
      "Pelajari secara berurutan agar Anda memahami struktur dokumen, tata letak responsif, dan logika interaktif browser.",
    slugs: ["html-dasar", "css-dasar", "javascript-dasar"],
  },
  {
    stageLabel: "TAHAP 02 · PROYEK TERPADU",
    title: "Bangun Aplikasi Web Nyata",
    subtitle:
      "Satukan seluruh ilmu fondasi untuk membangun proyek aplikasi papan tugas lengkap dengan validasi otomatis.",
    slugs: ["proyek-akhir-web"],
  },
  {
    stageLabel: "TAHAP 03 · KETERAMPILAN DEVELOPER",
    title: "Kolaborasi Kode & Keamanan Web Dasar",
    subtitle:
      "Jalur pendukung tanpa prasyarat terkunci yang dapat dipelajari kapan saja untuk persiapan proyek tim dan deployment.",
    slugs: ["git-dan-github-dasar", "keamanan-web-dan-http", "sql-dan-postgresql-dasar"],
  },
  {
    stageLabel: "TAHAP 04 · EKOSISTEM LANJUTAN",
    title: "Framework Modern & Bahasa Serbaguna",
    subtitle:
      "Perluas kemampuan ke TypeScript & React untuk frontend modern serta Python & dasar algoritma untuk logika umum dan otomasi.",
    slugs: ["typescript-dan-react-dasar", "python-dan-algoritma-dasar"],
  },
];

const PLANNED_TOPICS = [
  {
    title: "Next.js & REST API",
    desc: "Routing full-stack, validasi server, autentikasi sesi aman, serta deployment produksi.",
  },
  {
    title: "Testing & CI/CD",
    desc: "Unit testing otomatis, lint, pemeriksaan tipe, dan alur rilis aman lewat GitHub Actions.",
  },
  {
    title: "Bahasa Inggris (i18n)",
    desc: "Persiapan dokumentasi dwibahasa Indonesia & Inggris untuk menjangkau pelajar global.",
  },
];

function summarizeCourse(course: CourseContent) {
  const modulesCount = course.modules.length;
  const lessonsCount = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const exercisesCount = course.modules.reduce(
    (sum, m) => sum + m.lessons.reduce((ls, l) => ls + l.exercises.length, 0),
    0
  );
  return { modulesCount, lessonsCount, exercisesCount };
}

export default function RoadmapPage() {
  const courses = loadContentFromFs();
  const bySlug = new Map(courses.map((c) => [c.slug, c]));

  const totalLessons = courses.reduce((sum, c) => sum + summarizeCourse(c).lessonsCount, 0);
  const totalExercises = courses.reduce((sum, c) => sum + summarizeCourse(c).exercisesCount, 0);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Peta Belajar", path: "/roadmap" },
  ]);

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Peta Belajar Pemrograman Web JCHRIMBA",
    itemListElement: courses.map((course, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: course.title,
      url: buildCanonicalUrl(`/courses/${course.slug}`),
    })),
  };

  return (
    <div className="catalog blueprint-surface" style={{ paddingBottom: "5rem" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemListJsonLd) }}
      />

      <div className="container" style={{ maxWidth: "1020px" }}>
        {/* ── HEADER ROADMAP ───────────────────────────────────────── */}
        <div className="catalog-header" style={{ marginBottom: "2.25rem" }}>
          <span className="studio-eyebrow">PETA BELAJAR TERSTRUKTUR</span>
          <h1 style={{ fontSize: "2.25rem", margin: "0.45rem 0 0.85rem" }}>
            Roadmap <span className="editorial-serif">Developer Web</span> dari Nol
          </h1>
          <p
            style={{
              maxWidth: "740px",
              color: "var(--color-text-secondary)",
              fontSize: "1.02rem",
              lineHeight: 1.65,
            }}
          >
            Bingung harus mulai dari mana? Ikuti jalur bertahap di bawah ini. Seluruh materi bacaan,{" "}
            <strong>{CHEATSHEET_ENTRIES.length} referensi Kamus Kode</strong>, dan Lab Playground
            dapat diakses gratis tanpa wajib login.
          </p>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1.25rem" }}>
            <Badge variant="success">{courses.length} Kursus Aktif</Badge>
            <Badge variant="muted">{totalLessons} Pelajaran</Badge>
            <Badge variant="muted">{totalExercises} Latihan Otomatis</Badge>
          </div>
        </div>

        {/* ── ACTIVE ROADMAP STAGES ────────────────────────────────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2.25rem" }}>
          {ACTIVE_STAGES.map((stage) => {
            const stageCourses = stage.slugs
              .map((slug) => bySlug.get(slug))
              .filter((c): c is CourseContent => Boolean(c));

            return (
              <section key={stage.stageLabel} aria-label={stage.title}>
                <div style={{ marginBottom: "1rem" }}>
                  <span className="studio-eyebrow">{stage.stageLabel}</span>
                  <h2 style={{ fontSize: "1.45rem", margin: "0.3rem 0 0.35rem" }}>{stage.title}</h2>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--color-text-muted)" }}>
                    {stage.subtitle}
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
                    gap: "1rem",
                  }}
                >
                  {stageCourses.map((course) => {
                    const stats = summarizeCourse(course);
                    const isCapstone = course.slug === "proyek-akhir-web";
                    return (
                      <Link
                        key={course.slug}
                        href={`/courses/${course.slug}`}
                        className="card"
                        style={{
                          padding: "1.35rem",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.75rem",
                          textDecoration: "none",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "0.75rem",
                          }}
                        >
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
                            <CourseTechGlyph slug={course.slug} size={22} colored />
                            <span
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                color: isCapstone ? "var(--color-accent)" : "var(--color-jade)",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.3rem",
                              }}
                            >
                              <IconCheckCircle size={12} />
                              <span>{isCapstone ? "PROYEK AKHIR" : "TERSEDIA GRATIS"}</span>
                            </span>
                          </div>
                        </div>

                        <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{course.title}</h3>
                        <p
                          style={{
                            margin: 0,
                            fontSize: "0.86rem",
                            color: "var(--color-text-secondary)",
                            lineHeight: 1.55,
                            flex: 1,
                          }}
                        >
                          {course.description}
                        </p>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.72rem",
                            color: "var(--color-text-muted)",
                            paddingTop: "0.65rem",
                            borderTop: "1px solid var(--color-surface-800)",
                          }}
                        >
                          <span>
                            {stats.modulesCount} Bab · {stats.lessonsCount} Materi · {stats.exercisesCount} Latihan
                          </span>
                          <span style={{ color: "var(--color-accent)", fontWeight: 700 }}>
                            Buka →
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* ── PLANNED / UPCOMING STAGE ─────────────────────────────── */}
          <section aria-label="Rencana Pengembangan Kurikulum Selanjutnya">
            <div style={{ marginBottom: "1rem" }}>
              <span className="studio-eyebrow">TAHAP 04 · RENCANA PENGEMBANGAN</span>
              <h2 style={{ fontSize: "1.45rem", margin: "0.3rem 0 0.35rem" }}>
                Topik Lanjutan yang Direncanakan
              </h2>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--color-text-muted)" }}>
                Topik berikut belum tersedia dan dijadwalkan ditambahkan bertahap setelah materi
                dan pengujiannya siap.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.9rem",
              }}
            >
              {PLANNED_TOPICS.map((topic) => (
                <div
                  key={topic.title}
                  className="card"
                  style={{
                    padding: "1.15rem",
                    borderStyle: "dashed",
                    opacity: 0.88,
                  }}
                >
                  <Badge variant="muted">Segera Hadir</Badge>
                  <h3 style={{ margin: "0.65rem 0 0.35rem", fontSize: "1rem" }}>{topic.title}</h3>
                  <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
                    {topic.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* ── CTA FOOTER ───────────────────────────────────────────── */}
        <div
          className="card"
          style={{
            marginTop: "2.5rem",
            padding: "1.75rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 0.25rem", fontSize: "1.1rem" }}>
              Siap mulai langkah pertama?
            </h3>
            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text-muted)" }}>
              Mulai dari HTML Dasar gratis sekarang, atau buka Kamus Kode untuk referensi cepat.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            <Link href="/courses/html-dasar" className="btn btn-primary btn-md">
              Mulai HTML Dasar →
            </Link>
            <Link href="/cheatsheet" className="btn btn-secondary btn-md">
              Buka Kamus Kode
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
