import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";
import { checkCoursePrerequisites, getCoursePrerequisites } from "@/lib/course-prerequisites";

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9-]+$/, "Slug pelajaran tidak valid.");

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const ip = getClientIp(req);
  const rl = searchLimiter.check(`lesson-detail:${ip}`);
  if (!rl.success) {
    return NextResponse.json(
      { message: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  const { slug } = await params;
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return NextResponse.json(
      { message: "Format slug pelajaran tidak valid." },
      { status: 400 }
    );
  }

  try {
    // SEC-08: Never include ExerciseTest (checkConfig) in public lesson responses
    const lesson = await db.lesson.findFirst({
      where: {
        slug: parsedSlug.data,
        published: true,
        module: {
          course: {
            published: true,
          },
        },
      },
      select: {
        id: true,
        slug: true,
        title: true,
        objective: true,
        content: true,
        codeExample: true,
        starterCode: true,
        youtubeId: true,
        version: true,
        order: true,
        module: {
          select: {
            id: true,
            slug: true,
            title: true,
            order: true,
            course: {
              select: {
                id: true,
                slug: true,
                title: true,
                level: true,
              },
            },
          },
        },
        exercises: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            slug: true,
            title: true,
            type: true,
            order: true,
          },
        },
      },
    });

    if (!lesson) {
      return NextResponse.json(
        { message: "Pelajaran tidak ditemukan." },
        { status: 404 }
      );
    }

    // Enforce server-side prerequisite lock on advanced tracks (e.g. proyek-akhir-web)
    const courseSlug = lesson.module.course.slug;
    if (getCoursePrerequisites(courseSlug).length > 0) {
      const session = await auth().catch(() => null);
      const lockStatus = await checkCoursePrerequisites(session?.user?.id ?? null, courseSlug);
      if (lockStatus.isLocked) {
        return NextResponse.json(
          { message: "Materi ini terkunci. Selesaikan kursus prasyarat terlebih dahulu." },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ lesson });
  } catch (err) {
    console.error("[lessons:slug:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal memuat detail pelajaran." },
      { status: 500 }
    );
  }
}
