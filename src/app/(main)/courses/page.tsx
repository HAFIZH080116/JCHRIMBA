import Link from "next/link";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/Badge";
import { CourseTechGlyph } from "@/components/ui/Icons";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kurikulum & Katalog Kursus",
  description:
    "Jelajahi kurikulum HTML, CSS, dan JavaScript terstruktur untuk pemula di Studio JCHRIMBA.",
};

const levelLabel: Record<string, string> = {
  BEGINNER: "Pemula",
  INTERMEDIATE: "Menengah",
  ADVANCED: "Lanjut",
};

export default async function CoursesPage() {
  const courses = await db.course.findMany({
    where: { published: true },
    orderBy: { order: "asc" },
    include: {
      _count: {
        select: { modules: true },
      },
      modules: {
        include: {
          _count: {
            select: { lessons: true },
          },
        },
      },
    },
  });

  const coursesWithLessonCount = courses.map((course) => ({
    ...course,
    lessonCount: course.modules.reduce(
      (sum, mod) => sum + mod._count.lessons,
      0
    ),
  }));

  return (
    <div className="catalog blueprint-surface">
      <div className="container">
        <div className="catalog-header">
          <span className="studio-eyebrow">INDEKS KURIKULUM // STUDIO JCHRIMBA</span>
          <h1>
            Katalog Disiplin <span className="editorial-serif">Rekayasa Web</span>
          </h1>
          <p>
            {courses.length} jalur kurikulum aktif — dilengkapi laboratorium kode interaktif dan
            verifikasi latihan otomatis.
          </p>
        </div>

        {courses.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "4rem 2rem" }}>
            <p style={{ color: "var(--color-text-muted)" }}>
              Belum ada kursus yang dipublikasikan. Jalankan seed database terlebih dahulu.
            </p>
          </div>
        ) : (
          <div className="courses-grid">
            {coursesWithLessonCount.map((course, idx) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="course-card animate-fade-in"
              >
                <div className="course-card-head">
                  <span className="track-index">
                    {`JALUR 0${idx + 1} // ${course.slug.toUpperCase()}`}
                  </span>
                  <div className="course-card-glyph">
                    <CourseTechGlyph slug={course.slug} size={20} />
                  </div>
                </div>

                <h2 className="course-card-title">{course.title}</h2>
                <p className="course-card-desc">{course.description}</p>

                <div className="course-card-meta">
                  <Badge variant="purple">
                    {levelLabel[course.level] ?? course.level}
                  </Badge>
                  <span>·</span>
                  <span>{course._count.modules} MODUL</span>
                  <span>·</span>
                  <span>{course.lessonCount} PELAJARAN</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
