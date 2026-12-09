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

function parseHtml(htmlCode: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(htmlCode, "text/html");
}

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

      case "CSS_PROPERTY": {
        const selector = config.selector ?? "";
        const property = (config.property ?? config.attribute ?? "").toLowerCase().trim();
        const expectedValue = config.value ? String(config.value).toLowerCase().trim() : null;

        if (!selector || !property) {
          return {
            ...base,
            passed: false,
            message: "Konfigurasi CSS test tidak lengkap (memerlukan selector dan property)",
          };
        }

        let combinedCss = _cssCode;
        const styleMatches = htmlCode.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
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
            (s) => s === targetSelector || s.endsWith(" " + targetSelector) || s.endsWith(">" + targetSelector)
          );

          if (!isSelectorMatch) continue;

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
          return {
            ...base,
            passed: false,
            message: `Properti CSS \`${property}\` pada selector \`${selector}\` belum ditemukan.`,
          };
        } else if (expectedValue && !valMatched) {
          return {
            ...base,
            passed: false,
            message: `Nilai \`${property}\` pada \`${selector}\` adalah "${actualVal}". Yang diharapkan: "${expectedValue}".`,
          };
        } else {
          return { ...base, passed: true };
        }
      }

      case "AST_VARIABLE_DECLARED": {
        const varName = config.selector ?? "";
        let combinedJs = _jsCode;
        const inlineScripts = htmlCode.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
        if (inlineScripts) {
          inlineScripts.forEach((s) => {
            combinedJs += "\n" + s.replace(/<\/?script[^>]*>/gi, "");
          });
        }
        const cleanJs = stripJsCommentsAndStrings(combinedJs);
        const escapedName = varName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const pattern = new RegExp(`\\b(const|let|var)\\s+${escapedName}\\b`);
        const passed = Boolean(varName) && pattern.test(cleanJs);
        return {
          ...base,
          passed,
          message: passed ? undefined : `Variabel \`${varName}\` belum dideklarasikan.`,
        };
      }

      case "AST_FUNCTION_DECLARED": {
        const fnName = config.selector ?? "";
        let combinedJs = _jsCode;
        const inlineScripts = htmlCode.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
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

export function runAllTests(
  tests: ExerciseTest[],
  htmlCode: string,
  cssCode: string,
  jsCode: string
): TestResult[] {
  return [...tests]
    .sort((a, b) => a.order - b.order)
    .map((test) => runTest(test, htmlCode, cssCode, jsCode));
}

export function calculateScore(results: TestResult[]): number {
  if (results.length === 0) return 0;
  const passed = results.filter((r) => r.passed).length;
  return Math.round((passed / results.length) * 100);
}
