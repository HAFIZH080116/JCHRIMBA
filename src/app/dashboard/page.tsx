import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { db } from "@/lib/db";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Pantau progres belajarmu di JCHRIMBA.",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Fetch user's enrollments and recent progress
  const enrollments = await db.enrollment.findMany({
    where: { userId: session.user.id },
    include: {
      course: {
        include: {
          modules: {
            include: {
              _count: { select: { lessons: true } },
            },
          },
          _count: { select: { enrollments: true } },
        },
      },
    },
    orderBy: { enrolledAt: "desc" },
    take: 10,
  });

  const lessonProgressCount = await db.lessonProgress.count({
    where: { userId: session.user.id, completed: true },
  });

  const allCourses = await db.course.findMany({
    where: { published: true },
    orderBy: { order: "asc" },
    select: { id: true, slug: true, title: true, _count: { select: { enrollments: true } } },
  });

  const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));

  const courseIcons: Record<string, string> = {
    "html-dasar": "🏗️",
    "css-dasar": "🎨",
    "javascript-dasar": "⚡",
  };

  return (
    <>
      <Navbar />
      <main style={{ padding: "3rem 0", minHeight: "calc(100vh - 64px)" }}>
        <div className="container">
          {/* Header */}
          <div style={{ marginBottom: "2.5rem" }}>
            <h1 style={{ marginBottom: "0.25rem" }}>
              Halo, {session.user.name?.split(" ")[0] ?? "Pelajar"} 👋
            </h1>
            <p style={{ color: "var(--color-text-secondary)" }}>
              Terus semangat belajar!
            </p>
          </div>

          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "2.5rem" }}>
            {[
              { label: "Kursus Diikuti", value: enrollments.length, icon: "📚" },
              { label: "Pelajaran Selesai", value: lessonProgressCount, icon: "✅" },
              { label: "Kursus Tersedia", value: allCourses.length, icon: "🎯" },
            ].map((stat) => (
              <div key={stat.label} className="card" style={{ textAlign: "center", padding: "1.5rem" }}>
                <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>{stat.icon}</div>
                <div style={{ fontSize: "2rem", fontWeight: 700 }} className="gradient-text">{stat.value}</div>
                <div style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Kursus saya / Jelajahi */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
            {/* Enrolled courses */}
            <div>
              <h2 style={{ fontSize: "1.125rem", marginBottom: "1rem" }}>Kursus Saya</h2>
              {enrollments.length === 0 ? (
                <div className="card" style={{ textAlign: "center", padding: "2rem" }}>
                  <p style={{ color: "var(--color-text-muted)", marginBottom: "1rem" }}>
                    Belum ada kursus yang diikuti.
                  </p>
                  <Link href="/courses" className="btn btn-primary btn-sm">
                    Jelajahi Kursus
                  </Link>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {enrollments.map((enrollment) => {
                    const totalLessons = enrollment.course.modules.reduce(
                      (s, m) => s + m._count.lessons, 0
                    );
                    return (
                      <Link
                        key={enrollment.id}
                        href={`/courses/${enrollment.course.slug}`}
                        className="card"
                        style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", textDecoration: "none" }}
                      >
                        <span style={{ fontSize: "1.75rem" }}>
                          {courseIcons[enrollment.course.slug] ?? "📖"}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>
                            {enrollment.course.title}
                          </div>
                          <div style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                            {totalLessons} pelajaran
                          </div>
                        </div>
                        <span style={{ color: "var(--color-purple-400)", fontSize: "1.25rem" }}>→</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* All courses to explore */}
            <div>
              <h2 style={{ fontSize: "1.125rem", marginBottom: "1rem" }}>Semua Kursus</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {allCourses.map((course) => (
                  <Link
                    key={course.id}
                    href={`/courses/${course.slug}`}
                    className="card"
                    style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", textDecoration: "none" }}
                  >
                    <span style={{ fontSize: "1.75rem" }}>
                      {courseIcons[course.slug] ?? "📖"}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>
                        {course.title}
                      </div>
                    </div>
                    {enrolledCourseIds.has(course.id) ? (
                      <span style={{ fontSize: "0.75rem", color: "var(--color-success)", fontWeight: 600 }}>
                        ✓ Diikuti
                      </span>
                    ) : (
                      <span style={{ fontSize: "0.75rem", color: "var(--color-cyan-400)", fontWeight: 600 }}>
                        Mulai →
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
