import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { gradeSubmission } from "@/lib/server-grader";
import { submissionLimiter, getClientIp } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/logger";
import { syncCourseCompletion } from "@/lib/course-completion";
import { checkCoursePrerequisites, getCoursePrerequisites } from "@/lib/course-prerequisites";
import { getExerciseContentBySlug } from "@/lib/content-loader";
import { isCrossSiteRequest } from "@/lib/csrf";

const submitSchema = z.object({
  exerciseId: z.string().optional(),
  codeHtml: z.string().max(51200, "Ukuran kode HTML melebihi batas 50KB").default(""),
  codeCss: z.string().max(51200, "Ukuran kode CSS melebihi batas 50KB").default(""),
  codeJs: z.string().max(51200, "Ukuran kode JS melebihi batas 50KB").default(""),
  hintsUsed: z.number().int().min(0).max(20).optional().default(0),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ message: "Permintaan lintas-asal ditolak." }, { status: 403 });
  }

  // 1. Auth check
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Harus login dulu." }, { status: 401 });
  }
  const userId = session.user.id;

  // 2. Enforce Rate Limiting (30 submissions / min) — SEC-03
  const clientIp = getClientIp(req);
  const rateLimit = submissionLimiter.check(`${userId}:${clientIp}`);
  if (!rateLimit.success) {
    logSecurityEvent("warn", "SUBMISSION_RATE_LIMIT", { userId, ip: clientIp });
    return NextResponse.json(
      { message: "Terlalu banyak permintaan evaluasi kode. Tunggu beberapa saat." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(rateLimit.reset - Math.ceil(Date.now() / 1000), 1)),
          "X-RateLimit-Limit": String(rateLimit.limit),
          "X-RateLimit-Remaining": String(rateLimit.remaining),
          "X-RateLimit-Reset": String(rateLimit.reset),
        },
      }
    );
  }

  // 3. Validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    const errorMsg = parsed.error.issues[0]?.message ?? "Data tidak valid.";
    return NextResponse.json({ message: errorMsg }, { status: 400 });
  }

  const { id } = await params;
  if (parsed.data.exerciseId && parsed.data.exerciseId !== id) {
    return NextResponse.json(
      { message: "ID latihan pada body tidak sesuai dengan rute." },
      { status: 400 }
    );
  }

  const { codeHtml, codeCss, codeJs, hintsUsed } = parsed.data;

  try {
    // 4. Fetch exercise with its tests from database
    const exercise = await db.exercise.findUnique({
      where: { id },
      include: {
        tests: { orderBy: { order: "asc" } },
        lesson: { include: { module: { include: { course: true } } } },
      },
    });

    if (
      !exercise ||
      exercise.lesson.published === false ||
      exercise.lesson.module.course?.published === false
    ) {
      return NextResponse.json({ message: "Exercise tidak ditemukan." }, { status: 404 });
    }

    const courseSlug = exercise.lesson.module.course?.slug ?? "";
    if (courseSlug && getCoursePrerequisites(courseSlug).length > 0) {
      const lockStatus = await checkCoursePrerequisites(userId, courseSlug);
      if (lockStatus.isLocked) {
        return NextResponse.json(
          { message: "Selesaikan kursus prasyarat terlebih dahulu sebelum mengirim latihan ini." },
          { status: 403 }
        );
      }
    }

    // 5. Verify code payload size against exercise limits
    const totalBytes =
      Buffer.byteLength(codeHtml, "utf8") +
      Buffer.byteLength(codeCss, "utf8") +
      Buffer.byteLength(codeJs, "utf8");

    if (totalBytes > exercise.maxCodeBytes) {
      return NextResponse.json(
        { message: `Ukuran kode melebihi batas maksimum (${exercise.maxCodeBytes} bytes).` },
        { status: 413 }
      );
    }

    // 6. Run Server-Authoritative Tier-1 Grader
    const grading = gradeSubmission(exercise.tests, codeHtml, codeCss, codeJs);
    const { passed, score, testsTotal, testsPassed, results } = grading;

    const courseId = exercise.lesson.module.courseId;
    const lessonId = exercise.lessonId;

    // 7. Record exercise submission (including hintsUsed telemetry)
    const submission = await db.exerciseSubmission.create({
      data: {
        userId,
        exerciseId: exercise.id,
        codeHtml,
        codeCss,
        codeJs,
        score,
        passed,
        testsTotal,
        testsPassed,
        hintsUsed,
        testResults: JSON.parse(JSON.stringify(results)),
      },
    });

    // 8. Auto-enroll in course if not already enrolled
    await db.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: {},
      create: { userId, courseId },
    });

    // 9. If all exercises in the lesson are passed, mark lesson completed
    const totalExercises = await db.exercise.count({ where: { lessonId } });
    const passedExercises = await db.exerciseSubmission.findMany({
      where: { userId, exercise: { lessonId }, passed: true },
      distinct: ["exerciseId"],
      select: { exerciseId: true },
    });

    const lessonCompleted = passedExercises.length >= totalExercises && totalExercises > 0;

    let courseCompleted = false;
    let certificateId: string | null = null;

    if (lessonCompleted) {
      const existingProgress =
        typeof db.lessonProgress.findUnique === "function"
          ? await db.lessonProgress.findUnique({
              where: { userId_lessonId: { userId, lessonId } },
              select: { completedAt: true },
            })
          : null;
      const stampedAt = existingProgress?.completedAt ?? new Date();

      await db.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        update: { completed: true, completedAt: stampedAt },
        create: { userId, lessonId, completed: true, completedAt: stampedAt },
      });

      const completion = await syncCourseCompletion(userId, courseId);
      courseCompleted = completion.courseCompleted;
      certificateId = completion.courseCompleted ? completion.enrollmentId : null;
    }

    const unlockedSolution =
      passed && "slug" in exercise && typeof exercise.slug === "string"
        ? (getExerciseContentBySlug(exercise.slug)?.solution ?? null)
        : null;

    return NextResponse.json({
      message: passed
        ? "Verifikasi server lulus 100%. Jawaban tersimpan."
        : "Sebagian kriteria belum terpenuhi. Tinjau pesan galat dan coba lagi.",
      score,
      passed,
      testsTotal,
      testsPassed,
      testResults: results,
      lessonCompleted,
      courseCompleted,
      certificateId,
      submissionId: submission.id,
      ...(passed ? { solution: unlockedSolution } : {}),
    });
  } catch (err) {
    console.error("[exercise:submit] Error:", err);
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat mengevaluasi jawaban." },
      { status: 500 }
    );
  }
}
