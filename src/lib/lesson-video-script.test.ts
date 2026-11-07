import { describe, it, expect } from "vitest";
import {
  buildLessonVideoStoryboard,
  findSceneAtTime,
  formatVideoTimecode,
  getCinemaPalette,
} from "./lesson-video-script";
import { loadContentFromFs } from "./content-loader";

describe("lesson-video-script (Interactive Cinema 6-Act Storyboard, 23 Topic Examples & Palettes)", () => {
  it("menyusun 6 babak sinematik dengan Hook spesifik topik, Analogi Dunia Nyata, X-Ray, dan Kuis Kilat", () => {
    const board = buildLessonVideoStoryboard({
      lessonSlug: "heading-html",
      lessonTitle: "Mengenal Elemen Heading HTML",
      objective: "Memahami hierarki `<h1>` hingga `<h6>` untuk struktur dokumen.",
      markdownContent:
        "## Mengapa Heading Penting?\n- `<h1>`: judul utama halaman.\n- `<h2>`: subjudul bagian utama.\n\n```html\n<h1>Judul Utama</h1>\n```",
      codeExample: "<h1>Judul Utama</h1>\n<p>Paragraf pembuka halaman.</p>",
      courseSlug: "html-dasar",
      courseTitle: "HTML Dasar",
      moduleTitle: "Pengenalan HTML",
      lessonIndex: 0,
    });

    expect(board.scenes).toHaveLength(6);
    expect(board.scenes.map((s) => s.kind)).toEqual([
      "INTRO",
      "ANALOGY",
      "CONCEPTS",
      "ANATOMY",
      "CODE_WALKTHROUGH",
      "CHALLENGE",
    ]);
    expect(board.palette.themeBadge).toBe("ARSITEKTUR HTML5 SEMANTIK");
    expect(board.hookComparison.hookBadge).toBe("HIERARKI VISUAL & SEO");
    expect(board.analogy.steps).toHaveLength(3);
    expect(board.scenes[2]?.conceptCards.length).toBeGreaterThanOrEqual(2);
    expect(board.scenes[3]?.anatomyCallouts).toHaveLength(3);
    expect(board.previewMockup.mode).toBe("BROWSER");
    expect(board.previewMockup.headingText).toBe("Judul Utama");
    expect(board.inVideoQuiz.options.length).toBeGreaterThanOrEqual(3);
  });

  it("memberikan palet sinema yang berbeda untuk HTML, CSS, JavaScript, dan Proyek Integrasi", () => {
    const htmlPal = getCinemaPalette("html-dasar");
    const cssPal = getCinemaPalette("css-dasar");
    const jsPal = getCinemaPalette("javascript-dasar");
    const projPal = getCinemaPalette("proyek-akhir-web");

    const badges = new Set([
      htmlPal.themeBadge,
      cssPal.themeBadge,
      jsPal.themeBadge,
      projPal.themeBadge,
    ]);
    expect(badges.size).toBe(4);
    expect(cssPal.primary).not.toBe(htmlPal.primary);
    expect(jsPal.primary).not.toBe(cssPal.primary);
    expect(projPal.primary).not.toBe(jsPal.primary);
  });

  it("mengevaluasi output console.log JavaScript termasuk komentar hasil fungsi dan filter array", () => {
    const fnBoard = buildLessonVideoStoryboard({
      lessonSlug: "js-fungsi",
      lessonTitle: "Fungsi (Function)",
      objective: "Membuat fungsi dengan parameter dan return.",
      markdownContent: "## Fungsi\nGunakan kata kunci function atau arrow function.",
      codeExample:
        "function hitungLuas(p, l) {\n  return p * l;\n}\nconst kuadrat = (s) => s * s;\nconsole.log(`Luas: ${hitungLuas(5, 3)} cm²`); // Luas: 15 cm²\nconsole.log(kuadrat(7)); // 49",
      courseSlug: "javascript-dasar",
      courseTitle: "JavaScript Dasar",
      moduleTitle: "Fungsi",
      lessonIndex: 1,
    });

    expect(fnBoard.previewMockup.mode).toBe("CONSOLE");
    expect(fnBoard.previewMockup.consoleOutputs).toContain("Luas: 15 cm²");
    expect(fnBoard.previewMockup.consoleOutputs).toContain("49");

    const codeScene = fnBoard.scenes[4]!;
    const midCode = findSceneAtTime(fnBoard, codeScene.startSec + 4);
    expect(midCode.scene.kind).toBe("CODE_WALKTHROUGH");
    expect(midCode.sceneProgress).toBeGreaterThan(0);

    expect(formatVideoTimecode(0)).toBe("00:00");
    expect(formatVideoTimecode(125)).toBe("02:05");
  });

  it("menghasilkan storyboard 6 babak dan sorotan kode fokus yang valid untuk seluruh 23 materi kurikulum", () => {
    const courses = loadContentFromFs();
    let checkedLessons = 0;

    for (const course of courses) {
      for (const mod of course.modules) {
        mod.lessons.forEach((lesson, idx) => {
          checkedLessons++;
          const board = buildLessonVideoStoryboard({
            lessonSlug: lesson.slug,
            lessonTitle: lesson.title,
            objective: lesson.objective,
            markdownContent: lesson.content,
            codeExample: lesson.codeExample,
            courseSlug: course.slug,
            courseTitle: course.title,
            moduleTitle: mod.title,
            lessonIndex: idx,
            quizQuestion: lesson.quiz?.[0] ?? null,
          });

          expect(board.scenes).toHaveLength(6);
          expect(board.hookComparison.hookQuestion.length).toBeGreaterThan(15);
          expect(board.analogy.metaphorTitle.length).toBeGreaterThan(5);
          expect(board.scenes[4]!.codeLines.length).toBeGreaterThanOrEqual(2);
          expect(board.scenes[4]!.codeLines.length).toBeLessThanOrEqual(22);

          // Pastikan materi proyek 139 baris menyorot bagian <script> logika interaktif, bukan terpotong di <head>
          if (lesson.slug === "proyek-logika-interaksi-tugas") {
            const joinedSpotlight = board.scenes[4]!.codeLines.join("\n");
            expect(joinedSpotlight).toMatch(/addEventListener|tasks|render/i);
          }
        });
      }
    }

    expect(checkedLessons).toBeGreaterThanOrEqual(23);
  });
});
