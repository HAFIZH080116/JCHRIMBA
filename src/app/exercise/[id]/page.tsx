import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { ExercisePlayer, type PreviousAttemptSummary } from "@/components/exercise/ExercisePlayer";
import { Navbar } from "@/components/layout/Navbar";
import { getExerciseContentBySlug } from "@/lib/content-loader";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const exercise = await db.exercise.findUnique({
    where: { id },
    select: { title: true },
  });
  if (!exercise) return { title: "Latihan Tidak Ditemukan" };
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
          module: {
            select: {
              courseId: true,
              course: { select: { slug: true, title: true } },
            },
          },
        },
      },
    },
  });

  if (!exercise) notFound();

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

  // Fetch current user's recent 5 attempts strictly scoped to session.user.id (OWASP A01)
  const session = await auth();
  let previousAttempts: PreviousAttemptSummary[] = [];
  if (session?.user?.id) {
    const subs = await db.exerciseSubmission.findMany({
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
    });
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
        solution={content?.solution ?? null}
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
