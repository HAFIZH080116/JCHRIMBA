import { describe, it, expect } from "vitest";
import { loadContentFromFs } from "./content-loader";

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
});
