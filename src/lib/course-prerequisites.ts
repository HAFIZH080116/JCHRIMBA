import { db } from "@/lib/db";

/**
 * Mapping of course slug to required prerequisite course slugs that MUST be completed
 * before the target course can be unlocked.
 *
 * Current Rule:
 * - Proyek Akhir (`proyek-akhir-web`) requires:
 *   1. `html-dasar` (HTML Dasar)
 *   2. `css-dasar` (CSS Dasar)
 *   3. `javascript-dasar` (JavaScript Dasar)
 */
export const COURSE_PREREQUISITES: Record<string, string[]> = {
  "proyek-akhir-web": ["html-dasar", "css-dasar", "javascript-dasar"],
};

export const PREREQUISITE_TITLES: Record<string, string> = {
  "html-dasar": "HTML Dasar",
  "css-dasar": "CSS Dasar",
  "javascript-dasar": "JavaScript Dasar",
  "proyek-akhir-web": "Proyek Akhir: Aplikasi Web Interaktif",
};

export interface PrerequisiteStatus {
  slug: string;
  title: string;
  completed: boolean;
  totalLessons?: number;
  completedLessons?: number;
}

export interface CourseLockStatus {
  courseSlug: string;
  isLocked: boolean;
  hasPrerequisites: boolean;
  allCompleted: boolean;
  prerequisites: PrerequisiteStatus[];
  totalPrerequisites: number;
  completedCount: number;
}

/**
 * Returns list of prerequisite course slugs for a given course.
 */
export function getCoursePrerequisites(courseSlug: string): string[] {
  return COURSE_PREREQUISITES[courseSlug] ?? [];
}

/**
 * Pure helper function to compute lock status from a set or list of completed course slugs.
 */
export function computeCourseLockStatus(
  courseSlug: string,
  completedCourseSlugs: Set<string> | string[]
): {
  isLocked: boolean;
  hasPrerequisites: boolean;
  prerequisites: PrerequisiteStatus[];
} {
  const reqs = getCoursePrerequisites(courseSlug);
  if (reqs.length === 0) {
    return {
      isLocked: false,
      hasPrerequisites: false,
      prerequisites: [],
    };
  }

  const completedSet =
    completedCourseSlugs instanceof Set
      ? completedCourseSlugs
      : new Set(completedCourseSlugs);

  const prerequisites: PrerequisiteStatus[] = reqs.map((slug) => ({
    slug,
    title: PREREQUISITE_TITLES[slug] ?? slug,
    completed: completedSet.has(slug),
  }));

  const allDone = prerequisites.every((p) => p.completed);

  return {
    isLocked: !allDone,
    hasPrerequisites: true,
    prerequisites,
  };
}

/**
 * Asynchronously checks database lesson completions for all prerequisites of a course.
 *
 * If `userId` is null (visitor/unauthenticated), any course with prerequisites is locked by default.
 */
export async function checkCoursePrerequisites(
  userId: string | null,
  courseSlug: string
): Promise<CourseLockStatus> {
  const reqSlugs = getCoursePrerequisites(courseSlug);

  if (reqSlugs.length === 0) {
    return {
      courseSlug,
      isLocked: false,
      hasPrerequisites: false,
      allCompleted: true,
      prerequisites: [],
      totalPrerequisites: 0,
      completedCount: 0,
    };
  }

  // If user is not logged in, course is locked by default with all prerequisites unfulfilled
  if (!userId) {
    const unauthPrereqs: PrerequisiteStatus[] = reqSlugs.map((slug) => ({
      slug,
      title: PREREQUISITE_TITLES[slug] ?? slug,
      completed: false,
      totalLessons: 0,
      completedLessons: 0,
    }));

    return {
      courseSlug,
      isLocked: true,
      hasPrerequisites: true,
      allCompleted: false,
      prerequisites: unauthPrereqs,
      totalPrerequisites: reqSlugs.length,
      completedCount: 0,
    };
  }

  try {
    // Fetch all prerequisite courses with their published lesson counts
    const courses = await db.course.findMany({
      where: { slug: { in: reqSlugs }, published: true },
      select: {
        id: true,
        slug: true,
        title: true,
        modules: {
          select: {
            lessons: {
              where: { published: true },
              select: { id: true },
            },
          },
        },
      },
    });

    // Fetch user lesson progress for all prerequisite courses
    const allLessonIds = courses.flatMap((c) =>
      c.modules.flatMap((m) => m.lessons.map((l) => l.id))
    );

    const progressRows =
      allLessonIds.length > 0
        ? await db.lessonProgress.findMany({
            where: {
              userId,
              completed: true,
              lessonId: { in: allLessonIds },
            },
            select: { lessonId: true },
          })
        : [];

    const completedLessonIdSet = new Set(progressRows.map((r) => r.lessonId));

    const courseBySlug = new Map(courses.map((c) => [c.slug, c]));

    const prerequisites: PrerequisiteStatus[] = reqSlugs.map((slug) => {
      const c = courseBySlug.get(slug);
      const title = c?.title ?? PREREQUISITE_TITLES[slug] ?? slug;
      const lessonIds = c ? c.modules.flatMap((m) => m.lessons.map((l) => l.id)) : [];
      const totalLessons = lessonIds.length;
      const completedLessons = lessonIds.filter((id) => completedLessonIdSet.has(id)).length;
      const completed = totalLessons > 0 && completedLessons >= totalLessons;

      return {
        slug,
        title,
        completed,
        totalLessons,
        completedLessons,
      };
    });

    const completedCount = prerequisites.filter((p) => p.completed).length;
    const allCompleted = completedCount === reqSlugs.length;

    return {
      courseSlug,
      isLocked: !allCompleted,
      hasPrerequisites: true,
      allCompleted,
      prerequisites,
      totalPrerequisites: reqSlugs.length,
      completedCount,
    };
  } catch (error) {
    console.error("[checkCoursePrerequisites] Database error:", error);
    // On DB error, fail-safe lock for safety
    return {
      courseSlug,
      isLocked: true,
      hasPrerequisites: true,
      allCompleted: false,
      prerequisites: reqSlugs.map((slug) => ({
        slug,
        title: PREREQUISITE_TITLES[slug] ?? slug,
        completed: false,
      })),
      totalPrerequisites: reqSlugs.length,
      completedCount: 0,
    };
  }
}
