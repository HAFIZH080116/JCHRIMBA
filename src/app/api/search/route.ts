import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";

export interface SearchCatalogItem {
  id: string;
  kind: "course" | "lesson" | "exercise";
  title: string;
  subtitle: string;
  href: string;
  badge: string;
}

const querySchema = z.object({
  q: z.string().trim().max(80).optional().default(""),
});

export async function GET(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateLimit = searchLimiter.check(clientIp);
  if (!rateLimit.success) {
    return NextResponse.json(
      { message: "Terlalu banyak permintaan pencarian. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const parsed = querySchema.safeParse({ q: searchParams.get("q") ?? "" });
  if (!parsed.success) {
    return NextResponse.json({ message: "Parameter pencarian tidak valid." }, { status: 400 });
  }

  const keyword = parsed.data.q.toLowerCase();

  try {
    const courses = await db.course.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        level: true,
        modules: {
          orderBy: { order: "asc" },
          select: {
            title: true,
            lessons: {
              where: { published: true },
              orderBy: { order: "asc" },
              select: {
                id: true,
                slug: true,
                title: true,
                exercises: {
                  orderBy: { order: "asc" },
                  // Never select ExerciseTest / checkConfig (SEC-08)
                  select: {
                    id: true,
                    title: true,
                    type: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const items: SearchCatalogItem[] = [];

    for (const course of courses) {
      items.push({
        id: `course:${course.id}`,
        kind: "course",
        title: course.title,
        subtitle: `Jalur Kurikulum · ${course.modules.length} Modul`,
        href: `/courses/${course.slug}`,
        badge: "KURSUS",
      });

      for (const mod of course.modules) {
        for (const lesson of mod.lessons) {
          items.push({
            id: `lesson:${lesson.id}`,
            kind: "lesson",
            title: lesson.title,
            subtitle: `${course.title} › ${mod.title}`,
            href: `/learn/${course.slug}/${lesson.slug}`,
            badge: "MATERI",
          });

          for (const ex of lesson.exercises) {
            items.push({
              id: `exercise:${ex.id}`,
              kind: "exercise",
              title: ex.title,
              subtitle: `Tantangan ${course.title} › ${lesson.title}`,
              href: `/exercise/${ex.id}`,
              badge: `LATIHAN ${ex.type}`,
            });
          }
        }
      }
    }

    const filtered = keyword
      ? items.filter(
          (item) =>
            item.title.toLowerCase().includes(keyword) ||
            item.subtitle.toLowerCase().includes(keyword) ||
            item.badge.toLowerCase().includes(keyword)
        )
      : items;

    return NextResponse.json(
      { items: filtered.slice(0, 40) },
      {
        headers: {
          "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("[search:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal memuat indeks pencarian." },
      { status: 500 }
    );
  }
}
