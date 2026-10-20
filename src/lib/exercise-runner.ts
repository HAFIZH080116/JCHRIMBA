/**
 * Client-side exercise test runner.
 * Runs tests against user's submitted HTML/CSS/JS code.
 * All checks are done in an isolated DOMParser context — never eval'd in the main window.
 */

export interface TestCheckConfig {
  selector?: string;
  text?: string;
  exact?: boolean;
  attribute?: string;
  value?: string;
  count?: number;
  property?: string;
  expectedValue?: string;
}

export type CheckType =
  | "ELEMENT_EXISTS"
  | "ELEMENT_TEXT"
  | "ATTRIBUTE_VALUE"
  | "ELEMENT_COUNT"
  | "CSS_PROPERTY"
  | "AST_VARIABLE_DECLARED"
  | "AST_FUNCTION_DECLARED";

export interface ExerciseTest {
  id: string;
  slug: string;
  description: string;
  checkType: CheckType;
  checkConfig: TestCheckConfig;
  order: number;
}

export interface TestResult {
  testId: string;
  slug: string;
  description: string;
  passed: boolean;
  message?: string;
}

/**
 * Parse HTML string into a Document using DOMParser.
 * Safe: does not execute scripts, images, or resources.
 */
function parseHtml(htmlCode: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(htmlCode, "text/html");
}

/**
 * Run a single test case against user code.
 */
function runTest(
  test: ExerciseTest,
  htmlCode: string,
  _cssCode: string,
  _jsCode: string
): TestResult {
  const base: Omit<TestResult, "passed" | "message"> = {
    testId: test.id,
    slug: test.slug,
    description: test.description,
  };

  try {
    const config = test.checkConfig;

    switch (test.checkType) {
      case "ELEMENT_EXISTS": {
        if (!config.selector) return { ...base, passed: false, message: "Konfigurasi test tidak valid: selector diperlukan" };
        const doc = parseHtml(htmlCode);
        const el = doc.querySelector(config.selector);
        return {
          ...base,
          passed: el !== null,
          message: el === null ? `Elemen \`${config.selector}\` tidak ditemukan dalam HTML kamu.` : undefined,
        };
      }

      case "ELEMENT_TEXT": {
        if (!config.selector) return { ...base, passed: false, message: "Konfigurasi test tidak valid" };
        const doc = parseHtml(htmlCode);
        const el = doc.querySelector(config.selector);
        if (!el) return { ...base, passed: false, message: `Elemen \`${config.selector}\` tidak ditemukan.` };
        const elText = el.textContent?.trim() ?? "";
        const expected = config.text ?? "";
        const passed = config.exact ? elText === expected : elText.includes(expected);
        return {
          ...base,
          passed,
          message: passed ? undefined : `Teks yang ditemukan: "${elText}". Yang diharapkan: "${expected}"`,
        };
      }

      case "ATTRIBUTE_VALUE": {
        if (!config.selector || !config.attribute) return { ...base, passed: false, message: "Konfigurasi test tidak valid" };
        const doc = parseHtml(htmlCode);
        const el = doc.querySelector(config.selector);
        if (!el) return { ...base, passed: false, message: `Elemen \`${config.selector}\` tidak ditemukan.` };
        const attrVal = el.getAttribute(config.attribute);
        const expected = config.value ?? "";
        const passed = config.exact ? attrVal === expected : (attrVal?.includes(expected) ?? false);
        return {
          ...base,
          passed,
          message: passed ? undefined : `Nilai atribut \`${config.attribute}\`: "${attrVal ?? "tidak ada"}". Yang diharapkan: "${expected}"`,
        };
      }

      case "ELEMENT_COUNT": {
        if (!config.selector) return { ...base, passed: false, message: "Konfigurasi test tidak valid" };
        const doc = parseHtml(htmlCode);
        const els = doc.querySelectorAll(config.selector);
        const count = config.count ?? 1;
        const passed = els.length === count;
        return {
          ...base,
          passed,
          message: passed ? undefined : `Ditemukan ${els.length} elemen \`${config.selector}\`. Yang diharapkan: ${count}.`,
        };
      }

      case "AST_VARIABLE_DECLARED": {
        // Simple text-based check for variable declarations in JS
        const varName = config.selector ?? "";
        const patterns = [
          new RegExp(`\\b(const|let|var)\\s+${varName}\\b`),
        ];
        const passed = patterns.some((p) => p.test(_jsCode));
        return {
          ...base,
          passed,
          message: passed ? undefined : `Variabel \`${varName}\` belum dideklarasikan.`,
        };
      }

      case "AST_FUNCTION_DECLARED": {
        const fnName = config.selector ?? "";
        const patterns = [
          new RegExp(`\\bfunction\\s+${fnName}\\s*\\(`),
          new RegExp(`\\b(const|let|var)\\s+${fnName}\\s*=\\s*(function|\\(.*\\)\\s*=>)`),
        ];
        const passed = patterns.some((p) => p.test(_jsCode));
        return {
          ...base,
          passed,
          message: passed ? undefined : `Fungsi \`${fnName}\` belum dideklarasikan.`,
        };
      }

      default:
        return { ...base, passed: false, message: "Jenis test tidak dikenali." };
    }
  } catch (err) {
    return {
      ...base,
      passed: false,
      message: `Error saat menjalankan test: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/**
 * Run all tests and return results.
 */
export function runAllTests(
  tests: ExerciseTest[],
  htmlCode: string,
  cssCode: string,
  jsCode: string
): TestResult[] {
  return tests
    .sort((a, b) => a.order - b.order)
    .map((test) => runTest(test, htmlCode, cssCode, jsCode));
}

/**
 * Calculate score as a percentage (0–100).
 */
export function calculateScore(results: TestResult[]): number {
  if (results.length === 0) return 0;
  const passed = results.filter((r) => r.passed).length;
  return Math.round((passed / results.length) * 100);
}
