import { describe, it, expect, beforeEach } from "vitest";
import {
  readAllStudyNotes,
  getLessonStudyNote,
  upsertLessonStudyNote,
  exportStudyNotesToMarkdown,
  MAX_STUDY_NOTE_CHARS,
} from "./study-notes";

describe("study-notes", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves, retrieves, and auto-prunes empty unbookmarked lesson notes", () => {
    upsertLessonStudyNote({
      lessonSlug: "css-flexbox-dasar",
      courseSlug: "css-dasar",
      lessonTitle: "Flexbox — Layout Fleksibel",
      courseTitle: "CSS Dasar",
      bookmarked: true,
      note: "justify-content untuk sumbu utama, align-items untuk sumbu silang.",
    });

    const single = getLessonStudyNote("css-flexbox-dasar");
    expect(single.bookmarked).toBe(true);
    expect(single.note).toContain("justify-content");
    expect(readAllStudyNotes().length).toBe(1);

    // Removing bookmark AND clearing note deletes the record cleanly
    upsertLessonStudyNote({
      lessonSlug: "css-flexbox-dasar",
      courseSlug: "css-dasar",
      lessonTitle: "Flexbox — Layout Fleksibel",
      courseTitle: "CSS Dasar",
      bookmarked: false,
      note: "   ",
    });

    expect(readAllStudyNotes()).toEqual([]);
  });

  it("clamps oversized notes and exports structured Markdown safely", () => {
    const longNote = "A".repeat(MAX_STUDY_NOTE_CHARS + 500);
    const saved = upsertLessonStudyNote({
      lessonSlug: "apa-itu-html",
      courseSlug: "html-dasar",
      lessonTitle: "Apa Itu HTML?",
      courseTitle: "HTML Dasar",
      bookmarked: true,
      note: longNote,
    });

    expect(saved[0]?.note.length).toBe(MAX_STUDY_NOTE_CHARS);

    const md = exportStudyNotesToMarkdown(saved, "http://localhost:3000");
    expect(md).toContain("# Buku Catatan Belajar — JCHRIMBA Studio");
    expect(md).toContain("## HTML Dasar");
    expect(md).toContain("### Apa Itu HTML? [DITANDAI]");
    expect(md).toContain("http://localhost:3000/learn/html-dasar/apa-itu-html");
  });
});
