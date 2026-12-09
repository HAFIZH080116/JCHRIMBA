import { describe, it, expect } from "vitest";
import { gradeSubmission, type ServerExerciseTest } from "./server-grader";

describe("Server-Authoritative Grader (gradeSubmission)", () => {
  const sampleTests: ServerExerciseTest[] = [
    {
      id: "t1",
      slug: "h1-exists",
      description: "Elemen h1 ada",
      checkType: "ELEMENT_EXISTS",
      checkConfig: { selector: "h1" },
      order: 1,
    },
    {
      id: "t2",
      slug: "h1-text",
      description: "Teks h1 adalah Halo Dunia",
      checkType: "ELEMENT_TEXT",
      checkConfig: { selector: "h1", text: "Halo Dunia", exact: true },
      order: 2,
    },
    {
      id: "t3",
      slug: "p-count",
      description: "Ada 2 elemen p",
      checkType: "ELEMENT_COUNT",
      checkConfig: { selector: "p", count: 2 },
      order: 3,
    },
  ];

  it("calculates 100% score and passed=true when all tests pass", () => {
    const html = "<h1>Halo Dunia</h1><p>Satu</p><p>Dua</p>";
    const result = gradeSubmission(sampleTests, html, "", "");

    expect(result.passed).toBe(true);
    expect(result.score).toBe(100);
    expect(result.testsTotal).toBe(3);
    expect(result.testsPassed).toBe(3);
    expect(result.results.every((r) => r.passed)).toBe(true);
  });

  it("calculates partial score and passed=false when some tests fail", () => {
    const html = "<h1>Halo Dunia Lain</h1><p>Satu</p>";
    const result = gradeSubmission(sampleTests, html, "", "");

    expect(result.passed).toBe(false);
    expect(result.testsPassed).toBe(1);
    expect(result.score).toBe(33);
    expect(result.results.find((r) => r.slug === "h1-text")?.passed).toBe(false);
    expect(result.results.find((r) => r.slug === "p-count")?.passed).toBe(false);
  });

  it("safely handles script tags without executing code", () => {
    const maliciousHtml = `
      <h1>Halo Dunia</h1>
      <p>A</p><p>B</p>
      <script>window.pwned = true;</script>
    `;
    const result = gradeSubmission(sampleTests, maliciousHtml, "", "");
    expect(result.passed).toBe(true);
    expect((globalThis as unknown as { pwned?: boolean }).pwned).toBeUndefined();
  });

  it("evaluates JS variable and function declarations safely around URLs and string literals", () => {
    const jsTests: ServerExerciseTest[] = [
      {
        id: "j1",
        slug: "var-nama",
        description: "Variabel nama ada",
        checkType: "AST_VARIABLE_DECLARED",
        checkConfig: { selector: "nama" },
        order: 1,
      },
      {
        id: "j2",
        slug: "fn-sapa",
        description: "Fungsi sapa ada",
        checkType: "AST_FUNCTION_DECLARED",
        checkConfig: { selector: "sapa" },
        order: 2,
      },
    ];

    // URL with `//` on the same line must NOT strip trailing declarations
    const jsWithUrl = `const endpoint = "https://api.jchrimba.dev/v1"; const nama = "Budi"; function sapa() { return nama; }`;
    expect(gradeSubmission(jsTests, "", "", jsWithUrl).passed).toBe(true);

    // Commented-out declarations must NOT falsely pass
    const commentedRes = gradeSubmission(
      jsTests,
      "",
      "",
      "// const nama = 'Budi';\n/* function sapa() {} */"
    );
    expect(commentedRes.passed).toBe(false);

    // Fake declarations inside string literals must NOT falsely pass
    const fakeInString = `console.log("const nama = 'Budi'; function sapa() {}");`;
    expect(gradeSubmission(jsTests, "", "", fakeInString).passed).toBe(false);

    // Single-param arrow functions & inline <script> in HTML should pass
    const inlineRes = gradeSubmission(
      jsTests,
      "<script>let nama = 'Alya'; const sapa = x => x;</script>",
      "",
      ""
    );
    expect(inlineRes.passed).toBe(true);
  });

  it("evaluates CSS_PROPERTY without colliding hyphenated properties (background-color vs color)", () => {
    const cssTests: ServerExerciseTest[] = [
      {
        id: "c1",
        slug: "h1-color",
        description: "Warna h1 adalah biru",
        checkType: "CSS_PROPERTY",
        checkConfig: { selector: "h1", property: "color", value: "blue" },
        order: 1,
      },
      {
        id: "c2",
        slug: "box-width",
        description: "Container memiliki width 100%",
        checkType: "CSS_PROPERTY",
        checkConfig: { selector: ".container", property: "width", value: "100%" },
        order: 2,
      },
    ];

    // Regression: background-color and max-width appear BEFORE color and width
    const cssCode = `
      h1 { background-color: white; border-color: gray; color: blue; }
      .container { max-width: 640px; min-width: 320px; width: 100%; }
    `;

    const res = gradeSubmission(cssTests, "<h1>Judul</h1><div class='container'></div>", cssCode, "");
    expect(res.passed).toBe(true);
    expect(res.score).toBe(100);

    // Only background-color: blue (without actual color: blue) MUST fail
    const onlyBgColor = `h1 { background-color: blue; } .container { max-width: 100%; }`;
    const failRes = gradeSubmission(cssTests, "", onlyBgColor, "");
    expect(failRes.passed).toBe(false);
    expect(failRes.results.every((r) => !r.passed)).toBe(true);
  });
});
