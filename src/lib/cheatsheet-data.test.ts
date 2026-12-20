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
    expect(CHEATSHEET_ENTRIES.length).toBeGreaterThanOrEqual(36);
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
    expect(filterCheatsheetEntries(CHEATSHEET_ENTRIES, "HTML", "").length).toBe(8);
    expect(filterCheatsheetEntries(CHEATSHEET_ENTRIES, "CSS", "").length).toBe(8);
    expect(filterCheatsheetEntries(CHEATSHEET_ENTRIES, "JS", "").length).toBe(8);
    expect(filterCheatsheetEntries(CHEATSHEET_ENTRIES, "GIT", "").length).toBe(4);
    expect(filterCheatsheetEntries(CHEATSHEET_ENTRIES, "HTTP", "").length).toBe(4);
    expect(filterCheatsheetEntries(CHEATSHEET_ENTRIES, "SQL", "").length).toBe(4);

    const xssMatches = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "ALL", "textContent");
    expect(xssMatches.some((e) => e.id === "js-safe-dom-render")).toBe(true);

    const sqliMatches = filterCheatsheetEntries(CHEATSHEET_ENTRIES, "SQL", "$1");
    expect(sqliMatches.some((e) => e.id === "sql-parameterized-anti-sqli")).toBe(true);
  });
});
