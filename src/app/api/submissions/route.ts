import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  // 1. Auth check
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Harus login dulu." }, { status: 401 });
  }
  const userId = session.user.id;

  // 2. Query parameters
  const { searchParams } = new URL(req.url);
  const exerciseId = searchParams.get("exerciseId") || undefined;
  const limitParam = searchParams.get("limit");

  let limit = 20;
  if (limitParam) {
    const parsedLimit = parseInt(limitParam, 10);
    if (!isNaN(parsedLimit)) {
      limit = Math.min(Math.max(parsedLimit, 1), 100);
    }
  }

  // 3. Fetch submissions strictly for current user
  try {
    const submissions = await db.exerciseSubmission.findMany({
      where: {
        userId,
        ...(exerciseId ? { exerciseId } : {}),
      },
      orderBy: { submittedAt: "desc" },
      take: limit,
      select: {
        id: true,
        exerciseId: true,
        score: true,
        passed: true,
        testsTotal: true,
        testsPassed: true,
        hintsUsed: true,
        codeHtml: true,
        codeCss: true,
        codeJs: true,
        testResults: true,
        submittedAt: true,
        exercise: {
          select: {
            id: true,
            slug: true,
            title: true,
            type: true,
            lesson: {
              select: {
                id: true,
                slug: true,
                title: true,
                module: {
                  select: {
                    id: true,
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
          },
        },
      },
    });

    return NextResponse.json({ submissions });
  } catch {
    return NextResponse.json(
      { message: "Terjadi kesalahan server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
