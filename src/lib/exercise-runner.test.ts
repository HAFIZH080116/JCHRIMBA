import { describe, it, expect } from "vitest";
import {
  runAllTests,
  calculateScore,
  type ExerciseTest,
  type TestResult,
} from "./exercise-runner";

describe("calculateScore", () => {
  it("returns 0 for empty test results", () => {
    expect(calculateScore([])).toBe(0);
  });

  it("returns 100 when all tests pass", () => {
    const results: TestResult[] = [
      { testId: "1", slug: "t1", description: "Test 1", passed: true },
      { testId: "2", slug: "t2", description: "Test 2", passed: true },
    ];
    expect(calculateScore(results)).toBe(100);
  });

  it("returns 0 when all tests fail", () => {
    const results: TestResult[] = [
      { testId: "1", slug: "t1", description: "Test 1", passed: false },
      { testId: "2", slug: "t2", description: "Test 2", passed: false },
    ];
    expect(calculateScore(results)).toBe(0);
  });

  it("calculates rounded percentage for partial passes", () => {
    const results: TestResult[] = [
      { testId: "1", slug: "t1", description: "Test 1", passed: true },
      { testId: "2", slug: "t2", description: "Test 2", passed: false },
      { testId: "3", slug: "t3", description: "Test 3", passed: true },
    ];
    // 2/3 = 66.666... -> 67
    expect(calculateScore(results)).toBe(67);
  });
});

describe("runAllTests - HTML checks", () => {
  const tests: ExerciseTest[] = [
    {
      id: "1",
      slug: "h1-exists",
      description: "Ada h1",
      checkType: "ELEMENT_EXISTS",
      checkConfig: { selector: "h1" },
      order: 1,
    },
    {
      id: "2",
      slug: "h1-text",
      description: "Teks h1 adalah Halo Dunia",
      checkType: "ELEMENT_TEXT",
      checkConfig: { selector: "h1", text: "Halo Dunia", exact: true },
      order: 2,
    },
    {
      id: "3",
      slug: "p-count",
      description: "Tepat dua paragraf",
      checkType: "ELEMENT_COUNT",
      checkConfig: { selector: "p", count: 2 },
      order: 3,
    },
    {
      id: "4",
      slug: "link-href",
      description: "Tautan mengarah ke https://jchrimba.id",
      checkType: "ATTRIBUTE_VALUE",
      checkConfig: {
        selector: "a",
        attribute: "href",
        value: "https://jchrimba.id",
        exact: true,
      },
      order: 4,
    },
  ];

  it("passes when user HTML meets all test criteria", () => {
    const html = `
      <h1>Halo Dunia</h1>
      <p>Paragraf 1</p>
      <p>Paragraf 2</p>
      <a href="https://jchrimba.id">Belajar</a>
    `;

    const results = runAllTests(tests, html, "", "");
    expect(results).toHaveLength(4);
    expect(results.every((r) => r.passed)).toBe(true);
  });

  it("fails when element is missing", () => {
    const html = `<p>Hanya paragraf</p>`;
    const results = runAllTests(tests, html, "", "");
    const h1Result = results.find((r) => r.slug === "h1-exists");
    expect(h1Result?.passed).toBe(false);
    expect(h1Result?.message).toContain("tidak ditemukan");
  });

  it("fails when text does not match exact expectation", () => {
    const html = `<h1>Halo Dunia Lain</h1>`;
    const results = runAllTests(tests, html, "", "");
    const textResult = results.find((r) => r.slug === "h1-text");
    expect(textResult?.passed).toBe(false);
  });

  it("handles unclosed HTML tags without throwing", () => {
    const malformedHtml = `<h1>Halo Dunia<p>tanpa penutup`;
    expect(() => runAllTests(tests, malformedHtml, "", "")).not.toThrow();
  });
});

describe("runAllTests - JavaScript checks", () => {
  it("detects declared variables", () => {
    const test: ExerciseTest = {
      id: "1",
      slug: "var-score",
      description: "Variabel score dideklarasikan",
      checkType: "AST_VARIABLE_DECLARED",
      checkConfig: { selector: "score" },
      order: 1,
    };

    const jsValid = "const score = 100;";
    const jsInvalid = "const myScore = 100;";

    const resValid = runAllTests([test], "", "", jsValid);
    expect(resValid[0]?.passed).toBe(true);

    const resInvalid = runAllTests([test], "", "", jsInvalid);
    expect(resInvalid[0]?.passed).toBe(false);
  });

  it("detects declared functions", () => {
    const test: ExerciseTest = {
      id: "1",
      slug: "fn-hitung",
      description: "Fungsi hitungLuas dideklarasikan",
      checkType: "AST_FUNCTION_DECLARED",
      checkConfig: { selector: "hitungLuas" },
      order: 1,
    };

    const jsFunction = "function hitungLuas(p, l) { return p * l; }";
    const jsArrow = "const hitungLuas = (p, l) => p * l;";
    const jsNone = "function luas() {}";

    expect(runAllTests([test], "", "", jsFunction)[0]?.passed).toBe(true);
    expect(runAllTests([test], "", "", jsArrow)[0]?.passed).toBe(true);
    expect(runAllTests([test], "", "", jsNone)[0]?.passed).toBe(false);
  });

  it("evaluates CSS_PROPERTY tests accurately", () => {
    const test: ExerciseTest = {
      id: "css-1",
      slug: "btn-color",
      description: "Tombol memiliki warna latar belakang hijau",
      checkType: "CSS_PROPERTY",
      checkConfig: { selector: ".btn", property: "background-color", value: "green" },
      order: 1,
    };

    const validCss = ".btn { background-color: green; padding: 10px; }";
    const invalidCss = ".btn { background-color: red; }";

    expect(runAllTests([test], "", validCss, "")[0]?.passed).toBe(true);
    expect(runAllTests([test], "", invalidCss, "")[0]?.passed).toBe(false);
  });
});
