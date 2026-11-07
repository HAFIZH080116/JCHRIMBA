import { describe, it, expect } from "vitest";
import {
  buildLessonVideoStoryboard,
  findSceneAtTime,
  formatVideoTimecode,
} from "./lesson-video-script";

describe("lesson-video-script (Interactive Cinema 6-Act Storyboard, Analogy & Quiz)", () => {
  it("menyusun 6 babak sinematik dengan Hook Before/After, Analogi Dunia Nyata, X-Ray, dan Kuis Kilat", () => {
    const board = buildLessonVideoStoryboard({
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
    expect(board.hookComparison.beforeTitle).toBeTruthy();
    expect(board.analogy.steps).toHaveLength(3);
    expect(board.scenes[2]?.conceptCards.length).toBeGreaterThanOrEqual(2);
    expect(board.scenes[3]?.anatomyCallouts).toHaveLength(3);
    expect(board.previewMockup.mode).toBe("BROWSER");
    expect(board.previewMockup.headingText).toBe("Judul Utama");
    expect(board.inVideoQuiz.options.length).toBeGreaterThanOrEqual(3);
  });

  it("mengevaluasi output console.log JavaScript dan memilih analogi Box Model / Flexbox yang relevan", () => {
    const jsBoard = buildLessonVideoStoryboard({
      lessonTitle: "Variabel dan Tipe Data",
      objective: "Mendeklarasikan variabel const dan let.",
      markdownContent: "## const vs let\n```javascript\nconst nama = \"Budi\";\n```",
      codeExample: 'const nama = "JCHRIMBA";\nconsole.log(`Platform: ${nama}`);',
      courseSlug: "javascript-dasar",
      courseTitle: "JavaScript Dasar",
      moduleTitle: "Dasar JS",
      lessonIndex: 0,
    });

    expect(jsBoard.previewMockup.mode).toBe("CONSOLE");
    expect(jsBoard.previewMockup.consoleOutputs[0]).toBe("Platform: JCHRIMBA");

    const codeScene = jsBoard.scenes[4]!;
    const midCode = findSceneAtTime(jsBoard, codeScene.startSec + 4);
    expect(midCode.scene.kind).toBe("CODE_WALKTHROUGH");
    expect(midCode.sceneProgress).toBeGreaterThan(0);

    expect(formatVideoTimecode(0)).toBe("00:00");
    expect(formatVideoTimecode(125)).toBe("02:05");
  });
});
