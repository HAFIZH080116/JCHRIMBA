import { describe, it, expect } from "vitest";
import { getStarterSlots } from "./ExercisePlayer";
import { resolveTabsForMode } from "@/components/editor/SandboxEditor";

describe("Exercise language mode routing", () => {
  it("routes JS starterCode into js slot and opens script.js tab first", () => {
    const slots = getStarterSlots("const nama = 'Budi';", "JS");
    expect(slots).toEqual({
      html: "",
      css: "",
      js: "const nama = 'Budi';",
    });

    const resolved = resolveTabsForMode("JS");
    expect(resolved.initialTab).toBe("js");
    expect(resolved.tabs).toContain("js");
  });

  it("routes CSS starterCode into css slot and opens style.css tab first", () => {
    const slots = getStarterSlots(".box { padding: 16px; }", "CSS");
    expect(slots).toEqual({
      html: "",
      css: ".box { padding: 16px; }",
      js: "",
    });

    const resolved = resolveTabsForMode("CSS");
    expect(resolved.initialTab).toBe("css");
    expect(resolved.tabs).toContain("css");
  });

  it("routes MULTI and HTML starterCode into html slot", () => {
    expect(getStarterSlots("<h1>Judul</h1>", "MULTI")).toEqual({
      html: "<h1>Judul</h1>",
      css: "",
      js: "",
    });
    expect(resolveTabsForMode("MULTI").tabs).toEqual(["html", "css", "js"]);
    expect(resolveTabsForMode("HTML").tabs).toEqual(["html"]);
  });

  it("splits MULTI fragment starterCode with inline <style> and <script> into dedicated tabs", () => {
    const multiStarter = `<main id="app"></main>\n<style>.app { display: flex; }</style>\n<script>const tugas = [];</script>`;
    expect(getStarterSlots(multiStarter, "MULTI")).toEqual({
      html: `<main id="app"></main>`,
      css: `.app { display: flex; }`,
      js: `const tugas = [];`,
    });
  });
});

