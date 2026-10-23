import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Pantau progres belajarmu dan riwayat latihan di JCHRIMBA.",
};

function formatSubmissionDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleDateString("id-ID");
  }
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;

  // Fetch user data, course catalog, and submission history in parallel
  const [
    enrollments,
    lessonProgressCount,
    passedExercisesCount,
    allCourses,
    recentSubmissions,
  ] = await Promise.all([
    db.enrollment.findMany({
      where: { userId },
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
    }),
    db.lessonProgress.count({
      where: { userId, completed: true },
    }),
    db.exerciseSubmission
      .findMany({
        where: { userId, passed: true },
        distinct: ["exerciseId"],
        select: { exerciseId: true },
      })
      .then((res) => res.length),
    db.course.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      select: { id: true, slug: true, title: true, _count: { select: { enrollments: true } } },
    }),
    db.exerciseSubmission.findMany({
      where: { userId },
      orderBy: { submittedAt: "desc" },
      take: 10,
      include: {
        exercise: {
          select: {
            id: true,
            slug: true,
            title: true,
            type: true,
            lesson: {
              select: {
                id: true,
                slug: true,
                title: true,
                module: {
                  select: {
                    title: true,
                    course: {
                      select: {
                        id: true,
                        slug: true,
                        title: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));

  const courseIcons: Record<string, string> = {
    "html-dasar": "🏗️",
    "css-dasar": "🎨",
    "javascript-dasar": "⚡",
  };

  return (
    <>
      <Navbar />
      <main style={{ padding: "3rem 0 5rem", minHeight: "calc(100vh - 64px)" }}>
        <div className="container">
          {/* Header */}
          <div style={{ marginBottom: "2.5rem" }}>
            <h1 style={{ marginBottom: "0.25rem" }}>
              Halo, {session.user.name?.split(" ")[0] ?? "Pelajar"} 👋
            </h1>
            <p style={{ color: "var(--color-text-secondary)" }}>
              Pantau progres belajar, eksplorasi materi baru, dan tinjau riwayat latihanmu.
            </p>
          </div>

          {/* Stats Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "1rem",
              marginBottom: "2.5rem",
            }}
          >
            {[
              { label: "Kursus Diikuti", value: enrollments.length, icon: "📚" },
              { label: "Pelajaran Selesai", value: lessonProgressCount, icon: "✅" },
              { label: "Latihan Lulus", value: passedExercisesCount, icon: "🏆" },
              { label: "Kursus Tersedia", value: allCourses.length, icon: "🎯" },
            ].map((stat) => (
              <div key={stat.label} className="card" style={{ textAlign: "center", padding: "1.5rem" }}>
                <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>{stat.icon}</div>
                <div style={{ fontSize: "2rem", fontWeight: 700 }} className="gradient-text">
                  {stat.value}
                </div>
                <div
                  style={{
                    fontSize: "0.875rem",
                    color: "var(--color-text-muted)",
                    marginTop: "0.25rem",
                  }}
                >
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Kursus saya / Jelajahi */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "2rem",
              marginBottom: "3rem",
            }}
          >
            {/* Enrolled courses */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "1rem",
                }}
              >
                <h2 style={{ fontSize: "1.25rem" }}>Kursus Saya</h2>
                <span style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  {enrollments.length} aktif
                </span>
              </div>

              {enrollments.length === 0 ? (
                <div className="card" style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
                  <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>📖</div>
                  <p style={{ color: "var(--color-text-muted)", marginBottom: "1rem" }}>
                    Belum ada kursus yang diikuti. Pilih materi pertamamu dan mulai belajar!
                  </p>
                  <Link href="/courses" className="btn btn-primary btn-sm">
                    Jelajahi Kursus
                  </Link>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {enrollments.map((enrollment) => {
                    const totalLessons = enrollment.course.modules.reduce(
                      (s, m) => s + m._count.lessons,
                      0
                    );
                    return (
                      <Link
                        key={enrollment.id}
                        href={`/courses/${enrollment.course.slug}`}
                        className="card card-hoverable"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "1rem",
                          padding: "1rem 1.25rem",
                          textDecoration: "none",
                        }}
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
                        <span style={{ color: "var(--color-purple-400)", fontSize: "1.25rem" }}>
                          →
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* All courses to explore */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "1rem",
                }}
              >
                <h2 style={{ fontSize: "1.25rem" }}>Katalog Kursus</h2>
                <Link
                  href="/courses"
                  style={{ fontSize: "0.875rem", color: "var(--color-cyan-400)" }}
                >
                  Lihat Semua →
                </Link>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {allCourses.map((course) => (
                  <Link
                    key={course.id}
                    href={`/courses/${course.slug}`}
                    className="card card-hoverable"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "1rem",
                      padding: "1rem 1.25rem",
                      textDecoration: "none",
                    }}
                  >
                    <span style={{ fontSize: "1.75rem" }}>
                      {courseIcons[course.slug] ?? "📖"}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>
                        {course.title}
                      </div>
                      <div style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                        {course._count.enrollments} pelajar terdaftar
                      </div>
                    </div>
                    {enrolledCourseIds.has(course.id) ? (
                      <span
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--color-success)",
                          fontWeight: 600,
                        }}
                      >
                        ✓ Diikuti
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--color-cyan-400)",
                          fontWeight: 600,
                        }}
                      >
                        Mulai →
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Submission History Section */}
          <div>
            <div style={{ marginBottom: "1.25rem" }}>
              <h2 style={{ fontSize: "1.25rem", marginBottom: "0.25rem" }}>
                Riwayat Submission Latihan
              </h2>
              <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                Hasil pengujian dan evaluasi server otomatis untuk kode latihanmu.
              </p>
            </div>

            {recentSubmissions.length === 0 ? (
              <div
                className="card"
                style={{
                  textAlign: "center",
                  padding: "3rem 1.5rem",
                  background: "var(--color-surface-800)",
                }}
              >
                <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>💻</div>
                <h3 style={{ fontSize: "1.125rem", marginBottom: "0.5rem" }}>
                  Belum Ada Riwayat Latihan
                </h3>
                <p
                  style={{
                    color: "var(--color-text-muted)",
                    maxWidth: "460px",
                    margin: "0 auto 1.5rem",
                    fontSize: "0.9375rem",
                  }}
                >
                  Kamu belum mengumpulkan latihan koding apa pun. Buka salah satu kursus dan selesaikan
                  tantangan interaktif di browser!
                </p>
                <Link href="/courses" className="btn btn-primary btn-sm">
                  Coba Latihan Sekarang
                </Link>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {recentSubmissions.map((sub) => {
                  const courseTitle =
                    sub.exercise.lesson.module.course.title || "Kursus";
                  const lessonTitle = sub.exercise.lesson.title;

                  return (
                    <div
                      key={sub.id}
                      className="card"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "1.25rem",
                        padding: "1rem 1.25rem",
                        flexWrap: "wrap",
                      }}
                    >
                      {/* Left: Status badge & Title */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "1rem",
                          minWidth: "260px",
                          flex: 1,
                        }}
                      >
                        <Badge variant={sub.passed ? "success" : "warning"}>
                          {sub.passed ? "✓ Lulus" : "Belum Lulus"}
                        </Badge>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 600,
                              color: "var(--color-text-primary)",
                              fontSize: "0.9375rem",
                            }}
                          >
                            {sub.exercise.title}
                          </div>
                          <div
                            style={{
                              fontSize: "0.8125rem",
                              color: "var(--color-text-muted)",
                              marginTop: "0.125rem",
                            }}
                          >
                            {courseTitle} › {lessonTitle}
                          </div>
                        </div>
                      </div>

                      {/* Middle: Score & Test stats */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "1.5rem",
                          fontSize: "0.875rem",
                        }}
                      >
                        <div>
                          <span style={{ color: "var(--color-text-muted)", marginRight: "0.35rem" }}>
                            Skor:
                          </span>
                          <span
                            style={{
                              fontWeight: 700,
                              color: sub.passed
                                ? "var(--color-success)"
                                : "var(--color-warning)",
                            }}
                          >
                            {sub.score}%
                          </span>
                        </div>
                        <div>
                          <span style={{ color: "var(--color-text-muted)", marginRight: "0.35rem" }}>
                            Tes:
                          </span>
                          <span style={{ fontWeight: 600 }}>
                            {sub.testsPassed}/{sub.testsTotal}
                          </span>
                        </div>
                        <div
                          style={{
                            color: "var(--color-text-muted)",
                            fontSize: "0.8125rem",
                            minWidth: "120px",
                          }}
                        >
                          {formatSubmissionDate(sub.submittedAt)}
                        </div>
                      </div>

                      {/* Right: Action link */}
                      <div>
                        <Link
                          href={`/exercise/${sub.exercise.id}`}
                          className="btn btn-secondary btn-sm"
                          style={{ whiteSpace: "nowrap" }}
                        >
                          {sub.passed ? "Buka Latihan →" : "Coba Lagi →"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
