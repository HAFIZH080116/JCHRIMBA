import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  CourseTechGlyph,
  IconBookBlueprint,
  IconCheckCircle,
  IconTerminal,
  IconCompass,
} from "@/components/ui/Icons";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard Studio",
  description: "Telemetri progres belajar dan buku catatan submission latihan di JCHRIMBA.",
};

function formatSubmissionDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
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

  const [
    enrollments,
    completedLessons,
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
          },
        },
      },
      orderBy: { enrolledAt: "desc" },
      take: 10,
    }),
    db.lessonProgress.findMany({
      where: { userId, completed: true },
      select: {
        lessonId: true,
        lesson: { select: { module: { select: { courseId: true } } } },
      },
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
      select: {
        id: true,
        slug: true,
        title: true,
        _count: { select: { enrollments: true } },
      },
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
  const completedCountByCourse = new Map<string, number>();
  for (const item of completedLessons) {
    const cid = item.lesson.module.courseId;
    completedCountByCourse.set(cid, (completedCountByCourse.get(cid) ?? 0) + 1);
  }

  return (
    <>
      <Navbar />
      <main style={{ padding: "3rem 0 5rem" }} className="blueprint-surface">
        <div className="container">
          {/* ── STUDIO HEADER ──────────────────────────────────────── */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "1.5rem",
              flexWrap: "wrap",
              marginBottom: "2.25rem",
              paddingBottom: "1.5rem",
              borderBottom: "1px solid var(--color-surface-800)",
            }}
          >
            <div>
              <span className="studio-eyebrow">TELEMETRI PELAJAR // RUANG KERJA</span>
              <h1 style={{ marginTop: "0.4rem", marginBottom: "0.25rem" }}>
                Selamat datang,{" "}
                <span className="editorial-serif">
                  {session.user.name?.split(" ")[0] ?? "Pelajar"}
                </span>
              </h1>
              <p style={{ fontSize: "0.95rem" }}>
                Ringkasan penyelesaian kurikulum, metrik verifikasi latihan, dan log submission
                server.
              </p>
            </div>
            <Link href="/courses" className="btn btn-primary btn-md">
              Buka Katalog Kurikulum →
            </Link>
          </div>

          {/* ── TELEMETRY STATS GRID ───────────────────────────────── */}
          <div className="dashboard-stats-grid">
            {[
              {
                code: "METRIK // 01",
                label: "Jalur Diikuti",
                value: String(enrollments.length).padStart(2, "0"),
                icon: <IconBookBlueprint size={16} />,
              },
              {
                code: "METRIK // 02",
                label: "Materi Selesai",
                value: String(completedLessons.length).padStart(2, "0"),
                icon: <IconCheckCircle size={16} />,
              },
              {
                code: "METRIK // 03",
                label: "Latihan Lulus",
                value: String(passedExercisesCount).padStart(2, "0"),
                icon: <IconTerminal size={16} />,
              },
              {
                code: "METRIK // 04",
                label: "Kurikulum Tersedia",
                value: String(allCourses.length).padStart(2, "0"),
                icon: <IconCompass size={16} />,
              },
            ].map((stat) => (
              <div key={stat.label} className="dashboard-stat-card">
                <div className="dashboard-stat-top">
                  <span>{stat.code}</span>
                  <span style={{ color: "var(--color-accent)" }}>{stat.icon}</span>
                </div>
                <div className="dashboard-stat-value">{stat.value}</div>
                <div style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)" }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* ── ACTIVE COURSES & DIRECTORY ─────────────────────────── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "1.75rem",
              marginBottom: "3rem",
            }}
          >
            {/* Enrolled courses with live progress bars */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "1rem",
                }}
              >
                <h2 style={{ fontSize: "1.2rem" }}>Jalur Studi Aktif</h2>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.74rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {enrollments.length} TERDAFTAR
                </span>
              </div>

              {enrollments.length === 0 ? (
                <div className="card" style={{ padding: "2.25rem 1.5rem" }}>
                  <p style={{ color: "var(--color-text-secondary)", marginBottom: "1rem" }}>
                    Belum ada jalur kurikulum yang dimulai. Buka pelajaran pertama untuk mencatat
                    progres otomatis.
                  </p>
                  <Link href="/courses" className="btn btn-primary btn-sm">
                    Mulai Jalur Pertama →
                  </Link>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {enrollments.map((enrollment) => {
                    const totalLessons = enrollment.course.modules.reduce(
                      (s, m) => s + m._count.lessons,
                      0
                    );
                    const doneCount = completedCountByCourse.get(enrollment.courseId) ?? 0;
                    const pct =
                      totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;

                    return (
                      <Link
                        key={enrollment.id}
                        href={`/courses/${enrollment.course.slug}`}
                        className="card card-hoverable"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.75rem",
                          padding: "1.1rem 1.25rem",
                          textDecoration: "none",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                          <div className="course-card-glyph" style={{ width: "36px", height: "36px" }}>
                            <CourseTechGlyph slug={enrollment.course.slug} size={18} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                              {enrollment.course.title}
                            </div>
                            <div
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.72rem",
                                color: "var(--color-text-muted)",
                              }}
                            >
                              {doneCount}/{totalLessons} MATERI SELESAI ({pct}%)
                            </div>
                          </div>
                          <span style={{ color: "var(--color-accent)", fontFamily: "var(--font-mono)" }}>
                            →
                          </span>
                        </div>
                        <ProgressBar value={pct} />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Full Course Index */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "1rem",
                }}
              >
                <h2 style={{ fontSize: "1.2rem" }}>Indeks Kurikulum</h2>
                <Link
                  href="/courses"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.74rem",
                    color: "var(--color-accent)",
                  }}
                >
                  LIHAT SEMUA →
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
                      gap: "0.85rem",
                      padding: "1rem 1.25rem",
                      textDecoration: "none",
                    }}
                  >
                    <div className="course-card-glyph" style={{ width: "36px", height: "36px" }}>
                      <CourseTechGlyph slug={course.slug} size={18} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                        {course.title}
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.72rem",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {course._count.enrollments} PELAJAR AKTIF
                      </div>
                    </div>
                    {enrolledCourseIds.has(course.id) ? (
                      <Badge variant="success">AKTIF</Badge>
                    ) : (
                      <Badge variant="muted">MULAI →</Badge>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* ── SUBMISSION LEDGER ───────────────────────────────────── */}
          <div>
            <div style={{ marginBottom: "1.15rem" }}>
              <span className="studio-eyebrow">LOG EVALUASI SERVER</span>
              <h2 style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
                Riwayat Verifikasi Latihan
              </h2>
            </div>

            {recentSubmissions.length === 0 ? (
              <div className="card" style={{ padding: "2.5rem 1.75rem" }}>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.4rem" }}>
                  Belum Ada Catatan Submission
                </h3>
                <p style={{ fontSize: "0.9rem", maxWidth: "520px", marginBottom: "1.25rem" }}>
                  Selesaikan tantangan praktik di akhir pelajaran untuk merekam hasil pengujian
                  AST, CSS, dan DOM di sini.
                </p>
                <Link href="/courses" className="btn btn-primary btn-sm">
                  Pilih Tantangan Latihan →
                </Link>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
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
                        padding: "0.95rem 1.25rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.9rem",
                          minWidth: "250px",
                          flex: 1,
                        }}
                      >
                        <Badge variant={sub.passed ? "success" : "warning"}>
                          {sub.passed ? "LULUS" : "REVISI"}
                        </Badge>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              color: "var(--color-text-primary)",
                              fontSize: "0.925rem",
                            }}
                          >
                            {sub.exercise.title}
                          </div>
                          <div
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.72rem",
                              color: "var(--color-text-muted)",
                              marginTop: "0.15rem",
                            }}
                          >
                            {courseTitle.toUpperCase()} / {lessonTitle} · MODE {sub.exercise.type}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "1.35rem",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.78rem",
                        }}
                      >
                        <div>
                          <span style={{ color: "var(--color-text-muted)" }}>SKOR </span>
                          <strong
                            style={{
                              color: sub.passed ? "var(--color-jade)" : "var(--color-amber)",
                            }}
                          >
                            {sub.score}%
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: "var(--color-text-muted)" }}>TES </span>
                          <strong>
                            {sub.testsPassed}/{sub.testsTotal}
                          </strong>
                        </div>
                        <div style={{ color: "var(--color-text-muted)", fontSize: "0.73rem" }}>
                          {formatSubmissionDate(sub.submittedAt)}
                        </div>
                      </div>

                      <Link
                        href={`/exercise/${sub.exercise.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        {sub.passed ? "Inspeksi →" : "Perbaiki →"}
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
