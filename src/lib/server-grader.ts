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
 * Strips JS block/line comments AND string literal contents in a single pass so:
 * 1. URLs like "https://example.com" do not get truncated by `//` line-comment stripping.
 * 2. Fake code inside strings (e.g. console.log("const x = 1")) cannot falsely pass AST checks.
 */
function stripJsCommentsAndStrings(source: string): string {
  return source.replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`/gm,
    (token) => {
      if (token.startsWith("/*") || token.startsWith("//")) {
        return " ";
      }
      return '""';
    }
  );
}

/**
 * Server-authoritative Tier-1 grader.
 * Parses user code in an isolated JSDOM environment (never executes scripts or network),
 * ensures JSDOM window cleanup, and evaluates 7 CheckTypes safely.
 */
export function gradeSubmission(
  tests: ServerExerciseTest[],
  codeHtml: string = "",
  codeCss: string = "",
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
  try {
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

          case "CSS_PROPERTY": {
            const selector = config.selector ?? "";
            const property = (config.property ?? config.attribute ?? "").toLowerCase().trim();
            const expectedValue = config.value ? String(config.value).toLowerCase().trim() : null;

            if (!selector || !property) {
              results.push({
                ...base,
                passed: false,
                message: "Konfigurasi CSS test tidak lengkap (memerlukan selector dan property)",
              });
              break;
            }

            let combinedCss = codeCss;
            const styleMatches = codeHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
            if (styleMatches) {
              styleMatches.forEach((s) => {
                combinedCss += "\n" + s.replace(/<\/?style[^>]*>/gi, "");
              });
            }

            const cleanCss = combinedCss.replace(/\/\*[\s\S]*?\*\//g, "");
            const ruleRegex = /([^{}]+)\{([^{}]+)\}/g;
            const escapedProperty = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            let match;
            let propFound = false;
            let valMatched = false;
            let actualVal = "";

            while ((match = ruleRegex.exec(cleanCss)) !== null) {
              const rawSelectors = match[1];
              const declarations = match[2];
              if (!rawSelectors || !declarations) continue;

              const ruleSelectors = rawSelectors.split(",").map((s) => s.trim().toLowerCase());
              const targetSelector = selector.toLowerCase().trim();

              const isSelectorMatch = ruleSelectors.some(
                (s) =>
                  s === targetSelector ||
                  s.endsWith(" " + targetSelector) ||
                  s.endsWith(">" + targetSelector)
              );

              if (!isSelectorMatch) continue;

              // Require start-of-block, semicolon, or whitespace before property name
              // so `color` NEVER falsely matches `background-color` or `border-color`
              const propRegex = new RegExp(`(?:^|[;\\s])${escapedProperty}\\s*:\\s*([^;!]+)`, "gi");
              let propMatch: RegExpExecArray | null;
              while ((propMatch = propRegex.exec(declarations)) !== null) {
                if (propMatch[1]) {
                  propFound = true;
                  actualVal = propMatch[1].trim();
                  if (expectedValue) {
                    const normActual = actualVal.toLowerCase().replace(/['"]/g, "").trim();
                    const normExpected = expectedValue.replace(/['"]/g, "").trim();
                    if (normActual === normExpected || normActual.includes(normExpected)) {
                      valMatched = true;
                      break;
                    }
                  } else {
                    valMatched = true;
                    break;
                  }
                }
              }
              if (valMatched) break;
            }

            if (!propFound) {
              results.push({
                ...base,
                passed: false,
                message: `Properti CSS \`${property}\` pada selector \`${selector}\` belum ditemukan.`,
              });
            } else if (expectedValue && !valMatched) {
              results.push({
                ...base,
                passed: false,
                message: `Nilai \`${property}\` pada \`${selector}\` adalah "${actualVal}". Yang diharapkan: "${expectedValue}".`,
              });
            } else {
              results.push({ ...base, passed: true });
            }
            break;
          }

          case "AST_VARIABLE_DECLARED": {
            const varName = config.selector ?? "";
            let combinedJs = codeJs;
            const inlineScripts = codeHtml.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
            if (inlineScripts) {
              inlineScripts.forEach((s) => {
                combinedJs += "\n" + s.replace(/<\/?script[^>]*>/gi, "");
              });
            }
            const cleanJs = stripJsCommentsAndStrings(combinedJs);

            const escapedName = varName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const pattern = new RegExp(`\\b(const|let|var)\\s+${escapedName}\\b`);
            const passed = Boolean(varName) && pattern.test(cleanJs);
            results.push({
              ...base,
              passed,
              message: passed ? undefined : `Variabel \`${varName}\` belum dideklarasikan.`,
            });
            break;
          }

          case "AST_FUNCTION_DECLARED": {
            const fnName = config.selector ?? "";
            let combinedJs = codeJs;
            const inlineScripts = codeHtml.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
            if (inlineScripts) {
              inlineScripts.forEach((s) => {
                combinedJs += "\n" + s.replace(/<\/?script[^>]*>/gi, "");
              });
            }
            const cleanJs = stripJsCommentsAndStrings(combinedJs);

            const escapedName = fnName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const patterns = [
              new RegExp(`\\b(?:async\\s+)?function\\s+${escapedName}\\s*\\(`),
              new RegExp(
                `\\b(?:const|let|var)\\s+${escapedName}\\s*=\\s*(?:async\\s+)?(?:function\\b|\\([^)]*\\)\\s*=>|[A-Za-z_$][\\w$]*\\s*=>)`
              ),
            ];
            const passed = Boolean(fnName) && patterns.some((p) => p.test(cleanJs));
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
  } finally {
    dom.window.close();
  }
}
