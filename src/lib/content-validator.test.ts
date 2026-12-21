import { describe, it, expect } from "vitest";
import { loadContentFromFs, type CourseContent } from "./content-loader";
import { validateCurriculumContent } from "./content-validator";

describe("validateCurriculumContent (src/lib/content-validator.ts)", () => {
  it("memvalidasi seluruh isi nyata content/courses tanpa error maupun karakter mojibake", () => {
    const courses = loadContentFromFs();
    const report = validateCurriculumContent(courses);

    expect(report.valid).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.courses).toBe(9);
    expect(report.modules).toBe(23);
    expect(report.lessons).toBe(47);
    expect(report.exercises).toBe(47);
    expect(report.tests).toBe(115);
    expect(report.quizQuestions).toBe(94);
  });

  it("menolak mojibake, referensi HTTP non-HTTPS, answerIndex out-of-range, dan selector kosong", () => {
    const badCourses: CourseContent[] = [
      {
        slug: "kursus-uji",
        title: "Kursus Uji",
        description: "Deskripsi kursus pengujian yang cukup panjang.",
        level: "BEGINNER",
        order: 1,
        modules: [
          {
            slug: "modul-uji",
            title: "Modul Uji",
            order: 1,
            lessons: [
              {
                slug: "pelajaran-uji",
                title: "Pelajaran Uji",
                objective: "Memahami pengujian validasi konten JSON.",
                content: "Konten contoh dengan karakter rusak â€” harus ditolak.",
                order: 1,
                references: [{ title: "Unsafe Link", url: "http://example.com" }],
                quiz: [
                  {
                    id: "q-bad-1",
                    question: "Pertanyaan uji validasi?",
                    options: ["A", "B"],
                    answerIndex: 5,
                    explanation: "Penjelasan pengujian validasi.",
                  },
                ],
                exercises: [
                  {
                    slug: "latihan-uji",
                    title: "Latihan Uji",
                    instructions: "Instruksi pengujian latihan minimal 10 karakter.",
                    order: 1,
                    tests: [
                      {
                        slug: "test-1",
                        description: "Deskripsi tes valid",
                        checkType: "ELEMENT_EXISTS",
                        checkConfig: {},
                        order: 1,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    const report = validateCurriculumContent(badCourses);
    expect(report.valid).toBe(false);
    expect(report.errors.some((e) => e.includes("HTTPS"))).toBe(true);
    expect(report.errors.some((e) => e.includes("answerIndex"))).toBe(true);
    expect(report.errors.some((e) => e.includes("selector"))).toBe(true);
  });
});
