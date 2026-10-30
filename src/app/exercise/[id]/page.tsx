import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ExercisePlayer } from "@/components/exercise/ExercisePlayer";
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
          slug: true,
          title: true,
          module: { select: { course: { select: { slug: true, title: true } } } },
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
