import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import {
  CoursesCatalogExplorer,
  type CatalogCourseItem,
} from "@/components/courses/CoursesCatalogExplorer";
import { computeCourseLockStatus } from "@/lib/course-prerequisites";
import { buildCanonicalUrl } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kurikulum & Katalog Kursus",
  description:
    "Jelajahi kurikulum HTML, CSS, JavaScript, dan Proyek Akhir Web terstruktur di Studio JCHRIMBA.",
  alternates: { canonical: buildCanonicalUrl("/courses") },
  openGraph: {
    url: buildCanonicalUrl("/courses"),
    title: "Kurikulum & Katalog Kursus | JCHRIMBA",
    description:
      "Jelajahi kurikulum HTML, CSS, JavaScript, dan Proyek Akhir Web terstruktur di Studio JCHRIMBA.",
  },
};

export default async function CoursesPage() {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const [courses, completedProgressRows, userEnrollments] = await Promise.all([
    db.course.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: {
            lessons: {
              where: { published: true },
              orderBy: { order: "asc" },
              select: {
                id: true,
                slug: true,
                title: true,
                objective: true,
                order: true,
                _count: { select: { exercises: true } },
              },
            },
          },
        },
      },
    }),
    userId
      ? db.lessonProgress.findMany({
          where: { userId, completed: true },
          select: { lessonId: true },
        })
      : Promise.resolve([]),
    userId
      ? db.enrollment.findMany({
          where: { userId },
          select: { id: true, courseId: true, completedAt: true },
        })
      : Promise.resolve([]),
  ]);

  const completedLessonIds = new Set(completedProgressRows.map((r) => r.lessonId));
  const enrollmentByCourseId = new Map(
    userEnrollments.map((e) => [e.courseId, e])
  );

  // Determine which courses are 100% completed by user to compute prerequisite locks
  const completedCourseSlugs = new Set<string>();
  courses.forEach((c) => {
    const flatLessonIds = c.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const doneCount = flatLessonIds.filter((id) => completedLessonIds.has(id)).length;
    if (flatLessonIds.length > 0 && doneCount >= flatLessonIds.length) {
      completedCourseSlugs.add(c.slug);
    }
  });

  const catalogItems: CatalogCourseItem[] = courses.map((course) => {
    const modules = course.modules.map((mod) => ({
      id: mod.id,
      slug: mod.slug,
      title: mod.title,
      order: mod.order,
      lessons: mod.lessons.map((les) => ({
        id: les.id,
        slug: les.slug,
        title: les.title,
        objective: les.objective,
        order: les.order,
        exerciseCount: les._count.exercises,
        completed: completedLessonIds.has(les.id),
      })),
    }));

    const flatLessons = modules.flatMap((m) => m.lessons);
    const lessonCount = flatLessons.length;
    const exerciseCount = flatLessons.reduce((sum, l) => sum + l.exerciseCount, 0);
    const completedLessonCount = flatLessons.filter((l) => l.completed).length;
    const nextLesson = flatLessons.find((l) => !l.completed) ?? null;
    const enrollment = enrollmentByCourseId.get(course.id);
    const isCourseDone = lessonCount > 0 && completedLessonCount >= lessonCount;

    const lockStatus = computeCourseLockStatus(
      course.slug,
      userId ? completedCourseSlugs : []
    );

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description,
      level: course.level,
      order: course.order,
      moduleCount: modules.length,
      lessonCount,
      exerciseCount,
      completedLessonCount,
      certificateId: isCourseDone && enrollment ? enrollment.id : null,
      nextLessonSlug: nextLesson?.slug ?? null,
      nextLessonTitle: nextLesson?.title ?? null,
      isLocked: lockStatus.isLocked,
      prerequisites: lockStatus.prerequisites,
      modules,
    };
  });

  const totalLessonsAcrossCatalog = catalogItems.reduce((acc, c) => acc + c.lessonCount, 0);
  const totalExercisesAcrossCatalog = catalogItems.reduce((acc, c) => acc + c.exerciseCount, 0);

  return (
    <div className="catalog blueprint-surface">
      <div className="container">
        <div className="catalog-header">
          <span className="studio-eyebrow">DAFTAR MATERI BELAJAR</span>
          <h1>
            Katalog Materi <span className="editorial-serif">Pemrograman Web</span>
          </h1>
          <p>
            {catalogItems.length} jalur belajar aktif ({totalLessonsAcrossCatalog} pelajaran &amp;{" "}
            {totalExercisesAcrossCatalog} tantangan praktik) — dilengkapi pencarian topik, intip
            silabus, dan pemeriksaan jawaban otomatis.
          </p>
        </div>

        {catalogItems.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "4rem 2rem" }}>
            <p style={{ color: "var(--color-text-muted)" }}>
              Belum ada kursus yang dipublikasikan. Jalankan seed database terlebih dahulu.
            </p>
          </div>
        ) : (
          <CoursesCatalogExplorer
            courses={catalogItems}
            isAuthenticated={Boolean(userId)}
          />
        )}
      </div>
    </div>
  );
}
