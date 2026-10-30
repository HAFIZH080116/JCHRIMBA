import { describe, it, expect } from "vitest";
import {
  loadContentFromFs,
  getExerciseContentBySlug,
  getLessonContentBySlug,
} from "./content-loader";

describe("loadContentFromFs", () => {
  it("loads courses from default content directory", () => {
    const courses = loadContentFromFs();

    expect(courses.length).toBeGreaterThanOrEqual(3);

    const slugs = courses.map((c) => c.slug);
    expect(slugs).toContain("html-dasar");
    expect(slugs).toContain("css-dasar");
    expect(slugs).toContain("javascript-dasar");
  });

  it("loads modules, lessons, and exercises with correct structure", () => {
    const courses = loadContentFromFs();
    const htmlCourse = courses.find((c) => c.slug === "html-dasar");

    expect(htmlCourse).toBeDefined();
    expect(htmlCourse?.modules.length).toBeGreaterThan(0);

    const firstModule = htmlCourse?.modules[0];
    expect(firstModule?.lessons.length).toBeGreaterThan(0);

    const firstLesson = firstModule?.lessons[0];
    expect(firstLesson?.slug).toBe("apa-itu-html");
    expect(firstLesson?.exercises.length).toBeGreaterThan(0);

    const firstExercise = firstLesson?.exercises[0];
    expect(firstExercise?.slug).toBe("buat-heading-pertama");
    expect(firstExercise?.tests.length).toBeGreaterThan(0);
  });

  it("returns empty array for non-existent directory", () => {
    const courses = loadContentFromFs("./non-existent-directory-xyz");
    expect(courses).toEqual([]);
  });

  it("finds exercise content by slug using getExerciseContentBySlug", () => {
    const ex = getExerciseContentBySlug("buat-heading-pertama");
    expect(ex).toBeDefined();
    expect(ex?.slug).toBe("buat-heading-pertama");
    expect(ex?.title).toBe("Buat Heading Pertama");
    expect(ex?.tests.length).toBeGreaterThan(0);

    const nonExistent = getExerciseContentBySlug("slug-yang-tidak-pernah-ada-999");
    expect(nonExistent).toBeNull();
  });

  it("ensures every lesson across all courses has valid references and at least one graded exercise", () => {
    const courses = loadContentFromFs();
    const lessonSlugs = new Set<string>();
    const exerciseSlugs = new Set<string>();
    let totalLessons = 0;
    let totalExercises = 0;

    for (const course of courses) {
      for (const mod of course.modules) {
        for (const lesson of mod.lessons) {
          totalLessons++;
          expect(lessonSlugs.has(lesson.slug)).toBe(false);
          lessonSlugs.add(lesson.slug);

          expect(lesson.exercises.length).toBeGreaterThanOrEqual(1);
          for (const ref of lesson.references ?? []) {
            expect(ref.url.startsWith("https://")).toBe(true);
            expect(ref.title.length).toBeGreaterThan(0);
          }

          for (const ex of lesson.exercises) {
            totalExercises++;
            expect(exerciseSlugs.has(ex.slug)).toBe(false);
            exerciseSlugs.add(ex.slug);
            expect(ex.tests.length).toBeGreaterThanOrEqual(1);
          }
        }
      }
    }

    expect(totalLessons).toBeGreaterThanOrEqual(20);
    expect(totalExercises).toBeGreaterThanOrEqual(20);

    const tabelLesson = getLessonContentBySlug("tabel-html-dasar");
    expect(tabelLesson?.title).toContain("Tabel");
    expect(getLessonContentBySlug("pelajaran-fiktif-404")).toBeNull();
  });
});
