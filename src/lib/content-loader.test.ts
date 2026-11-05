import { describe, it, expect } from "vitest";
import {
  loadContentFromFs,
  getExerciseContentBySlug,
  getLessonContentBySlug,
} from "./content-loader";
import { gradeSubmission } from "./server-grader";

describe("loadContentFromFs", () => {
  it("loads courses from default content directory", () => {
    const courses = loadContentFromFs();

    expect(courses.length).toBeGreaterThanOrEqual(4);

    const slugs = courses.map((c) => c.slug);
    expect(slugs).toContain("html-dasar");
    expect(slugs).toContain("css-dasar");
    expect(slugs).toContain("javascript-dasar");
    expect(slugs).toContain("proyek-akhir-web");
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
    let totalQuizQuestions = 0;
    const quizIds = new Set<string>();

    for (const course of courses) {
      for (const mod of course.modules) {
        for (const lesson of mod.lessons) {
          totalLessons++;
          expect(lessonSlugs.has(lesson.slug)).toBe(false);
          lessonSlugs.add(lesson.slug);

          expect(lesson.exercises.length).toBeGreaterThanOrEqual(1);
          expect((lesson.references ?? []).length).toBeGreaterThanOrEqual(1);
          for (const ref of lesson.references ?? []) {
            expect(ref.url.startsWith("https://")).toBe(true);
            expect(ref.title.length).toBeGreaterThan(0);
          }

          expect((lesson.quiz ?? []).length).toBeGreaterThanOrEqual(2);
          for (const q of lesson.quiz ?? []) {
            totalQuizQuestions++;
            expect(quizIds.has(q.id)).toBe(false);
            quizIds.add(q.id);
            expect(q.question.length).toBeGreaterThan(10);
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(q.answerIndex).toBeGreaterThanOrEqual(0);
            expect(q.answerIndex).toBeLessThan(q.options.length);
            expect(q.explanation.length).toBeGreaterThan(10);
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

    expect(totalLessons).toBeGreaterThanOrEqual(23);
    expect(totalExercises).toBeGreaterThanOrEqual(23);
    expect(totalQuizQuestions).toBeGreaterThanOrEqual(46);

    const tabelLesson = getLessonContentBySlug("tabel-html-dasar");
    expect(tabelLesson?.title).toContain("Tabel");
    expect(getLessonContentBySlug("pelajaran-fiktif-404")).toBeNull();
  });

  it("verifies capstone multi-layer exercise passes server-authoritative grading 100%", () => {
    const capstoneEx = getExerciseContentBySlug("integrasi-logika-papan-tugas");
    expect(capstoneEx).not.toBeNull();

    const serverTests = (capstoneEx?.tests ?? []).map((t, idx) => ({
      id: `test-${idx}`,
      slug: t.slug,
      description: t.description,
      checkType: t.checkType,
      checkConfig: t.checkConfig,
      order: t.order,
    }));

    const result = gradeSubmission(
      serverTests,
      `<main class="app-shell"><form id="form-tugas" class="form-baris"><input id="input-tugas" type="text" /><button type="submit">Tambah</button></form><ul id="daftar-tugas"></ul></main>`,
      `.form-baris { display: flex; gap: 8px; }`,
      `const daftarTugas = []; function tambahTugas(judul) { daftarTugas.push(judul); }`
    );

    expect(result.passed).toBe(true);
    expect(result.score).toBe(100);
    expect(result.testsPassed).toBe(5);
  });
});
