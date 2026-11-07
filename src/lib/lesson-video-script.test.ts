import { describe, it, expect } from "vitest";
import {
  buildLessonVideoStoryboard,
  findSceneAtTime,
  formatVideoTimecode,
} from "./lesson-video-script";

describe("lesson-video-script (AI Lesson Storyboard & Narration Synthesizer)", () => {
  it("menyusun 4 babak video terstruktur dengan narasi Bahasa Indonesia bersih dari Markdown", () => {
    const board = buildLessonVideoStoryboard({
      lessonTitle: "Mengenal Elemen Heading HTML",
      objective: "Memahami hierarki `<h1>` hingga `<h6>` untuk struktur dokumen.",
      markdownContent:
        "## Mengapa Heading Penting?\n- Membantu pembaca memindai halaman.\n- Meningkatkan aksesibilitas pembaca layar.\n\n```html\n<h1>Judul</h1>\n```",
      codeExample: "<h1>Judul Utama</h1>\n<h2>Subjudul Bagian</h2>",
      courseSlug: "html-dasar",
      courseTitle: "HTML Dasar",
      moduleTitle: "Pengenalan HTML",
      lessonIndex: 0,
    });

    expect(board.scenes).toHaveLength(4);
    expect(board.totalDurationSec).toBe(44);
    expect(board.disciplineTag).toBe("HTML5 SEMANTIK");
    expect(board.scenes[0]?.narration).not.toContain("`");
    expect(board.scenes[1]?.bullets.length).toBeGreaterThanOrEqual(2);
    expect(board.scenes[2]?.codeLines).toEqual([
      "<h1>Judul Utama</h1>",
      "<h2>Subjudul Bagian</h2>",
    ]);
  });

  it("menemukan babak aktif dan progres lokal berdasarkan detik pemutaran serta memformat timecode", () => {
    const board = buildLessonVideoStoryboard({
      lessonTitle: "Flexbox Dasar",
      objective: "Mengatur tata letak baris dan kolom fleksibel.",
      markdownContent: "## Konsep Flex Container\nGunakan display flex pada elemen induk.",
      codeExample: ".baris { display: flex; gap: 1rem; }",
      courseSlug: "css-dasar",
      courseTitle: "CSS Dasar",
      moduleTitle: "Layout Modern",
      lessonIndex: 3,
    });

    const atStart = findSceneAtTime(board, 0);
    expect(atStart.scene.kind).toBe("INTRO");
    expect(atStart.sceneProgress).toBe(0);

    const atCode = findSceneAtTime(board, 25);
    expect(atCode.scene.kind).toBe("CODE_WALKTHROUGH");
    expect(atCode.sceneProgress).toBeGreaterThan(0);

    expect(formatVideoTimecode(0)).toBe("00:00");
    expect(formatVideoTimecode(44)).toBe("00:44");
    expect(formatVideoTimecode(125)).toBe("02:05");
  });
});

