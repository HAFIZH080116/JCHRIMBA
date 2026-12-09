import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { accountLimiter, getClientIp } from "@/lib/rate-limit";
import { buildCertificateCode } from "@/lib/course-completion";
import { calculateGamificationSummary } from "@/lib/gamification";
import { logSecurityEvent } from "@/lib/logger";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Harus login dulu." },
      { status: 401 }
    );
  }

  const userId = session.user.id;
  const ip = getClientIp(req);
  const rl = accountLimiter.check(`account-export:${userId}:${ip}`);
  if (!rl.success) {
    logSecurityEvent("warn", "ACCOUNT_EXPORT_RATE_LIMIT", { userId, ip });
    return NextResponse.json(
      { message: "Terlalu banyak permintaan ekspor data. Silakan coba sebentar lagi." },
      { status: 429 }
    );
  }

  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    // OWASP A01 & A02: Explicitly select only safe user fields — never expose passwordHash
    const [user, enrollments, lessonProgress, submissions, feedbackReports] = await Promise.all([
      db.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      }),
      db.enrollment.findMany({
        where: { userId },
        orderBy: { enrolledAt: "desc" },
        select: {
          id: true,
          courseId: true,
          enrolledAt: true,
          completedAt: true,
          course: {
            select: {
              slug: true,
              title: true,
              level: true,
            },
          },
        },
      }),
      db.lessonProgress.findMany({
        where: { userId },
        orderBy: { lastViewedAt: "desc" },
        select: {
          lessonId: true,
          completed: true,
          completedAt: true,
          lastViewedAt: true,
          lesson: {
            select: {
              slug: true,
              title: true,
              module: {
                select: {
                  title: true,
                  course: { select: { slug: true, title: true } },
                },
              },
            },
          },
        },
      }),
      db.exerciseSubmission.findMany({
        where: { userId },
        orderBy: { submittedAt: "desc" },
        take: 500,
        select: {
          id: true,
          exerciseId: true,
          score: true,
          passed: true,
          testsPassed: true,
          testsTotal: true,
          hintsUsed: true,
          codeHtml: true,
          codeCss: true,
          codeJs: true,
          submittedAt: true,
          exercise: {
            select: {
              slug: true,
              title: true,
              type: true,
              lesson: {
                select: {
                  slug: true,
                  title: true,
                  module: {
                    select: {
                      course: { select: { slug: true, title: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      typeof db.feedbackReport?.findMany === "function"
        ? db.feedbackReport
            .findMany({
              where: { userId },
              orderBy: { createdAt: "desc" },
              select: {
                id: true,
                kritik: true,
                saran: true,
                laporanBug: true,
                status: true,
                createdAt: true,
              },
            })
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    if (!user) {
      return NextResponse.json(
        { message: "Akun tidak ditemukan." },
        { status: 404 }
      );
    }

    const completedLessonsCount = lessonProgress.filter((p) => p.completed).length;
    const distinctPassed = new Map<string, number>();
    for (const s of submissions) {
      if (s.passed) {
        const prev = distinctPassed.get(s.exerciseId);
        if (prev === undefined || s.hintsUsed < prev) {
          distinctPassed.set(s.exerciseId, s.hintsUsed);
        }
      }
    }
    const passedExercisesCount = distinctPassed.size;
    const zeroHintPassesCount = Array.from(distinctPassed.values()).filter(
      (hints) => hints === 0
    ).length;
    const earnedCertificates = enrollments
      .filter((e) => e.completedAt !== null)
      .map((e) => ({
        enrollmentId: e.id,
        courseSlug: e.course.slug,
        courseTitle: e.course.title,
        completedAt: e.completedAt,
        certificateCode: buildCertificateCode(e.id, e.course.slug),
      }));

    const activeDayKeys = new Set<string>();
    for (const p of lessonProgress) {
      if (p.completedAt && p.completedAt >= sevenDaysAgo) {
        activeDayKeys.add(p.completedAt.toISOString().slice(0, 10));
      }
    }
    for (const s of submissions) {
      if (s.submittedAt >= sevenDaysAgo) {
        activeDayKeys.add(s.submittedAt.toISOString().slice(0, 10));
      }
    }

    const gamification = calculateGamificationSummary({
      completedLessonsCount,
      passedExercisesCount,
      zeroHintPassesCount,
      earnedCertificatesCount: earnedCertificates.length,
      activeDaysInWeek: activeDayKeys.size,
    });

    logSecurityEvent("info", "ACCOUNT_DATA_EXPORTED", { userId });

    const payload = {
      exportedAt: new Date().toISOString(),
      platform: "JCHRIMBA Studio",
      account: user,
      gamification: {
        totalXp: gamification.totalXp,
        levelNumber: gamification.levelNumber,
        rankCode: gamification.rankCode,
        rankTitle: gamification.rankTitle,
        unlockedBadgesCount: gamification.unlockedBadgesCount,
        badges: gamification.badges,
      },
      certificates: earnedCertificates,
      enrollments,
      lessonProgress,
      submissions,
      feedbackReports,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="jchrimba-akun-data.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[account:export:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal mengekspor data akun." },
      { status: 500 }
    );
  }
}
