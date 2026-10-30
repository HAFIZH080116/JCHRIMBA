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
    expect(result.testsPassed).toBe(1); // only h1-exists passes
    expect(result.score).toBe(33); // 1/3 ~ 33%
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
    // window.pwned should not be touched
    expect((globalThis as unknown as { pwned?: boolean }).pwned).toBeUndefined();
  });

  it("evaluates JS variable and function declarations", () => {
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

    const jsCode = `
      const nama = "Budi";
      function sapa() { return "Halo " + nama; }
    `;

    const res = gradeSubmission(jsTests, "", "", jsCode);
    expect(res.passed).toBe(true);
    expect(res.score).toBe(100);

    // Commented-out declarations must NOT falsely pass
    const commentedRes = gradeSubmission(
      jsTests,
      "",
      "",
      "// const nama = 'Budi';\n/* function sapa() {} */"
    );
    expect(commentedRes.passed).toBe(false);

    // Single-param arrow functions & inline <script> in HTML should pass
    const inlineRes = gradeSubmission(
      jsTests,
      "<script>let nama = 'Alya'; const sapa = x => x;</script>",
      "",
      ""
    );
    expect(inlineRes.passed).toBe(true);
  });

  it("evaluates CSS_PROPERTY correctly from separate css code or inline style", () => {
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
        slug: "box-flex",
        description: "Container menggunakan display flex",
        checkType: "CSS_PROPERTY",
        checkConfig: { selector: ".container", property: "display", value: "flex" },
        order: 2,
      },
    ];

    const cssCode = `
      h1 { color: blue; font-size: 24px; }
      .container { display: flex; justify-content: center; }
    `;

    const res = gradeSubmission(cssTests, "<h1>Judul</h1><div class='container'></div>", cssCode, "");
    expect(res.passed).toBe(true);
    expect(res.score).toBe(100);

    const failCss = `h1 { color: red; }`;
    const failRes = gradeSubmission(cssTests, "", failCss, "");
    expect(failRes.passed).toBe(false);
    expect(failRes.results.find((r) => r.slug === "h1-color")?.passed).toBe(false);

    // Rules inside @media queries should also be parsed cleanly without breaking flat rules
    const mediaCss = `
      h1 { color: blue; }
      @media (max-width: 640px) {
        .container { display: flex; flex-direction: column; }
      }
    `;
    const mediaRes = gradeSubmission(cssTests, "", mediaCss, "");
    expect(mediaRes.passed).toBe(true);
  });
});
