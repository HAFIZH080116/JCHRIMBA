import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { ExercisePlayer, type PreviousAttemptSummary } from "@/components/exercise/ExercisePlayer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { getExerciseContentBySlug } from "@/lib/content-loader";
import { checkCoursePrerequisites } from "@/lib/course-prerequisites";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const exercise = await db.exercise.findUnique({
    where: { id },
    select: {
      title: true,
      lesson: {
        select: {
          published: true,
          module: { select: { course: { select: { published: true } } } },
        },
      },
    },
  });
  if (
    !exercise ||
    !exercise.lesson.published ||
    !exercise.lesson.module.course.published
  ) {
    return { title: "Latihan Tidak Ditemukan" };
  }
  return { title: `Latihan: ${exercise.title}` };
}

export default async function ExercisePage({ params }: Props) {
  const { id } = await params;

  const exercise = await db.exercise.findUnique({
    where: { id },
    include: {
      tests: { orderBy: { order: "asc" } },
      lesson: {
        select: {
          id: true,
          slug: true,
          title: true,
          published: true,
          module: {
            select: {
              courseId: true,
              course: { select: { slug: true, title: true, published: true } },
            },
          },
        },
      },
    },
  });

  if (
    !exercise ||
    !exercise.lesson.published ||
    !exercise.lesson.module.course.published
  ) {
    notFound();
  }

  const courseSlug = exercise.lesson.module.course.slug;
  const session = await auth();
  const lockStatus = await checkCoursePrerequisites(session?.user?.id ?? null, courseSlug);

  if (lockStatus.isLocked) {
    return (
      <>
        <Navbar />
        <div className="container" style={{ padding: "3rem 1.5rem", maxWidth: "800px", margin: "0 auto" }}>
          <div
            className="card"
            style={{
              padding: "2.5rem 2rem",
              border: "1px solid rgba(245, 158, 11, 0.4)",
              background:
                "linear-gradient(180deg, rgba(245, 158, 11, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%)",
              textAlign: "center",
            }}
          >
            <span className="studio-eyebrow" style={{ color: "#fbbf24" }}>
              AKSES LATIHAN TERKUNCI
            </span>
            <h1 style={{ fontSize: "1.55rem", marginTop: "0.4rem", marginBottom: "0.75rem" }}>
              Selesaikan Kursus Prasyarat Terlebih Dahulu
            </h1>
            <p
              style={{
                color: "var(--color-text-secondary)",
                maxWidth: "540px",
                margin: "0 auto 1.75rem",
                fontSize: "0.95rem",
                lineHeight: 1.6,
              }}
            >
              Latihan <strong>{exercise.title}</strong> membutuhkan penguasaan seluruh materi dan
              latihan pada kursus fondasi terlebih dahulu.
            </p>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem",
                maxWidth: "460px",
                margin: "0 auto 2rem",
                textAlign: "left",
              }}
            >
              {lockStatus.prerequisites.map((p) => (
                <div
                  key={p.slug}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.75rem 1rem",
                    borderRadius: "6px",
                    background: "var(--color-surface-950)",
                    border: `1px solid ${
                      p.completed ? "rgba(16, 185, 129, 0.4)" : "var(--color-surface-800)"
                    }`,
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>
                    {p.completed ? "✓ " : "○ "}
                    {p.title}
                  </span>
                  {p.completed ? (
                    <Badge variant="success">SELESAI</Badge>
                  ) : (
                    <Link href={`/courses/${p.slug}`} className="btn btn-secondary btn-sm">
                      Buka Kursus →
                    </Link>
                  )}
                </div>
              ))}
            </div>

            <Link href="/courses" className="btn btn-primary btn-md">
              ← Kembali ke Katalog Kursus
            </Link>
          </div>
        </div>
      </>
    );
  }

  const tests = exercise.tests.map((t) => ({
    id: t.id,
    slug: t.slug,
    description: t.description,
    order: t.order,
  }));

  const content = getExerciseContentBySlug(exercise.slug);

  // Determine the next lesson in the course so learners can continue seamlessly upon passing
  const courseModules = await db.module.findMany({
    where: { courseId: exercise.lesson.module.courseId },
    orderBy: { order: "asc" },
    select: {
      lessons: {
        where: { published: true },
        orderBy: { order: "asc" },
        select: { slug: true, title: true },
      },
    },
  });
  const flatLessons = courseModules.flatMap((m) => m.lessons);
  const currentLessonIdx = flatLessons.findIndex((l) => l.slug === exercise.lesson.slug);
  const nextLessonItem =
    currentLessonIdx >= 0 && currentLessonIdx < flatLessons.length - 1
      ? flatLessons[currentLessonIdx + 1]
      : null;

  // Fetch current user's recent 5 attempts + check whether exercise was ever passed before
  let previousAttempts: PreviousAttemptSummary[] = [];
  let hasPassedBefore = false;

  if (session?.user?.id) {
    const [subs, passedSub] = await Promise.all([
      db.exerciseSubmission.findMany({
        where: {
          userId: session.user.id,
          exerciseId: exercise.id,
        },
        orderBy: { submittedAt: "desc" },
        take: 5,
        select: {
          id: true,
          score: true,
          passed: true,
          submittedAt: true,
          codeHtml: true,
          codeCss: true,
          codeJs: true,
        },
      }),
      db.exerciseSubmission.findFirst({
        where: {
          userId: session.user.id,
          exerciseId: exercise.id,
          passed: true,
        },
        select: { id: true },
      }),
    ]);

    hasPassedBefore = Boolean(passedSub);
    previousAttempts = subs.map((s) => ({
      id: s.id,
      score: s.score,
      passed: s.passed,
      submittedAt: s.submittedAt.toISOString(),
      codeHtml: s.codeHtml ?? "",
      codeCss: s.codeCss ?? "",
      codeJs: s.codeJs ?? "",
    }));
  }

  return (
    <>
      <Navbar />
      <ExercisePlayer
        exerciseId={exercise.id}
        title={exercise.title}
        instructions={exercise.instructions}
        starterCode={exercise.starterCode ?? ""}
        tests={tests}
        hints={content?.hints ?? []}
        solution={hasPassedBefore ? (content?.solution ?? null) : null}
        multiFile={exercise.type === "MULTI"}
        exerciseType={exercise.type}
        maxCodeBytes={exercise.maxCodeBytes}
        previousAttempts={previousAttempts}
        nextLesson={
          nextLessonItem
            ? {
                courseSlug: exercise.lesson.module.course.slug,
                slug: nextLessonItem.slug,
                title: nextLessonItem.title,
              }
            : null
        }
        breadcrumb={{
          courseSlug: exercise.lesson.module.course.slug,
          courseTitle: exercise.lesson.module.course.title,
          lessonSlug: exercise.lesson.slug,
          lessonTitle: exercise.lesson.title,
        }}
      />
    </>
  );
}
