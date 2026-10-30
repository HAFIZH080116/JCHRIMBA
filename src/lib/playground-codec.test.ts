import { describe, it, expect } from "vitest";
import {
  encodePlaygroundSnippet,
  decodePlaygroundSnippet,
  splitCodeIntoTabs,
} from "./playground-codec";

describe("playground-codec", () => {
  it("round-trips UTF-8 HTML, CSS, JS, and Indonesian Unicode characters cleanly", () => {
    const original = {
      title: "Eksperimen Kartu — JCHRIMBA 🚀",
      html: "<article class='kartu'><h1>Halo Dunia</h1></article>",
      css: ".kartu { color: #f25c2a; }",
      js: "console.log('Berhasil dijalankan!');",
    };

    const token = encodePlaygroundSnippet(original);
    expect(token).toBeTruthy();
    expect(token).toMatch(/^[A-Za-z0-9\-_]+$/);

    const decoded = decodePlaygroundSnippet(token);
    expect(decoded).toEqual({
      v: 1,
      ...original,
    });
  });

  it("rejects malformed, tampered, or oversized payloads safely", () => {
    expect(decodePlaygroundSnippet("")).toBeNull();
    expect(decodePlaygroundSnippet("!!!not-base64!!!")).toBeNull();
    expect(decodePlaygroundSnippet("e30")).toBeNull(); // "{}" missing v:1 & fields

    const hugeHtml = "<div>".repeat(8000);
    expect(
      encodePlaygroundSnippet({
        title: "Terlalu Besar",
        html: hugeHtml,
        css: "",
        js: "",
      })
    ).toBeNull();
  });

  it("splits HTML fragments containing <style> and <script> into separate tabs", () => {
    const combined = `<style>\n  .box { color: red; }\n</style>\n<div class="box">Halo</div>\n<script>\n  console.log(1);\n</script>`;
    const tabs = splitCodeIntoTabs(combined, "html-dasar");

    expect(tabs.html).toBe('<div class="box">Halo</div>');
    expect(tabs.css).toContain(".box { color: red; }");
    expect(tabs.js).toContain("console.log(1);");
  });
});
