import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SavedNotesPanel } from "@/components/dashboard/SavedNotesPanel";
import { DashboardSideNav } from "@/components/dashboard/DashboardSideNav";
import { buildCertificateCode, syncCourseCompletion } from "@/lib/course-completion";
import { computeCourseLockStatus } from "@/lib/course-prerequisites";
import { calculateGamificationSummary } from "@/lib/gamification";
import {
  CourseTechGlyph,
  IconAward,
  IconBookBlueprint,
  IconBrandMark,
  IconCheckCircle,
  IconCompass,
  IconPlay,
  IconSettings,
  IconTerminal,
} from "@/components/ui/Icons";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard Studio",
  description: "Telemetri progres belajar, sertifikat kelulusan, dan buku catatan submission latihan di JCHRIMBA.",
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

function toLocalDateKey(d: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const da = String(d.getDate()).padStart(2, "0");
    return `${yr}-${mo}-${da}`;
  }
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    dbUser,
    enrollments,
    lessonProgressRows,
    passedExerciseRows,
    allCourses,
    recentSubmissions,
    weekSubmissions,
  ] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, role: true },
    }),
    db.enrollment.findMany({
      where: { userId },
      include: {
        course: {
          include: {
            modules: {
              orderBy: { order: "asc" },
              include: {
                lessons: {
                  where: { published: true },
                  orderBy: { order: "asc" },
                  select: { id: true, slug: true, title: true },
                },
              },
            },
          },
        },
      },
      orderBy: { enrolledAt: "desc" },
      take: 10,
    }),
    db.lessonProgress.findMany({
      where: { userId },
      orderBy: { lastViewedAt: "desc" },
      select: {
        lessonId: true,
        completed: true,
        completedAt: true,
        lastViewedAt: true,
        lesson: {
          select: {
            slug: true,
            title: true,
            module: {
              select: {
                courseId: true,
                course: { select: { slug: true, title: true } },
              },
            },
          },
        },
      },
    }),
    db.exerciseSubmission.findMany({
      where: { userId, passed: true },
      orderBy: [{ exerciseId: "asc" }, { hintsUsed: "asc" }],
      distinct: ["exerciseId"],
      select: { exerciseId: true, hintsUsed: true },
    }),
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
    db.exerciseSubmission.findMany({
      where: { userId, submittedAt: { gte: sevenDaysAgo } },
      select: { submittedAt: true },
    }),
  ]);

  const completedLessonIds = new Set(
    lessonProgressRows.filter((p) => p.completed).map((p) => p.lessonId)
  );
  const passedExercisesCount = passedExerciseRows.length;
  const zeroHintPassesCount = passedExerciseRows.filter((r) => r.hintsUsed === 0).length;
  const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));

  // Build per-enrollment computed state (next uncompleted lesson, completion %, certificate readiness)
  const baseEnrollments = await Promise.all(
    enrollments.map(async (enrollment) => {
      const flatLessons = enrollment.course.modules.flatMap((m) => m.lessons);
      const totalLessons = flatLessons.length;
      const doneCount = flatLessons.filter((l) => completedLessonIds.has(l.id)).length;
      const pct = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;
      const nextLesson = flatLessons.find((l) => !completedLessonIds.has(l.id)) ?? null;
      const isComplete = totalLessons > 0 && doneCount >= totalLessons;

      if (isComplete && !enrollment.completedAt) {
        await syncCourseCompletion(userId, enrollment.courseId);
      }

      return {
        enrollment,
        totalLessons,
        doneCount,
        pct,
        nextLesson,
        isComplete,
        certificateCode: isComplete
          ? buildCertificateCode(enrollment.id, enrollment.course.slug)
          : null,
      };
    })
  );

  const completedCourseSlugs = new Set(
    baseEnrollments.filter((e) => e.isComplete).map((e) => e.enrollment.course.slug)
  );

  const enrichedEnrollments = baseEnrollments.map((item) => {
    const lockInfo = computeCourseLockStatus(item.enrollment.course.slug, completedCourseSlugs);
    return {
      ...item,
      isLocked: lockInfo.isLocked,
      prerequisites: lockInfo.prerequisites,
    };
  });

  const earnedCertificatesCount = enrichedEnrollments.filter((e) => e.isComplete).length;

  // Smart Resume Target: prefer most recently viewed course that still has an unfinished lesson and is NOT locked
  const mostRecentCourseId = lessonProgressRows[0]?.lesson.module.courseId;
  const resumeEnrollment =
    enrichedEnrollments.find(
      (e) => !e.isLocked && e.enrollment.courseId === mostRecentCourseId && e.nextLesson !== null
    ) ??
    enrichedEnrollments.find((e) => !e.isLocked && e.nextLesson !== null) ??
    null;

  // 7-Day Activity Matrix
  const activityByDay = new Map<string, number>();
  for (const p of lessonProgressRows) {
    if (p.completedAt && p.completedAt >= sevenDaysAgo) {
      const key = toLocalDateKey(p.completedAt);
      activityByDay.set(key, (activityByDay.get(key) ?? 0) + 1);
    }
  }
  for (const s of weekSubmissions) {
    const key = toLocalDateKey(s.submittedAt);
    activityByDay.set(key, (activityByDay.get(key) ?? 0) + 1);
  }

  const dayFormatter = new Intl.DateTimeFormat("id-ID", { weekday: "short" });
  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + idx);
    const key = toLocalDateKey(d);
    const count = activityByDay.get(key) ?? 0;
    return {
      key,
      label: idx === 6 ? "HARI INI" : dayFormatter.format(d).toUpperCase(),
      count,
    };
  });
  const activeDaysInWeek = last7Days.filter((d) => d.count > 0).length;

  const gamification = calculateGamificationSummary({
    completedLessonsCount: completedLessonIds.size,
    passedExercisesCount,
    zeroHintPassesCount,
    earnedCertificatesCount,
    activeDaysInWeek,
  });

  const displayName =
    dbUser?.name?.split(" ")[0] ?? session.user.name?.split(" ")[0] ?? "Pelajar";
  if (dbUser?.role === "ADMIN") {
    redirect("/admin");
  }

  return (
    <>
      <Navbar />
      <main style={{ padding: "2rem 0 5rem" }} className="blueprint-surface">
        <div className="container">
          <div className="with-side-nav">
            <DashboardSideNav />

            <div style={{ minWidth: 0 }}>
              {/* ── KETERANGAN RINGKAS FUNGSI JCHRIMBA ─────────────────── */}
              <div className="dashboard-intro-banner" role="region" aria-label="Tentang JCHRIMBA">
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flex: "1 1 320px" }}>
                  <span style={{ color: "var(--color-accent)", display: "inline-flex", flexShrink: 0 }}>
                    <IconBrandMark size={20} />
                  </span>
                  <span>
                    <strong style={{ color: "var(--color-text-primary)" }}>JCHRIMBA</strong> adalah
                    platform belajar <strong>HTML, CSS, dan JavaScript</strong> interaktif dari nol
                    dengan editor kode, pratinjau langsung, dan pemeriksaan latihan otomatis.
                  </span>
                </div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontSize: "0.75rem", fontFamily: "var(--font-mono)", color: "var(--color-text-muted)" }}>
                  <CourseTechGlyph slug="html-dasar" size={15} colored />
                  <span>HTML</span>
                  <span>·</span>
                  <CourseTechGlyph slug="css-dasar" size={15} colored />
                  <span>CSS</span>
                  <span>·</span>
                  <CourseTechGlyph slug="javascript-dasar" size={15} colored />
                  <span>JS</span>
                </div>
              </div>

              {/* ── STUDIO HEADER ──────────────────────────────────────── */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  gap: "1.25rem",
                  flexWrap: "wrap",
                  marginBottom: "1.25rem",
                  paddingBottom: "1.1rem",
                  borderBottom: "1px solid var(--color-surface-800)",
                }}
              >
                <div>
                  <span className="studio-eyebrow">RINGKASAN BELAJAR</span>
                  <h1 style={{ fontSize: "clamp(1.65rem, 3vw, 2.25rem)", marginTop: "0.3rem", marginBottom: "0.2rem" }}>
                    Selamat datang, <span className="editorial-serif">{displayName}</span>
                  </h1>
                  <p style={{ fontSize: "0.9rem" }}>
                    Pantau progres materi, sertifikat kelulusan, dan riwayat jawaban latihanmu di satu tempat.
                  </p>
                </div>

                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  <Link href="/dashboard/profile" className="btn btn-secondary btn-sm">
                    <IconSettings size={15} />
                    <span>Profil &amp; Sertifikat</span>
                  </Link>
                  <Link href="/courses" className="btn btn-primary btn-sm">
                    Katalog Materi →
                  </Link>
                </div>
              </div>

              {/* ── SMART RESUME SPOTLIGHT & 7-DAY CADENCE STRIP ───────── */}
              <div className="dashboard-spotlight-grid">
                {resumeEnrollment && resumeEnrollment.nextLesson ? (
                  <div className="card dashboard-resume-card">
                    <div>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                        <CourseTechGlyph slug={resumeEnrollment.enrollment.course.slug} size={16} colored />
                        <span className="studio-eyebrow">LANJUTKAN BELAJAR</span>
                      </div>
                      <h2 style={{ fontSize: "1.2rem", marginTop: "0.35rem", marginBottom: "0.25rem" }}>
                        {resumeEnrollment.nextLesson.title}
                      </h2>
                      <p style={{ fontSize: "0.86rem" }}>
                        {resumeEnrollment.enrollment.course.title} · Progres saat ini{" "}
                        <strong>
                          {resumeEnrollment.doneCount}/{resumeEnrollment.totalLessons} materi (
                          {resumeEnrollment.pct}%)
                        </strong>
                      </p>
                    </div>

                    <Link
                      href={`/learn/${resumeEnrollment.enrollment.course.slug}/${resumeEnrollment.nextLesson.slug}`}
                      className="btn btn-primary btn-md"
                    >
                      <IconPlay size={13} />
                      <span>Lanjutkan Belajar →</span>
                    </Link>
                  </div>
                ) : (
                  <div className="card dashboard-resume-card">
                    <div>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                        <CourseTechGlyph slug="html-dasar" size={16} colored />
                        <span className="studio-eyebrow">
                          {earnedCertificatesCount > 0 ? "SEMUA JALUR AKTIF TUNTAS" : "MULAI DARI NOL"}
                        </span>
                      </div>
                      <h2 style={{ fontSize: "1.2rem", marginTop: "0.35rem", marginBottom: "0.25rem" }}>
                        {earnedCertificatesCount > 0
                          ? "Seluruh Jalur Aktif Telah Diselesaikan!"
                          : "Belum Ada Progres — Yuk Mulai Belajar HTML!"}
                      </h2>
                      <p style={{ fontSize: "0.86rem" }}>
                        {earnedCertificatesCount > 0
                          ? "Buka daftar sertifikatmu atau bereksperimen bebas di Lab Playground HTML/CSS/JS."
                          : "Mulai dari pelajaran pertama HTML Dasar untuk menyusun halaman web pertamamu langkah demi langkah."}
                      </p>
                    </div>

                    <Link
                      href={earnedCertificatesCount > 0 ? "/playground" : "/courses/html-dasar"}
                      className="btn btn-primary btn-md"
                    >
                      <IconPlay size={13} />
                      <span>
                        {earnedCertificatesCount > 0 ? "Buka Lab Playground →" : "Mulai Belajar HTML →"}
                      </span>
                    </Link>
                  </div>
                )}

            {/* 7-Day Activity Matrix */}
            <div className="card dashboard-cadence-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.75rem",
                }}
              >
                <span className="studio-eyebrow">RITME 7 HARI TERAKHIR</span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.72rem",
                    color: activeDaysInWeek > 0 ? "var(--color-jade)" : "var(--color-text-muted)",
                  }}
                >
                  {activeDaysInWeek}/7 HARI AKTIF
                </span>
              </div>

              <div className="cadence-days-row">
                {last7Days.map((day) => (
                  <div
                    key={day.key}
                    className={`cadence-day-cell${day.count > 0 ? " active" : ""}`}
                    title={`${day.label}: ${day.count} aktivitas`}
                  >
                    <span className="cadence-day-count">{day.count}</span>
                    <span className="cadence-day-label">{day.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── STATISTIK BELAJAR ──────────────────────────────────── */}
          <div className="dashboard-stats-grid">
            {[
              {
                code: "STATISTIK 01",
                label: "Jalur Diikuti",
                value: String(enrollments.length).padStart(2, "0"),
                icon: <IconBookBlueprint size={16} />,
              },
              {
                code: "STATISTIK 02",
                label: "Materi Selesai",
                value: String(completedLessonIds.size).padStart(2, "0"),
                icon: <IconCheckCircle size={16} />,
              },
              {
                code: "STATISTIK 03",
                label: "Latihan Lulus",
                value: String(passedExercisesCount).padStart(2, "0"),
                icon: <IconTerminal size={16} />,
              },
              {
                code: "STATISTIK 04",
                label: "Sertifikat Terbit",
                value: String(earnedCertificatesCount).padStart(2, "0"),
                icon: <IconAward size={16} />,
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

          {/* ── GAMIFICATION XP RANK & ACHIEVEMENT BADGES ──────────── */}
          <section className="card" style={{ padding: "1.5rem", marginBottom: "2.5rem" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
                marginBottom: "1rem",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span className="studio-eyebrow">{gamification.rankCode}</span>
                  <Badge variant="purple">{`${gamification.totalXp} XP`}</Badge>
                </div>
                <h2 style={{ fontSize: "1.2rem", marginTop: "0.3rem" }}>
                  Pangkat Studio: <span className="editorial-serif">{gamification.rankTitle}</span>
                </h2>
              </div>

              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.75rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {gamification.nextLevelXp
                  ? `${gamification.totalXp} / ${gamification.nextLevelXp} XP MENUJU LEVEL BERIKUTNYA (${gamification.progressToNextLevel}%)`
                  : "LEVEL TERTINGGI TERCAPAI (AHLI WEB)"}
                {" · "}
                <strong style={{ color: "var(--color-jade)" }}>
                  {gamification.unlockedBadgesCount}/{gamification.totalBadgesCount} LENCANA
                </strong>
              </div>
            </div>

            <div style={{ marginBottom: "1.25rem" }}>
              <ProgressBar value={gamification.progressToNextLevel} />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.75rem",
              }}
            >
              {gamification.badges.map((badge) => (
                <div
                  key={badge.id}
                  style={{
                    padding: "0.85rem 1rem",
                    borderRadius: "var(--radius-md)",
                    border: badge.unlocked
                      ? "1px solid rgba(16, 185, 129, 0.45)"
                      : "1px solid var(--color-surface-700)",
                    background: badge.unlocked
                      ? "rgba(16, 185, 129, 0.06)"
                      : "var(--color-surface-950)",
                    opacity: badge.unlocked ? 1 : 0.65,
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.3rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.5rem",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.68rem",
                        color: badge.unlocked ? "var(--color-jade)" : "var(--color-text-muted)",
                      }}
                    >
                      {badge.code}
                    </span>
                    <Badge variant={badge.unlocked ? "success" : "muted"}>
                      {badge.unlocked ? "TERBUKA ✓" : badge.progressLabel}
                    </Badge>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--color-text-primary)" }}>
                    {badge.title}
                  </div>
                  <p style={{ fontSize: "0.78rem", lineHeight: 1.45 }}>{badge.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── ACTIVE COURSES & DIRECTORY ─────────────────────────── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "1.75rem",
              marginBottom: "3rem",
            }}
          >
            {/* Enrolled courses with live progress bars + certificate unlock */}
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

              {enrichedEnrollments.length === 0 ? (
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
                  {enrichedEnrollments.map(
                    ({
                      enrollment,
                      totalLessons,
                      doneCount,
                      pct,
                      nextLesson,
                      isComplete,
                      isLocked,
                      certificateCode,
                    }) => (
                      <div
                        key={enrollment.id}
                        className="card"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.8rem",
                          padding: "1.1rem 1.25rem",
                          opacity: isLocked ? 0.85 : 1,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                          <div
                            className="course-card-glyph"
                            style={{ width: "36px", height: "36px" }}
                          >
                            <CourseTechGlyph slug={enrollment.course.slug} size={18} colored />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                              {enrollment.course.title}
                            </div>
                            <div
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.72rem",
                                color: isComplete
                                  ? "var(--color-jade)"
                                  : "var(--color-text-muted)",
                              }}
                            >
                              {doneCount}/{totalLessons} MATERI SELESAI ({pct}%)
                              {certificateCode ? ` · ${certificateCode}` : ""}
                            </div>
                          </div>
                          {isComplete ? (
                            <Badge variant="success">LULUS 100%</Badge>
                          ) : isLocked ? (
                            <Badge variant="warning">🔒 TERKUNCI</Badge>
                          ) : (
                            <Badge variant="muted">{`${pct}%`}</Badge>
                          )}
                        </div>

                        <ProgressBar value={pct} />

                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "0.6rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <Link
                            href={`/courses/${enrollment.course.slug}`}
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.74rem",
                              color: "var(--color-text-secondary)",
                            }}
                          >
                            Silabus Kursus →
                          </Link>

                          {isComplete ? (
                            <Link
                              href={`/certificates/${enrollment.id}`}
                              className="btn btn-primary btn-sm"
                            >
                              <IconAward size={14} />
                              <span>Lihat Sertifikat →</span>
                            </Link>
                          ) : isLocked ? (
                            <Link
                              href={`/courses/${enrollment.course.slug}`}
                              className="btn btn-secondary btn-sm"
                              style={{ borderColor: "rgba(245, 158, 11, 0.4)", color: "#fbbf24" }}
                            >
                              <span>🔒 Lihat Prasyarat →</span>
                            </Link>
                          ) : nextLesson ? (
                            <Link
                              href={`/learn/${enrollment.course.slug}/${nextLesson.slug}`}
                              className="btn btn-secondary btn-sm"
                            >
                              Lanjut: {nextLesson.title} →
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    )
                  )}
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
                <h2 style={{ fontSize: "1.2rem" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                    <IconCompass size={17} />
                    <span>Indeks Kurikulum</span>
                  </span>
                </h2>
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
                      <CourseTechGlyph slug={course.slug} size={18} colored />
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

          {/* ── PERSONAL BOOKMARKS & STUDY NOTES ───────────────────── */}
          <SavedNotesPanel />

          {/* ── SUBMISSION LEDGER ───────────────────────────────────── */}
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
                marginBottom: "1.15rem",
              }}
            >
              <div>
                <span className="studio-eyebrow">RIWAYAT JAWABAN TERBARU</span>
                <h2 style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
                  Riwayat Pemeriksaan Latihan
                </h2>
              </div>
              <Link
                href="/dashboard/submissions"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.75rem",
                  color: "var(--color-accent)",
                }}
              >
                LIHAT RIWAYAT LENGKAP →
              </Link>
            </div>

            {recentSubmissions.length === 0 ? (
              <div className="card" style={{ padding: "2.5rem 1.75rem" }}>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.4rem" }}>
                  Belum Ada Jawaban Latihan
                </h3>
                <p style={{ fontSize: "0.9rem", maxWidth: "520px", marginBottom: "1.25rem" }}>
                  Selesaikan latihan praktik di akhir pelajaran untuk menyimpan hasil pemeriksaan
                  HTML, CSS, dan JavaScript di sini.
                </p>
                <Link href="/courses" className="btn btn-primary btn-sm">
                  Pilih Tantangan Latihan →
                </Link>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                {recentSubmissions.map((sub) => {
                  const courseTitle = sub.exercise.lesson.module.course.title || "Kursus";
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
                        {sub.passed ? "Lihat →" : "Perbaiki →"}
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
