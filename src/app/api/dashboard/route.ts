import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildCertificateCode } from "@/lib/course-completion";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Harus login dulu." },
      { status: 401 }
    );
  }

  const userId = session.user.id;

  try {
    const [enrollments, completedProgressRows, passedExerciseRows, recentSubmissions] =
      await Promise.all([
        db.enrollment.findMany({
          where: { userId },
          orderBy: { enrolledAt: "desc" },
          include: {
            course: {
              select: {
                id: true,
                slug: true,
                title: true,
                level: true,
                modules: {
                  orderBy: { order: "asc" },
                  select: {
                    lessons: {
                      where: { published: true },
                      orderBy: { order: "asc" },
                      select: { id: true, slug: true, title: true },
                    },
                  },
                },
              },
            },
          },
        }),
        db.lessonProgress.findMany({
          where: { userId, completed: true },
          select: { lessonId: true },
        }),
        db.exerciseSubmission.findMany({
          where: { userId, passed: true },
          distinct: ["exerciseId"],
          select: { exerciseId: true },
        }),
        db.exerciseSubmission.findMany({
          where: { userId },
          orderBy: { submittedAt: "desc" },
          take: 10,
          select: {
            id: true,
            exerciseId: true,
            score: true,
            passed: true,
            testsTotal: true,
            testsPassed: true,
            hintsUsed: true,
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
        }),
      ]);

    const completedSet = new Set(completedProgressRows.map((r) => r.lessonId));

    const enrichedEnrollments = enrollments.map((enr) => {
      const lessons = enr.course.modules.flatMap((m) => m.lessons);
      const totalLessons = lessons.length;
      const completedLessons = lessons.filter((l) => completedSet.has(l.id)).length;
      const progressPercent =
        totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      const isComplete = totalLessons > 0 && completedLessons >= totalLessons;

      return {
        id: enr.id,
        courseId: enr.courseId,
        courseSlug: enr.course.slug,
        courseTitle: enr.course.title,
        level: enr.course.level,
        enrolledAt: enr.enrolledAt,
        completedAt: enr.completedAt,
        totalLessons,
        completedLessons,
        progressPercent,
        isComplete,
        certificateCode: isComplete
          ? buildCertificateCode(enr.id, enr.course.slug)
          : null,
      };
    });

    const earnedCertificates = enrichedEnrollments.filter((e) => e.isComplete).length;

    return NextResponse.json({
      stats: {
        enrolledCourses: enrichedEnrollments.length,
        completedLessons: completedSet.size,
        passedExercises: passedExerciseRows.length,
        earnedCertificates,
      },
      enrollments: enrichedEnrollments,
      recentSubmissions,
    });
  } catch (err) {
    console.error("[dashboard:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal memuat data dashboard." },
      { status: 500 }
    );
  }
}

