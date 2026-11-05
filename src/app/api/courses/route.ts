import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = searchLimiter.check(`courses:${ip}`);
  if (!rl.success) {
    return NextResponse.json(
      { message: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  try {
    const rawCourses = await db.course.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        level: true,
        order: true,
        modules: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            slug: true,
            title: true,
            order: true,
            lessons: {
              where: { published: true },
              orderBy: { order: "asc" },
              select: {
                id: true,
                slug: true,
                title: true,
                objective: true,
                order: true,
              },
            },
          },
        },
      },
    });

    const courses = rawCourses.map((course) => {
      const lessonCount = course.modules.reduce(
        (acc, mod) => acc + mod.lessons.length,
        0
      );
      return {
        ...course,
        moduleCount: course.modules.length,
        lessonCount,
      };
    });

    return NextResponse.json({ courses });
  } catch (err) {
    console.error("[courses:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal memuat daftar kursus." },
      { status: 500 }
    );
  }
}
