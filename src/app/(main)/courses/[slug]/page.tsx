import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { CourseTechGlyph, IconAward } from "@/components/ui/Icons";
import { buildCertificateCode, syncCourseCompletion } from "@/lib/course-completion";
import { checkCoursePrerequisites } from "@/lib/course-prerequisites";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildCourseJsonLd,
  serializeJsonLd,
} from "@/lib/seo";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

const getPublishedCourseBySlug = cache(async (slug: string) => {
  return db.course.findUnique({
    where: { slug, published: true },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            where: { published: true },
            orderBy: { order: "asc" },
            select: {
              id: true,
              slug: true,
              title: true,
              objective: true,
              order: true,
              exercises: {
                orderBy: { order: "asc" },
                select: { id: true, title: true, type: true },
              },
            },
          },
        },
      },
    },
  });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getPublishedCourseBySlug(slug);
  if (!course) return { title: "Kursus Tidak Ditemukan" };
  const canonical = buildCanonicalUrl(`/courses/${course.slug}`);
  return {
    title: course.title,
    description: course.description,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      title: `${course.title} | JCHRIMBA`,
      description: course.description,
    },
  };
}

const levelLabel: Record<string, string> = {
  BEGINNER: "Pemula",
  INTERMEDIATE: "Menengah",
  ADVANCED: "Lanjut",
};

