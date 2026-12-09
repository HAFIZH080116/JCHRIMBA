import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncCourseCompletion } from "@/lib/course-completion";
import { checkCoursePrerequisites, getCoursePrerequisites } from "@/lib/course-prerequisites";
import { progressLimiter, getClientIp } from "@/lib/rate-limit";
import { isCrossSiteRequest } from "@/lib/csrf";

const progressSchema = z.object({
  lessonId: z.cuid(),
  completed: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ message: "Permintaan lintas-asal ditolak." }, { status: 403 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Harus login dulu." }, { status: 401 });
  }
  const userId = session.user.id;

  const ip = getClientIp(req);
  const rl = progressLimiter.check(`progress:${userId}:${ip}`);
  if (!rl.success) {
    return NextResponse.json(
      { message: "Terlalu banyak pembaruan progres. Tunggu beberapa saat." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Data tidak valid." }, { status: 400 });
  }

  const { lessonId, completed } = parsed.data;

  try {
    // Verify lesson exists, is published, and get course info for auto-enrollment & prerequisite check
    const lesson = await db.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          select: {
            courseId: true,
            course: { select: { slug: true, published: true } },
          },
        },
      },
    });

    if (
      !lesson ||
      lesson.published === false ||
      lesson.module.course?.published === false
    ) {
      return NextResponse.json({ message: "Pelajaran tidak ditemukan." }, { status: 404 });
    }

    const courseSlug = lesson.module.course?.slug ?? "";
    if (courseSlug && getCoursePrerequisites(courseSlug).length > 0) {
      const lockStatus = await checkCoursePrerequisites(userId, courseSlug);
      if (lockStatus.isLocked) {
        return NextResponse.json(
          { message: "Selesaikan kursus prasyarat terlebih dahulu." },
          { status: 403 }
        );
      }
    }

    const courseId = lesson.module.courseId;

    // Auto-enroll in course
    await db.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: {},
      create: { userId, courseId },
    });

    const existingProgress =
      completed && typeof db.lessonProgress.findUnique === "function"
        ? await db.lessonProgress.findUnique({
            where: { userId_lessonId: { userId, lessonId } },
            select: { completedAt: true },
          })
        : null;
    const stampedCompletedAt = existingProgress?.completedAt ?? new Date();

    // Upsert lesson progress (always refresh lastViewedAt; preserve earliest completedAt once earned)
    const progress = await db.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: {
        lastViewedAt: new Date(),
        ...(completed ? { completed: true, completedAt: stampedCompletedAt } : {}),
      },
      create: {
        userId,
        lessonId,
        completed,
        completedAt: completed ? stampedCompletedAt : null,
      },
    });

    const completion = completed
      ? await syncCourseCompletion(userId, courseId)
      : null;

    return NextResponse.json({
      message: "Progres disimpan.",
      progress,
      courseCompleted: completion?.courseCompleted ?? false,
      certificateId: completion?.courseCompleted ? completion.enrollmentId : null,
    });
  } catch (err) {
    console.error("[progress:POST] Error:", err);
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat menyimpan progres." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Harus login dulu." }, { status: 401 });
  }
  const userId = session.user.id;

  const { searchParams } = new URL(req.url);
  const lessonId = searchParams.get("lessonId");
  const courseId = searchParams.get("courseId");

  if (lessonId) {
    const progress = await db.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
    });
    return NextResponse.json({ progress });
  }

  if (courseId) {
    const progress = await db.lessonProgress.findMany({
      where: {
        userId,
        lesson: { module: { courseId } },
      },
      select: { lessonId: true, completed: true, completedAt: true },
    });
    return NextResponse.json({ progress });
  }

  return NextResponse.json({ message: "Butuh lessonId atau courseId." }, { status: 400 });
}
