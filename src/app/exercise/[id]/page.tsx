import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ExercisePlayer } from "@/components/exercise/ExercisePlayer";
import { Navbar } from "@/components/layout/Navbar";
import type { Metadata } from "next";
import type { CheckType } from "@/lib/exercise-runner";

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
    checkType: t.checkType as CheckType,
    checkConfig: t.checkConfig as Record<string, unknown>,
    order: t.order,
  }));

  return (
    <>
      <Navbar />
      <ExercisePlayer
        exerciseId={exercise.id}
        title={exercise.title}
        instructions={exercise.instructions}
        starterCode={exercise.starterCode ?? ""}
        tests={tests}
        multiFile={exercise.type === "MULTI"}
      />
    </>
  );
}
