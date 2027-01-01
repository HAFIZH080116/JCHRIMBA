import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const QuizProgressSchema = z.object({
  lessonSlug: z.string().min(1).max(160),
  correctCount: z.number().int().min(0).max(50),
  totalQuestions: z.number().int().min(1).max(50),
});

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = QuizProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data kuis tidak valid", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { lessonSlug, correctCount, totalQuestions } = parsed.data;
    if (correctCount > totalQuestions) {
      return NextResponse.json(
        { error: "Jumlah jawaban benar melebihi total soal" },
        { status: 400 }
      );
    }

    const lesson = await db.lesson.findUnique({
      where: { slug: lessonSlug },
      select: { id: true },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Pelajaran tidak ditemukan" }, { status: 404 });
    }

    const existing = await db.lessonProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId: lesson.id,
        },
      },
      select: { quizMastered: true, quizScore: true },
    });

    const isMasteredNow = correctCount === totalQuestions;
    const bestScore =
      existing?.quizScore != null
        ? Math.max(existing.quizScore, correctCount)
        : correctCount;

    const progress = await db.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId: lesson.id,
        },
      },
      create: {
        userId: session.user.id,
        lessonId: lesson.id,
        quizScore: correctCount,
        quizTotal: totalQuestions,
        quizMastered: isMasteredNow,
        quizUpdatedAt: new Date(),
      },
      update: {
        quizScore: bestScore,
        quizTotal: totalQuestions,
        quizMastered: Boolean(existing?.quizMastered || isMasteredNow),
        quizUpdatedAt: new Date(),
      },
      select: {
        quizScore: true,
        quizTotal: true,
        quizMastered: true,
      },
    });

    return NextResponse.json({ ok: true, progress });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan progres kuis" },
      { status: 500 }
    );
  }
}
