import { createHash } from "crypto";
import { db } from "@/lib/db";

export interface CourseCompletionStatus {
  courseCompleted: boolean;
  completedAt: Date | null;
  enrollmentId: string | null;
  completedLessons: number;
  totalLessons: number;
}

export interface VerifiedCertificateSummary {
  enrollmentId: string;
  certificateCode: string;
  recipientName: string;
  courseSlug: string;
  courseTitle: string;
  courseLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  completedAt: Date;
  completedLessons: number;
  totalLessons: number;
  passedExercisesCount: number;
}

export type ParsedCertificateLookup =
  | { kind: "serial"; value: string; trackTag: string }
  | { kind: "id"; value: string };

/**
 * Safely parses and normalizes a user-entered certificate serial code (`JCH-...`),
 * full certificate URL (`.../certificates/<id>`), or raw enrollment ID.
 * Rejects malformed or oversized inputs before hitting PostgreSQL.
 */
export function parseCertificateQueryInput(raw: string): ParsedCertificateLookup | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 200) return null;

  const urlMatch = trimmed.match(/\/certificates\/([a-zA-Z0-9_-]{6,40})(?:[/?#]|$)/);
  if (urlMatch?.[1]) {
    return { kind: "id", value: urlMatch[1] };
  }

  const upper = trimmed.toUpperCase();
  const serialMatch = upper.match(/^JCH-([A-Z0-9]{2,6})-([0-9A-F]{8})$/);
  if (serialMatch?.[1]) {
    return { kind: "serial", value: upper, trackTag: serialMatch[1] };
  }

  if (/^[a-zA-Z0-9_-]{8,40}$/.test(trimmed) && !upper.startsWith("JCH-")) {
    return { kind: "id", value: trimmed };
  }

  return null;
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
  const exerciseCountPromise =
    typeof db.exercise?.count === "function"
      ? db.exercise.count({
          where: { lesson: { published: true, module: { courseId } } },
        })
      : Promise.resolve(0);

  const [totalLessons, completedLessons, totalExercises, existingEnrollment] = await Promise.all([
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
    exerciseCountPromise,
    db.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { id: true, completedAt: true },
    }),
  ]);

  let allExercisesPassed = true;
  if (totalExercises > 0 && typeof db.exerciseSubmission?.findMany === "function") {
    const passedRows = await db.exerciseSubmission.findMany({
      where: {
        userId,
        passed: true,
        exercise: { lesson: { published: true, module: { courseId } } },
      },
      distinct: ["exerciseId"],
      select: { exerciseId: true },
    });
    allExercisesPassed = passedRows.length >= totalExercises;
  }

  const courseCompleted =
    totalLessons > 0 && completedLessons >= totalLessons && allExercisesPassed;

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
    const created =
      typeof db.enrollment.upsert === "function"
        ? await db.enrollment.upsert({
            where: { userId_courseId: { userId, courseId } },
            update: {},
            create: { userId, courseId, completedAt: now },
            select: { id: true, completedAt: true },
          })
        : await db.enrollment.create({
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

/**
 * Looks up and authoritatively verifies an official JCHRIMBA certificate
 * by serial number (`JCH-<TRACK>-<8HEX>`), certificate URL, or enrollment ID.
 * Never selects private fields (`email`, `passwordHash`).
 */
export async function verifyCertificateByCodeOrId(
  rawQuery: string
): Promise<VerifiedCertificateSummary | null> {
  const parsed = parseCertificateQueryInput(rawQuery);
  if (!parsed) return null;

  let matchedEnrollment: {
    id: string;
    userId: string;
    courseId: string;
    completedAt: Date | null;
    user: { name: string | null };
    course: {
      slug: string;
      title: string;
      level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    };
  } | null = null;

  if (parsed.kind === "id") {
    matchedEnrollment = await db.enrollment.findUnique({
      where: { id: parsed.value },
      select: {
        id: true,
        userId: true,
        courseId: true,
        completedAt: true,
        user: { select: { name: true } },
        course: { select: { slug: true, title: true, level: true } },
      },
    });
  } else {
    const slugPrefix =
      parsed.trackTag === "JS" ? "javascript" : parsed.trackTag.toLowerCase();

    const batchSize = 500;
    let cursorId: string | undefined;

    while (!matchedEnrollment) {
      const candidates = await db.enrollment.findMany({
        where: {
          completedAt: { not: null },
          course: { slug: { startsWith: slugPrefix } },
        },
        orderBy: { id: "asc" },
        take: batchSize,
        ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        select: {
          id: true,
          userId: true,
          courseId: true,
          completedAt: true,
          user: { select: { name: true } },
          course: { select: { slug: true, title: true, level: true } },
        },
      });

      if (candidates.length === 0) break;

      matchedEnrollment =
        candidates.find(
          (c) => buildCertificateCode(c.id, c.course.slug) === parsed.value
        ) ?? null;

      if (matchedEnrollment || candidates.length < batchSize) {
        break;
      }
      cursorId = candidates[candidates.length - 1]?.id;
    }
  }

  if (!matchedEnrollment) return null;

  const completion = await syncCourseCompletion(
    matchedEnrollment.userId,
    matchedEnrollment.courseId
  );
  if (!completion.courseCompleted) return null;

  const passedExercises = await db.exerciseSubmission.findMany({
    where: {
      userId: matchedEnrollment.userId,
      passed: true,
      exercise: {
        lesson: { module: { courseId: matchedEnrollment.courseId } },
      },
    },
    distinct: ["exerciseId"],
    select: { exerciseId: true },
  });

  return {
    enrollmentId: matchedEnrollment.id,
    certificateCode: buildCertificateCode(
      matchedEnrollment.id,
      matchedEnrollment.course.slug
    ),
    recipientName: matchedEnrollment.user.name?.trim() || "Pelajar JCHRIMBA",
    courseSlug: matchedEnrollment.course.slug,
    courseTitle: matchedEnrollment.course.title,
    courseLevel: matchedEnrollment.course.level,
    completedAt:
      completion.completedAt ?? matchedEnrollment.completedAt ?? new Date(),
    completedLessons: completion.completedLessons,
    totalLessons: completion.totalLessons,
    passedExercisesCount: passedExercises.length,
  };
}
