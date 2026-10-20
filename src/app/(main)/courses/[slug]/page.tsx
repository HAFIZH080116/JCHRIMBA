import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await db.course.findUnique({ where: { slug } });
  if (!course) return { title: "Kursus Tidak Ditemukan" };
  return {
    title: course.title,
    description: course.description,
  };
}

const levelLabel: Record<string, string> = {
  BEGINNER: "Pemula",
  INTERMEDIATE: "Menengah",
  ADVANCED: "Lanjut",
};

const courseIcons: Record<string, string> = {
  "html-dasar": "🏗️",
  "css-dasar": "🎨",
  "javascript-dasar": "⚡",
};

export default async function CourseDetailPage({ params }: Props) {
  const { slug } = await params;

  const course = await db.course.findUnique({
    where: { slug, published: true },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            where: { published: true },
            orderBy: { order: "asc" },
            select: { id: true, slug: true, title: true, order: true },
          },
        },
      },
    },
  });

  if (!course) notFound();

  const totalLessons = course.modules.reduce(
    (sum, mod) => sum + mod.lessons.length,
    0
  );

  return (
    <div className="catalog" style={{ paddingTop: "3rem" }}>
      <div className="container">
        {/* Breadcrumb */}
        <nav style={{ marginBottom: "2rem", fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
          <Link href="/courses" style={{ color: "var(--color-text-muted)" }}>
            Kursus
          </Link>
          {" / "}
          <span style={{ color: "var(--color-text-primary)" }}>{course.title}</span>
        </nav>

        {/* Course header */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "2rem", alignItems: "start", marginBottom: "3rem" }}>
          <div>
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>
              {courseIcons[course.slug] ?? "📚"}
            </div>
            <h1 style={{ marginBottom: "0.75rem" }}>{course.title}</h1>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "1.0625rem", lineHeight: "1.7", marginBottom: "1.25rem" }}>
              {course.description}
            </p>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Badge variant="purple">{levelLabel[course.level] ?? course.level}</Badge>
              <Badge variant="muted">{course.modules.length} modul</Badge>
              <Badge variant="muted">{totalLessons} pelajaran</Badge>
            </div>
          </div>

          <div className="card" style={{ minWidth: "220px" }}>
            <ProgressBar value={0} label="Progres" showLabel />
            <Link
              href={`/learn/${course.slug}/${course.modules[0]?.lessons[0]?.slug ?? ""}`}
              className="btn btn-primary btn-md btn-full"
              style={{ marginTop: "1rem" }}
            >
              Mulai Belajar →
            </Link>
          </div>
        </div>

        {/* Modules & Lessons */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {course.modules.map((mod) => (
            <div key={mod.id} className="card" style={{ padding: "0" }}>
              <div style={{
                padding: "1.25rem 1.5rem",
                borderBottom: "1px solid var(--color-surface-700)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}>
                <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{mod.title}</h3>
                <span style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                  {mod.lessons.length} pelajaran
                </span>
              </div>
              <ul style={{ listStyle: "none", padding: "0.5rem 0", margin: 0 }}>
                {mod.lessons.map((lesson, idx) => (
                  <li key={lesson.id}>
                    <Link
                      href={`/learn/${course.slug}/${lesson.slug}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.75rem 1.5rem",
                        color: "var(--color-text-secondary)",
                        textDecoration: "none",
                        fontSize: "0.9375rem",
                        transition: "all 0.15s ease",
                      }}
                      className="lesson-nav-item"
                    >
                      <span style={{
                        width: "24px", height: "24px",
                        borderRadius: "50%",
                        background: "var(--color-surface-700)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "0.75rem", fontWeight: 700, flexShrink: 0,
                        color: "var(--color-text-muted)"
                      }}>
                        {idx + 1}
                      </span>
                      {lesson.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
