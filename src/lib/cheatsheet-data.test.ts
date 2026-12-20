import { describe, it, expect } from "vitest";
import {
  CHEATSHEET_ENTRIES,
  filterCheatsheetEntries,
} from "./cheatsheet-data";
import { loadContentFromFs } from "./content-loader";
import { encodePlaygroundSnippet } from "./playground-codec";

describe("cheatsheet-data", () => {
  it("links every cheatsheet card to an existing course and lesson slug in content/courses with unique IDs", () => {
    const courses = loadContentFromFs();
    const validLessonPaths = new Set<string>();

    for (const c of courses) {
      for (const m of c.modules) {
        for (const l of m.lessons) {
          validLessonPaths.add(`/learn/${c.slug}/${l.slug}`);
        }
      }
    }

    const ids = new Set<string>();
    expect(CHEATSHEET_ENTRIES.length).toBeGreaterThanOrEqual(24);
    for (const entry of CHEATSHEET_ENTRIES) {
      expect(ids.has(entry.id)).toBe(false);
      ids.add(entry.id);
      expect(validLessonPaths.has(entry.lessonHref)).toBe(true);
      expect(
        encodePlaygroundSnippet({
          title: entry.title,
          html: entry.labDemo.html,
          css: entry.labDemo.css,
          js: entry.labDemo.js,
        })
      ).toBeTruthy();
    }
  });

  it("filters entries accurately by category and search keyword", () => {
    const htmlOnly = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "HTML", "");
    const cssOnly = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "CSS", "");
    const jsOnly = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "JS", "");

    expect(htmlOnly.length).toBe(8);
    expect(cssOnly.length).toBe(8);
    expect(jsOnly.length).toBe(8);
    expect(cssOnly.every((e) => e.category === "CSS")).toBe(true);

    const xssMatches = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "ALL", "textContent");
    expect(xssMatches.some((e) => e.id === "js-safe-dom-render")).toBe(true);

    const gridMatches = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "CSS", "minmax");
    expect(gridMatches.some((e) => e.id === "css-grid-responsive")).toBe(true);
  });
});
