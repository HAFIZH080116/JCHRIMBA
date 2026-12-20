import { describe, it, expect } from "vitest";
import {
  analyzeJsDeclarations,
  checkJsFunctionDeclared,
  checkJsVariableDeclared,
} from "./js-ast-check";

describe("Acorn JS AST Analyzer (src/lib/js-ast-check.ts)", () => {
  it("detects variables declared via object/array destructuring, defaults, and rest elements", () => {
    const code = `
      const { nama, peran: role = "pelajar", ...meta } = user;
      let [pertama, , ketiga = 3, ...sisa] = daftar;
    `;
    const result = analyzeJsDeclarations(code);
    expect(result.syntaxError).toBeNull();
    expect(result.variables.has("nama")).toBe(true);
    expect(result.variables.has("role")).toBe(true);
    expect(result.variables.has("peran")).toBe(false);
    expect(result.variables.has("meta")).toBe(true);
    expect(result.variables.has("pertama")).toBe(true);
    expect(result.variables.has("ketiga")).toBe(true);
    expect(result.variables.has("sisa")).toBe(true);
  });

  it("handles regex literals with //, nested template literals, and ignores comments/strings", () => {
    const code = `
      const polaUrl = /https?:\\/\\//g;
      const salam = \`Halo \${\`dunia \${1 + 1}\`}\`;
      // const palsu = 1;
      /* function janganLolos() {} */
      console.log("const jugaPalsu = 2; const fnPalsu = () => {};");
      const kirim = async (x) => x;
      function hitung() { return 42; }
    `;
    const result = analyzeJsDeclarations(code);
    expect(result.syntaxError).toBeNull();
    expect(result.variables.has("polaUrl")).toBe(true);
    expect(result.variables.has("salam")).toBe(true);
    expect(result.variables.has("palsu")).toBe(false);
    expect(result.variables.has("jugaPalsu")).toBe(false);
    expect(result.functions.has("kirim")).toBe(true);
    expect(result.functions.has("hitung")).toBe(true);
    expect(result.functions.has("janganLolos")).toBe(false);
    expect(result.functions.has("fnPalsu")).toBe(false);
  });

  it("ignores external script tags and never executes user code", () => {
    const html = `
      <script src="https://evil.example/a.js">const dariSrc = 1;</script>
      <script>globalThis.__astExecuted = true; const aman = "ok";</script>
    `;
    expect(checkJsVariableDeclared("dariSrc", html, "").passed).toBe(false);
    expect(checkJsVariableDeclared("aman", html, "").passed).toBe(true);
    expect((globalThis as unknown as { __astExecuted?: boolean }).__astExecuted).toBeUndefined();
  });

  it("reports clear Indonesian syntax error messages instead of silently passing or crashing", () => {
    const broken = `const sapa = (nama => { return nama;`;
    const res = checkJsFunctionDeclared("sapa", "", broken);
    expect(res.passed).toBe(false);
    expect(res.message).toContain("Kesalahan sintaks JavaScript");
  });
});
