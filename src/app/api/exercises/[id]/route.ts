import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";
import { checkCoursePrerequisites, getCoursePrerequisites } from "@/lib/course-prerequisites";

const idSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "ID latihan tidak valid.");

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Harus login dulu." },
      { status: 401 }
    );
  }

  const ip = getClientIp(req);
  const rl = searchLimiter.check(`exercise-detail:${session.user.id}:${ip}`);
  if (!rl.success) {
    return NextResponse.json(
      { message: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  const { id } = await params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { message: "Format ID latihan tidak valid." },
      { status: 400 }
    );
  }

  try {
    // SEC-08: Only expose public test descriptions (id, slug, description, order) — never checkConfig
    const exercise = await db.exercise.findFirst({
      where: {
        id: parsedId.data,
        lesson: {
          published: true,
          module: {
            course: {
              published: true,
            },
          },
        },
      },
      select: {
        id: true,
        slug: true,
        title: true,
        instructions: true,
        starterCode: true,
        type: true,
        maxCodeBytes: true,
        order: true,
        lesson: {
          select: {
            id: true,
            slug: true,
            title: true,
            module: {
              select: {
                id: true,
                slug: true,
                title: true,
                course: {
                  select: {
                    id: true,
                    slug: true,
                    title: true,
                  },
                },
              },
            },
          },
        },
        tests: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            slug: true,
            description: true,
            order: true,
          },
        },
      },
    });

    if (!exercise) {
      return NextResponse.json(
        { message: "Latihan tidak ditemukan." },
        { status: 404 }
      );
    }

    const courseSlug = exercise.lesson.module.course.slug;
    if (getCoursePrerequisites(courseSlug).length > 0) {
      const lockStatus = await checkCoursePrerequisites(session.user.id, courseSlug);
      if (lockStatus.isLocked) {
        return NextResponse.json(
          { message: "Latihan ini terkunci. Selesaikan kursus prasyarat terlebih dahulu." },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ exercise });
  } catch (err) {
    console.error("[exercises:id:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal memuat detail latihan." },
      { status: 500 }
    );
  }
}
