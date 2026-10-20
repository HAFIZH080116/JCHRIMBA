import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const submitSchema = z.object({
  exerciseId: z.string().cuid(),
  passed: z.boolean(),
  score: z.number().int().min(0).max(100),
  testsTotal: z.number().int().min(0),
  testsPassed: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  // 1. Auth check
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Harus login dulu." }, { status: 401 });
  }
  const userId = session.user.id;

  // 2. Validate body
  const body = await req.json();
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Data tidak valid." }, { status: 400 });
  }

  const { exerciseId, passed, score, testsTotal, testsPassed } = parsed.data;

  // 3. Verify exercise exists and get lesson/course
  const exercise = await db.exercise.findUnique({
    where: { id: exerciseId },
    include: { lesson: { include: { module: { include: { course: true } } } } },
  });

  if (!exercise) {
    return NextResponse.json({ message: "Exercise tidak ditemukan." }, { status: 404 });
  }

  const courseId = exercise.lesson.module.courseId;
  const lessonId = exercise.lessonId;

  // 4. Upsert exercise submission (keep best score)
  const existing = await db.exerciseSubmission.findFirst({
    where: { userId, exerciseId },
    orderBy: { score: "desc" },
  });

  let submission;
  if (existing && existing.score >= score) {
    // Don't overwrite a better score
    submission = existing;
  } else {
    submission = await db.exerciseSubmission.create({
      data: {
        userId,
        exerciseId,
        passed,
        score,
        testsTotal,
        testsPassed,
        testResults: [],
      },
    });
  }

  // 5. Auto-enroll in course if not already enrolled
  await db.enrollment.upsert({
    where: { userId_courseId: { userId, courseId } },
    update: {},
    create: { userId, courseId },
  });

  // 6. If all exercises in the lesson are passed, mark lesson as complete
  const totalExercises = await db.exercise.count({ where: { lessonId } });
  const passedExercises = await db.exerciseSubmission.findMany({
    where: { userId, exercise: { lessonId }, passed: true },
    distinct: ["exerciseId"],
    select: { exerciseId: true },
  });

  const lessonCompleted = passedExercises.length >= totalExercises && totalExercises > 0;

  if (lessonCompleted) {
    await db.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: { completed: true, completedAt: new Date() },
      create: { userId, lessonId, completed: true, completedAt: new Date() },
    });
  }

  return NextResponse.json({
    message: passed ? "Selamat, semua test lulus! 🎉" : "Coba lagi, kamu bisa!",
    score,
    passed,
    lessonCompleted,
    submissionId: submission.id,
  });
}