export default async function CourseDetailPage({ params }: Props) {
  const { slug } = await params;

  const course = await getPublishedCourseBySlug(slug);

  if (!course) notFound();

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const totalLessons = allLessons.length;
  const totalExercises = allLessons.reduce((acc, l) => acc + l.exercises.length, 0);

  const session = await auth();
  const completedLessonIds = new Set<string>();
  const passedExerciseIds = new Set<string>();
  let certificateId: string | null = null;
  let certificateCode: string | null = null;

  if (session?.user?.id && totalLessons > 0) {
    const [completed, passedSubs] = await Promise.all([
      db.lessonProgress.findMany({
        where: {
          userId: session.user.id,
          completed: true,
          lesson: { module: { courseId: course.id } },
        },
        select: { lessonId: true },
      }),
      db.exerciseSubmission.findMany({
        where: {
          userId: session.user.id,
          passed: true,
          exercise: { lesson: { module: { courseId: course.id } } },
        },
        distinct: ["exerciseId"],
        select: { exerciseId: true },
      }),
    ]);
    completed.forEach((p) => completedLessonIds.add(p.lessonId));
    passedSubs.forEach((s) => passedExerciseIds.add(s.exerciseId));

    if (completedLessonIds.size >= totalLessons) {
      const status = await syncCourseCompletion(session.user.id, course.id);
      if (status.courseCompleted && status.enrollmentId) {
        certificateId = status.enrollmentId;
        certificateCode = buildCertificateCode(status.enrollmentId, course.slug);
      }
    }
  }

  const progressPercent =
    totalLessons > 0
      ? Math.round((completedLessonIds.size / totalLessons) * 100)
      : 0;

  // Check prerequisites (e.g. Proyek Akhir requires HTML, CSS, JS)
  const lockStatus = await checkCoursePrerequisites(session?.user?.id ?? null, course.slug);

  // Pick first incomplete lesson for "Lanjutkan Belajar", else first lesson
  const nextTargetLesson =
    allLessons.find((l) => !completedLessonIds.has(l.id)) ?? allLessons[0];

  const courseJsonLd = buildCourseJsonLd({
    slug: course.slug,
    title: course.title,
    description: course.description,
    level: course.level,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Kurikulum", path: "/courses" },
    { name: course.title, path: `/courses/${course.slug}` },
  ]);

  return (
    <div className="catalog">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(courseJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <div className="container">
        {/* Breadcrumb */}
        <nav
          style={{
            marginBottom: "1.75rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            color: "var(--color-text-muted)",
          }}
        >
          <Link href="/courses" style={{ color: "var(--color-text-muted)" }}>
            KURIKULUM
          </Link>
          {" / "}
          <span style={{ color: "var(--color-accent)" }}>
            {course.title}
          </span>
        </nav>

        {/* Course Header */}
        <div className="course-hero-grid">
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.75rem",
                marginBottom: "1rem",
              }}
            >
              <div className="course-card-glyph">
                <CourseTechGlyph slug={course.slug} size={22} colored />
              </div>
              <span className="studio-eyebrow">SILABUS &amp; MODUL PRAKTIK</span>
            </div>

            <h1 style={{ marginBottom: "0.75rem" }}>{course.title}</h1>
            <p
              style={{
                color: "var(--color-text-secondary)",
                fontSize: "1.025rem",
                lineHeight: "1.7",
                marginBottom: "1.25rem",
                maxWidth: "660px",
              }}
            >
              {course.description}
            </p>
            <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
              <Badge variant="purple">{levelLabel[course.level] ?? course.level}</Badge>
              {lockStatus.isLocked && <Badge variant="warning">🔒 TERKUNCI</Badge>}
              <Badge variant="muted">{course.modules.length} MODUL</Badge>
              <Badge variant="muted">{totalLessons} PELAJARAN</Badge>
              <Badge variant="muted">{totalExercises} TANTANGAN PRAKTIK</Badge>
            </div>
          </div>

          <div className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
                color: "var(--color-text-muted)",
                marginBottom: "0.5rem",
              }}
            >
              <span>PROGRES STUDI</span>
              <span style={{ color: "var(--color-text-primary)", fontWeight: 700 }}>
                {completedLessonIds.size}/{totalLessons} ({progressPercent}%)
              </span>
            </div>
            <ProgressBar value={progressPercent} />
            {lockStatus.isLocked ? (
              <div style={{ marginTop: "1.1rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                <div
                  style={{
                    padding: "0.85rem 1rem",
                    borderRadius: "8px",
                    background: "rgba(245, 158, 11, 0.08)",
                    border: "1px solid rgba(245, 158, 11, 0.35)",
                    fontSize: "0.82rem",
                    lineHeight: 1.5,
                  }}
                >
                  <strong style={{ display: "block", marginBottom: "0.25rem", color: "#fbbf24" }}>
                    🔒 Proyek Akhir Terkunci
                  </strong>
                  <p style={{ margin: "0 0 0.55rem", color: "var(--color-text-secondary)", fontSize: "0.76rem" }}>
                    Selesaikan seluruh materi pada 3 kursus fondasi berikut untuk membuka akses proyek:
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    {lockStatus.prerequisites.map((p) => (
                      <div
                        key={p.slug}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "0.35rem 0.6rem",
                          borderRadius: "4px",
                          background: "rgba(0, 0, 0, 0.25)",
                          fontSize: "0.74rem",
                        }}
                      >
                        <span style={{ color: p.completed ? "var(--color-jade)" : "var(--color-text-secondary)" }}>
                          {p.completed ? "✓" : "○"} {p.title}
                        </span>
                        {p.completed ? (
                          <span
                            style={{
                              color: "var(--color-jade)",
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.68rem",
                              fontWeight: 700,
                            }}
                          >
                            SELESAI
                          </span>
                        ) : (
                          <Link
                            href={`/courses/${p.slug}`}
                            style={{
                              color: "var(--color-accent)",
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.7rem",
                              textDecoration: "underline",
                            }}
                          >
                            Buka Kursus →
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  disabled
                  className="btn btn-secondary btn-md btn-full"
                  style={{ opacity: 0.65, cursor: "not-allowed" }}
                >
                  <span>🔒 Terkunci (Selesaikan 3 Kursus)</span>
                </button>
              </div>
            ) : certificateId ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginTop: "1.1rem" }}>
                <Link
                  href={`/certificates/${certificateId}`}
                  className="btn btn-primary btn-md btn-full"
                >
                  <IconAward size={16} />
                  <span>Lihat Sertifikat Kelulusan →</span>
                </Link>
                {certificateCode && (
                  <div
                    style={{
                      textAlign: "center",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.7rem",
                      color: "var(--color-jade)",
                    }}
                  >
                    Nomor Sertifikat: {certificateCode}
                  </div>
                )}
              </div>
            ) : (
              nextTargetLesson && (
                <Link
                  href={`/learn/${course.slug}/${nextTargetLesson.slug}`}
                  className="btn btn-primary btn-md btn-full"
                  style={{ marginTop: "1.1rem" }}
                >
                  {completedLessonIds.size > 0 ? "Lanjutkan Materi →" : "Mulai Pelajaran 01 →"}
                </Link>
              )
            )}
          </div>
        </div>

        {/* Modules & Lessons */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {course.modules.map((mod, modIdx) => (
            <div key={mod.id} className="card" style={{ padding: "0", overflow: "hidden" }}>
              <div
                style={{
                  padding: "1.1rem 1.5rem",
                  background: "var(--color-surface-950)",
                  borderBottom: "1px solid var(--color-surface-700)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                  <CourseTechGlyph slug={course.slug} size={16} colored />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "var(--color-accent)",
                    }}
                  >
                    BAB 0{modIdx + 1}
                  </span>
                  <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{mod.title}</h3>
                </div>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.72rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {mod.lessons.length} MATERI
                </span>
              </div>

              <ul style={{ listStyle: "none", padding: "0.35rem 0", margin: 0 }}>
                {mod.lessons.map((lesson, idx) => {
                  const isDone = completedLessonIds.has(lesson.id);
                  const primaryEx = lesson.exercises[0];
                  const isExPassed = primaryEx ? passedExerciseIds.has(primaryEx.id) : false;

                  return (
                    <li
                      key={lesson.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.85rem",
                        padding: "0.8rem 1.5rem",
                        borderBottom:
                          idx < mod.lessons.length - 1
                            ? "1px solid var(--color-surface-800)"
                            : "none",
                        flexWrap: "wrap",
                        opacity: lockStatus.isLocked ? 0.75 : 1,
                      }}
                      className={lockStatus.isLocked ? undefined : "lesson-nav-item"}
                    >
                      {lockStatus.isLocked ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "0.85rem",
                            color: "var(--color-text-secondary)",
                            fontSize: "0.925rem",
                            flex: "1 1 260px",
                            minWidth: 0,
                          }}
                        >
                          <span
                            style={{
                              width: "24px",
                              height: "24px",
                              borderRadius: "4px",
                              background: "rgba(245, 158, 11, 0.12)",
                              border: "1px solid rgba(245, 158, 11, 0.3)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.72rem",
                              flexShrink: 0,
                              marginTop: "0.1rem",
                              color: "#fbbf24",
                            }}
                          >
                            🔒
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, color: "var(--color-text-secondary)" }}>
                              {lesson.title}
                            </div>
                            {lesson.objective && (
                              <div
                                style={{
                                  fontSize: "0.8rem",
                                  color: "var(--color-text-muted)",
                                  marginTop: "0.15rem",
                                }}
                              >
                                {lesson.objective}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <Link
                          href={`/learn/${course.slug}/${lesson.slug}`}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "0.85rem",
                            color: isDone
                              ? "var(--color-text-primary)"
                              : "var(--color-text-secondary)",
                            textDecoration: "none",
                            fontSize: "0.925rem",
                            flex: "1 1 260px",
                            minWidth: 0,
                          }}
                        >
                          <span
                            style={{
                              width: "24px",
                              height: "24px",
                              borderRadius: "4px",
                              background: isDone
                                ? "rgba(16, 185, 129, 0.16)"
                                : "var(--color-surface-800)",
                              border: isDone
                                ? "1px solid rgba(16, 185, 129, 0.45)"
                                : "1px solid var(--color-surface-700)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.7rem",
                              fontWeight: 700,
                              flexShrink: 0,
                              marginTop: "0.1rem",
                              color: isDone ? "#34d399" : "var(--color-text-muted)",
                            }}
                          >
                            {isDone ? "✓" : `0${idx + 1}`}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                color: "var(--color-text-primary)",
                                display: "flex",
                                alignItems: "center",
                                gap: "0.45rem",
                              }}
                            >
                              <CourseTechGlyph slug={course.slug} size={14} colored />
                              <span>{lesson.title}</span>
                            </div>
                            {lesson.objective && (
                              <div
                                style={{
                                  fontSize: "0.8rem",
                                  color: "var(--color-text-muted)",
                                  marginTop: "0.15rem",
                                }}
                              >
                                {lesson.objective}
                              </div>
                            )}
                          </div>
                        </Link>
                      )}

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.65rem",
                          flexWrap: "wrap",
                        }}
                      >
                        {lockStatus.isLocked ? (
                          <span
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.72rem",
                              color: "#fbbf24",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.3rem",
                            }}
                          >
                            🔒 TERKUNCI
                          </span>
                        ) : (
                          <>
                            {primaryEx && (
                              <Link
                                href={`/exercise/${primaryEx.id}`}
                                className="sandbox-action-btn"
                                style={{
                                  padding: "0.28rem 0.6rem",
                                  fontSize: "0.7rem",
                                  textDecoration: "none",
                                  borderColor: isExPassed
                                    ? "rgba(16, 185, 129, 0.45)"
                                    : undefined,
                                  color: isExPassed ? "var(--color-jade)" : undefined,
                                }}
                                title={`Tantangan praktik: ${primaryEx.title}`}
                              >
                                <span>
                                  {isExPassed
                                    ? `LATIHAN ${primaryEx.type === "MULTI" ? "PROYEK" : primaryEx.type} ✓`
                                    : `LATIHAN ${primaryEx.type === "MULTI" ? "PROYEK" : primaryEx.type}`}
                                </span>
                              </Link>
                            )}

                            <Link
                              href={`/learn/${course.slug}/${lesson.slug}`}
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.72rem",
                                color: isDone ? "var(--color-jade)" : "var(--color-accent)",
                                textDecoration: "none",
                              }}
                            >
                              {isDone ? "SELESAI →" : "BUKA MATERI →"}
                            </Link>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
