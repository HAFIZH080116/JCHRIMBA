import { JSDOM } from "jsdom";
import type { CheckType } from "@prisma/client";

export interface ServerTestConfig {
  selector?: string;
  text?: string;
  exact?: boolean;
  attribute?: string;
  value?: string;
  count?: number;
  property?: string;
  expectedValue?: string;
}

export interface ServerExerciseTest {
  id: string;
  slug: string;
  description: string;
  checkType: CheckType;
  checkConfig: unknown;
  order: number;
}

export interface ServerTestResult {
  testId: string;
  slug: string;
  description: string;
  passed: boolean;
  message?: string;
}

export interface ServerGradingResult {
  passed: boolean;
  score: number;
  testsTotal: number;
  testsPassed: number;
  results: ServerTestResult[];
}

/**
 * Server-authoritative Tier-1 grader.
 * Parses user code in an isolated JSDOM environment (never executes scripts or network).
 * Calculates scores and passes independently from client claims.
 */
export function gradeSubmission(
  tests: ServerExerciseTest[],
  codeHtml: string = "",
  _codeCss: string = "",
  codeJs: string = ""
): ServerGradingResult {
  if (tests.length === 0) {
    return {
      passed: true,
      score: 100,
      testsTotal: 0,
      testsPassed: 0,
      results: [],
    };
  }

  // Safe parsing: runScripts disabled by default in JSDOM, no resources fetched
  const dom = new JSDOM(codeHtml || "");
  const doc = dom.window.document;

  const sortedTests = [...tests].sort((a, b) => a.order - b.order);
  const results: ServerTestResult[] = [];

  for (const test of sortedTests) {
    const base: Omit<ServerTestResult, "passed" | "message"> = {
      testId: test.id,
      slug: test.slug,
      description: test.description,
    };

    const config = (test.checkConfig ?? {}) as ServerTestConfig;

    try {
      switch (test.checkType) {
        case "ELEMENT_EXISTS": {
          if (!config.selector) {
            results.push({ ...base, passed: false, message: "Selector tidak dikonfigurasi" });
            break;
          }
          const el = doc.querySelector(config.selector);
          const passed = el !== null;
          results.push({
            ...base,
            passed,
            message: passed ? undefined : `Elemen \`${config.selector}\` tidak ditemukan.`,
          });
          break;
        }

        case "ELEMENT_TEXT": {
          if (!config.selector) {
            results.push({ ...base, passed: false, message: "Selector tidak dikonfigurasi" });
            break;
          }
          const el = doc.querySelector(config.selector);
          if (!el) {
            results.push({
              ...base,
              passed: false,
              message: `Elemen \`${config.selector}\` tidak ditemukan.`,
            });
            break;
          }
          const text = el.textContent?.trim() ?? "";
          const expected = config.text ?? "";
          const passed = config.exact ? text === expected : text.includes(expected);
          results.push({
            ...base,
            passed,
            message: passed
              ? undefined
              : `Teks yang ditemukan: "${text}". Yang diharapkan: "${expected}"`,
          });
          break;
        }

        case "ATTRIBUTE_VALUE": {
          if (!config.selector || !config.attribute) {
            results.push({ ...base, passed: false, message: "Konfigurasi atribut tidak lengkap" });
            break;
          }
          const el = doc.querySelector(config.selector);
          if (!el) {
            results.push({
              ...base,
              passed: false,
              message: `Elemen \`${config.selector}\` tidak ditemukan.`,
            });
            break;
          }
          const val = el.getAttribute(config.attribute);
          const expected = config.value ?? "";
          const passed = config.exact ? val === expected : (val?.includes(expected) ?? false);
          results.push({
            ...base,
            passed,
            message: passed
              ? undefined
              : `Nilai atribut \`${config.attribute}\`: "${val ?? "tidak ada"}". Yang diharapkan: "${expected}"`,
          });
          break;
        }

        case "ELEMENT_COUNT": {
          if (!config.selector) {
            results.push({ ...base, passed: false, message: "Selector tidak dikonfigurasi" });
            break;
          }
          const els = doc.querySelectorAll(config.selector);
          const expectedCount = config.count ?? 1;
          const passed = els.length === expectedCount;
          results.push({
            ...base,
            passed,
            message: passed
              ? undefined
              : `Ditemukan ${els.length} elemen \`${config.selector}\`. Yang diharapkan: ${expectedCount}.`,
          });
          break;
        }

        case "AST_VARIABLE_DECLARED": {
          const varName = config.selector ?? "";
          const pattern = new RegExp(`\\b(const|let|var)\\s+${varName}\\b`);
          const passed = pattern.test(codeJs);
          results.push({
            ...base,
            passed,
            message: passed ? undefined : `Variabel \`${varName}\` belum dideklarasikan.`,
          });
          break;
        }

        case "AST_FUNCTION_DECLARED": {
          const fnName = config.selector ?? "";
          const patterns = [
            new RegExp(`\\bfunction\\s+${fnName}\\s*\\(`),
            new RegExp(`\\b(const|let|var)\\s+${fnName}\\s*=\\s*(function|\\(.*\\)\\s*=>)`),
          ];
          const passed = patterns.some((p) => p.test(codeJs));
          results.push({
            ...base,
            passed,
            message: passed ? undefined : `Fungsi \`${fnName}\` belum dideklarasikan.`,
          });
          break;
        }

        default:
          results.push({
            ...base,
            passed: false,
            message: `Jenis pemeriksaan ${test.checkType} belum didukung.`,
          });
      }
    } catch (err) {
      results.push({
        ...base,
        passed: false,
        message: `Error saat memeriksa: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  const testsTotal = sortedTests.length;
  const testsPassed = results.filter((r) => r.passed).length;
  const passed = testsTotal > 0 && testsPassed === testsTotal;
  const score = testsTotal > 0 ? Math.round((testsPassed / testsTotal) * 100) : 0;

  return {
    passed,
    score,
    testsTotal,
    testsPassed,
    results,
  };
}
