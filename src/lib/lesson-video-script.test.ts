import { describe, it, expect } from "vitest";
import {
  buildLessonVideoStoryboard,
  findSceneAtTime,
  formatVideoTimecode,
} from "./lesson-video-script";

describe("lesson-video-script (Motion Studio 5-Chapter Storyboard & Preview Parser)", () => {
  it("menyusun 5 babak video terstruktur lengkap dengan kartu konsep, anatomi tag, dan mockup pratinjau browser", () => {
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

    expect(board.scenes).toHaveLength(5);
    expect(board.scenes.map((s) => s.kind)).toEqual([
      "INTRO",
      "CONCEPTS",
      "ANATOMY",
      "CODE_WALKTHROUGH",
      "CHALLENGE",
    ]);
    expect(board.disciplineTag).toBe("HTML5 SEMANTIK");
    expect(board.scenes[0]?.narration).not.toContain("`");
    expect(board.scenes[1]?.conceptCards.length).toBeGreaterThanOrEqual(2);
    expect(board.scenes[2]?.anatomyCallouts).toHaveLength(3);
    expect(board.scenes[3]?.annotatedLines[0]?.explanation).toMatch(/heading|judul/i);
    expect(board.previewMockup.mode).toBe("BROWSER");
    expect(board.previewMockup.headingText).toBe("Judul Utama");
  });

  it("mengevaluasi output console.log untuk kursus JavaScript dan memetakan detik ke babak yang tepat", () => {
    const board = buildLessonVideoStoryboard({
      lessonTitle: "Variabel dan Tipe Data",
      objective: "Mendeklarasikan variabel const dan let.",
      markdownContent: "## const vs let\n```javascript\nconst nama = \"Budi\";\n```",
      codeExample: 'const nama = "JCHRIMBA";\nconsole.log(`Platform: ${nama}`);',
      courseSlug: "javascript-dasar",
      courseTitle: "JavaScript Dasar",
      moduleTitle: "Dasar JS",
      lessonIndex: 0,
    });

    expect(board.previewMockup.mode).toBe("CONSOLE");
    expect(board.previewMockup.consoleOutputs[0]).toBe("Platform: JCHRIMBA");
    expect(board.scenes[2]?.anatomyCallouts[0]?.token).toBe("const");

    const atStart = findSceneAtTime(board, 0);
    expect(atStart.scene.kind).toBe("INTRO");
    expect(atStart.sceneProgress).toBe(0);

    const codeScene = board.scenes[3]!;
    const midCode = findSceneAtTime(board, codeScene.startSec + 4);
    expect(midCode.scene.kind).toBe("CODE_WALKTHROUGH");
    expect(midCode.sceneProgress).toBeGreaterThan(0);

    expect(formatVideoTimecode(0)).toBe("00:00");
    expect(formatVideoTimecode(125)).toBe("02:05");
  });
});
