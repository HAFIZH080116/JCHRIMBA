import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/, "Slug kursus tidak valid.");

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const ip = getClientIp(req);
  const rl = searchLimiter.check(`course-detail:${ip}`);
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
      { message: "Format slug kursus tidak valid." },
      { status: 400 }
    );
  }

  try {
    // SEC-08: Never include ExerciseTest (checkConfig) in public curriculum responses
    const course = await db.course.findFirst({
      where: { slug: parsedSlug.data, published: true },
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
            },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { message: "Kursus tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ course });
  } catch (err) {
    console.error("[courses:slug:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal memuat detail kursus." },
      { status: 500 }
    );
  }
}
