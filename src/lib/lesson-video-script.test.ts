import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import {
  TARGET_EPISODE_DURATION_SEC,
  buildAnimeEpisodeMeta,
  buildLessonVideoStoryboard,
  findSceneAndCueAtTime,
  findSceneAtTime,
  formatVideoTimecode,
  getCinemaPalette,
  toIndonesianSpokenText,
} from "./lesson-video-script";
import { loadContentFromFs } from "./content-loader";

describe("lesson-video-script (3-Minute 03:00 Cue-Synchronized Storyboard & Phonetic TTS)", () => {
  it("menyusun episode tepat 180 detik (03:00) dengan 6 babak & cue berkesinambungan tanpa celah", () => {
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

    expect(board.totalDurationSec).toBe(180);
    expect(TARGET_EPISODE_DURATION_SEC).toBe(180);
    expect(formatVideoTimecode(board.totalDurationSec)).toBe("03:00");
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
    expect(board.scenes[2]?.conceptCards).toHaveLength(3);
    expect(board.scenes[3]?.anatomyCallouts).toHaveLength(3);
    expect(board.cues.length).toBeGreaterThanOrEqual(20);
    expect(board.cues[0]?.startSec).toBe(0);
    expect(board.cues[board.cues.length - 1]?.endSec).toBe(180);

    // Pastikan pencarian waktu memetakan visualFocus yang tepat
    const atConcept2 = findSceneAndCueAtTime(board, 75);
    expect(atConcept2.scene.kind).toBe("CONCEPTS");
    expect(atConcept2.cue.visualFocus).toBe(1);
  });

  it("mengonversi simbol kode HTML/CSS/JS menjadi naskah fonetik Bahasa Indonesia bersih untuk TTS", () => {
    const spoken = toIndonesianSpokenText(
      "🔥 Gunakan <h1>Judul</h1>, operator ===, fungsi =>, ukuran 16px, dan console.log()."
    );
    expect(spoken).not.toContain("<");
    expect(spoken).not.toContain(">");
    expect(spoken).not.toContain("===");
    expect(spoken).not.toContain("=>");
    expect(spoken).not.toContain("🔥");
    expect(spoken).toContain("tag H 1");
    expect(spoken).toContain("tag penutup H 1");
    expect(spoken).toContain("tiga sama dengan");
    expect(spoken).toContain("16 piksel");
    expect(spoken).toContain("konsol titik log");
  });

  it("memberikan palet sinema berbeda & mengevaluasi output console.log JavaScript secara akurat", () => {
    const htmlPal = getCinemaPalette("html-dasar");
    const cssPal = getCinemaPalette("css-dasar");
    const jsPal = getCinemaPalette("javascript-dasar");
    const projPal = getCinemaPalette("proyek-akhir-web");

    expect(
      new Set([htmlPal.themeBadge, cssPal.themeBadge, jsPal.themeBadge, projPal.themeBadge]).size
    ).toBe(4);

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

    expect(fnBoard.totalDurationSec).toBe(180);
    expect(fnBoard.previewMockup.mode).toBe("CONSOLE");
    expect(fnBoard.previewMockup.consoleOutputs).toContain("Luas: 15 cm²");
    expect(fnBoard.previewMockup.consoleOutputs).toContain("49");

    const codeScene = fnBoard.scenes[4]!;
    const midCode = findSceneAtTime(fnBoard, codeScene.startSec + 10);
    expect(midCode.scene.kind).toBe("CODE_WALKTHROUGH");
    expect(midCode.sceneProgress).toBeGreaterThan(0);
  });

  it("menjamin seluruh 23 materi kurikulum memiliki episode anime unik sesuai materi, aset gambar nyata, & durasi sinkron 03:00", () => {
    const courses = loadContentFromFs();
    let checkedLessons = 0;
    const signatureMoves = new Set<string>();
    const hookBadges = new Set<string>();
    const heroIdsSeen = new Set<string>();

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

          expect(board.totalDurationSec).toBe(180);
          expect(board.scenes[0]?.startSec).toBe(0);
          expect(board.scenes[5]?.endSec).toBe(180);

          // Pastikan metadata anime The Web Trio sesuai materi & berkas ilustrasi benar-benar ada di public/
          signatureMoves.add(board.animeMeta.signatureMove);
          hookBadges.add(board.hookComparison.hookBadge);
          heroIdsSeen.add(board.animeMeta.heroId);
          expect(board.animeMeta.sceneActionBeat.length).toBeGreaterThan(25);
          expect(board.animeMeta.cliffhangerTeaser.length).toBeGreaterThan(25);

          const assetDiskPath = path.join(
            process.cwd(),
            "public",
            board.animeMeta.heroArtworkUrl.replace(/^\//, "")
          );
          expect(fs.existsSync(assetDiskPath)).toBe(true);

          // Pastikan setiap cue tersambung rapat 0 -> 180 detik tanpa overlap/celah dan bebas simbol mentah
          board.cues.forEach((cue, cIdx) => {
            if (cIdx === 0) {
              expect(cue.startSec).toBe(0);
            } else {
              expect(cue.startSec).toBe(board.cues[cIdx - 1]!.endSec);
            }
            expect(cue.captionText.length).toBeGreaterThan(10);
            expect(cue.spokenText.length).toBeGreaterThan(10);
            expect(cue.spokenText).not.toMatch(/[<>]/);

            const spokenWordCount = cue.spokenText.split(/\s+/).filter(Boolean).length;
            const maxAllowedWords = Math.ceil(cue.durationSec * 2.4);
            expect(spokenWordCount).toBeLessThanOrEqual(maxAllowedWords);
          });

          expect(board.cues[board.cues.length - 1]?.endSec).toBe(180);
        });
      }
    }

    expect(checkedLessons).toBe(23);
    expect(signatureMoves.size).toBe(23);
    expect(hookBadges.size).toBe(23);
    expect(heroIdsSeen).toEqual(
      new Set(["html-architect", "css-stylist", "js-spark", "web-trio"])
    );

    // Pastikan pemetaan protagonis per disiplin akurat
    expect(buildAnimeEpisodeMeta("apa-itu-html", "Apa Itu HTML?", "html-dasar").heroId).toBe(
      "html-architect"
    );
    expect(buildAnimeEpisodeMeta("css-flexbox-dasar", "Flexbox", "css-dasar").heroId).toBe(
      "css-stylist"
    );
    expect(buildAnimeEpisodeMeta("js-event-interaktif", "Event", "javascript-dasar").heroId).toBe(
      "js-spark"
    );
    expect(
      buildAnimeEpisodeMeta("proyek-logika-interaksi-tugas", "Proyek", "proyek-akhir-web").heroId
    ).toBe("web-trio");
  });
});
