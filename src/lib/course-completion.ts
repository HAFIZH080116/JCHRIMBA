import { createHash } from "crypto";
import { db } from "@/lib/db";

export interface CourseCompletionStatus {
  courseCompleted: boolean;
  completedAt: Date | null;
  enrollmentId: string | null;
  completedLessons: number;
  totalLessons: number;
}

/**
 * Generates a deterministic, human-readable verification code for an official
 * JCHRIMBA course completion certificate without exposing private user data.
 */
export function buildCertificateCode(enrollmentId: string, courseSlug: string): string {
  const slugHead = (courseSlug.split("-")[0] ?? "WEB")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 6);
  const trackTag = slugHead === "JAVASC" ? "JS" : slugHead || "WEB";

  const digest = createHash("sha256")
    .update(`jchrimba:cert:v1:${enrollmentId}:${courseSlug}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();

  return `JCH-${trackTag}-${digest}`;
}

/**
 * Checks whether a user has completed 100% of published lessons in a course,
 * and if so, stamps `Enrollment.completedAt` idempotently (preserving any existing timestamp).
 */
export async function syncCourseCompletion(
  userId: string,
  courseId: string
): Promise<CourseCompletionStatus> {
  const [totalLessons, completedLessons, existingEnrollment] = await Promise.all([
    db.lesson.count({
      where: { published: true, module: { courseId } },
    }),
    db.lessonProgress.count({
      where: {
        userId,
        completed: true,
        lesson: { published: true, module: { courseId } },
      },
    }),
    db.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { id: true, completedAt: true },
    }),
  ]);

  const courseCompleted = totalLessons > 0 && completedLessons >= totalLessons;

  if (!existingEnrollment) {
    if (!courseCompleted) {
      return {
        courseCompleted: false,
        completedAt: null,
        enrollmentId: null,
        completedLessons,
        totalLessons,
      };
    }

    const now = new Date();
    const created = await db.enrollment.create({
      data: { userId, courseId, completedAt: now },
      select: { id: true, completedAt: true },
    });

    return {
      courseCompleted: true,
      completedAt: created.completedAt,
      enrollmentId: created.id,
      completedLessons,
      totalLessons,
    };
  }

  if (courseCompleted && !existingEnrollment.completedAt) {
    const now = new Date();
    const updated = await db.enrollment.update({
      where: { id: existingEnrollment.id },
      data: { completedAt: now },
      select: { id: true, completedAt: true },
    });

    return {
      courseCompleted: true,
      completedAt: updated.completedAt,
      enrollmentId: updated.id,
      completedLessons,
      totalLessons,
    };
  }

  return {
    courseCompleted,
    completedAt: courseCompleted ? existingEnrollment.completedAt : null,
    enrollmentId: existingEnrollment.id,
    completedLessons,
    totalLessons,
  };
}
