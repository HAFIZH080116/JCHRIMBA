import { describe, it, expect } from "vitest";
import {
  CHEATSHEET_ENTRIES,
  filterCheatsheetEntries,
} from "./cheatsheet-data";
import { loadContentFromFs } from "./content-loader";

describe("cheatsheet-data", () => {
  it("links every cheatsheet card to an existing course and lesson slug in content/courses", () => {
    const courses = loadContentFromFs();
    const validLessonPaths = new Set<string>();

    for (const c of courses) {
      for (const m of c.modules) {
        for (const l of m.lessons) {
          validLessonPaths.add(`/learn/${c.slug}/${l.slug}`);
        }
      }
    }

    expect(CHEATSHEET_ENTRIES.length).toBeGreaterThanOrEqual(9);
    for (const entry of CHEATSHEET_ENTRIES) {
      expect(validLessonPaths.has(entry.lessonHref)).toBe(true);
    }
  });

  it("filters entries accurately by category and search keyword", () => {
    const cssOnly = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "CSS", "");
    expect(cssOnly.length).toBe(3);
    expect(cssOnly.every((e) => e.category === "CSS")).toBe(true);

    const xssMatches = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "ALL", "textContent");
    expect(xssMatches.some((e) => e.id === "js-safe-dom-render")).toBe(true);
  });
});

