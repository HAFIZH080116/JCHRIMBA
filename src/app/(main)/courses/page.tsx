import Link from "next/link";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/Badge";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Katalog Kursus",
  description:
    "Jelajahi kursus HTML, CSS, dan JavaScript untuk pemula. Mulai belajar pemrograman web dari nol.",
};

const courseIcons: Record<string, string> = {
  "html-dasar": "🏗️",
  "css-dasar": "🎨",
  "javascript-dasar": "⚡",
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
    <div className="catalog">
      <div className="container">
        <div className="catalog-header">
          <h1>Katalog Kursus</h1>
          <p>
            {courses.length} kursus tersedia — semua gratis untuk pemula.
          </p>
        </div>

        {courses.length === 0 ? (
          <div
            className="card"
            style={{ textAlign: "center", padding: "4rem 2rem" }}
          >
            <p style={{ color: "var(--color-text-muted)" }}>
              Belum ada kursus tersedia. Cek kembali nanti!
            </p>
          </div>
        ) : (
          <div className="courses-grid">
            {coursesWithLessonCount.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="course-card animate-fade-in"
              >
                <div className="course-card-icon">
                  {courseIcons[course.slug] ?? "📚"}
                </div>
                <h2 className="course-card-title">{course.title}</h2>
                <p className="course-card-desc">{course.description}</p>
                <div className="course-card-meta">
                  <Badge variant="purple">
                    {levelLabel[course.level] ?? course.level}
                  </Badge>
                  <span>•</span>
                  <span>{course._count.modules} modul</span>
                  <span>•</span>
                  <span>{course.lessonCount} pelajaran</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
