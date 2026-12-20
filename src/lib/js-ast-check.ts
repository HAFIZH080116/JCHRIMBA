import * as acorn from "acorn";

type AstNode = {
  type: string;
  [key: string]: unknown;
};

export interface JsDeclarationAnalysis {
  variables: Set<string>;
  functions: Set<string>;
  syntaxError: string | null;
}

/**
 * Extracts executable JS from the JS editor tab plus inline `<script>` blocks
 * inside the HTML tab (skipping external `<script src="...">` tags).
 */
export function extractCombinedJs(htmlCode: string = "", jsCode: string = ""): string {
  const parts: string[] = [];
  if (jsCode.trim()) parts.push(jsCode);

  if (htmlCode) {
    const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    for (const match of htmlCode.matchAll(scriptRegex)) {
      const attrs = match[1] ?? "";
      const body = match[2] ?? "";
      if (/\bsrc\s*=/i.test(attrs)) continue;
      if (body.trim()) parts.push(body);
    }
  }

  return parts.join("\n;\n");
}

function collectPatternIdentifiers(pattern: unknown, target: Set<string>): void {
  if (!pattern || typeof pattern !== "object") return;
  const node = pattern as AstNode;

  switch (node.type) {
    case "Identifier": {
      if (typeof node.name === "string") target.add(node.name);
      break;
    }
    case "ObjectPattern": {
      const props = Array.isArray(node.properties) ? node.properties : [];
      for (const prop of props) {
        if (!prop || typeof prop !== "object") continue;
        const p = prop as AstNode;
        if (p.type === "Property") {
          collectPatternIdentifiers(p.value, target);
        } else if (p.type === "RestElement") {
          collectPatternIdentifiers(p.argument, target);
        }
      }
      break;
    }
    case "ArrayPattern": {
      const elems = Array.isArray(node.elements) ? node.elements : [];
      for (const el of elems) {
        collectPatternIdentifiers(el, target);
      }
      break;
    }
    case "AssignmentPattern": {
      collectPatternIdentifiers(node.left, target);
      break;
    }
    case "RestElement": {
      collectPatternIdentifiers(node.argument, target);
      break;
    }
    default:
      break;
  }
}

function isFunctionInit(init: unknown): boolean {
  if (!init || typeof init !== "object") return false;
  const node = init as AstNode;
  return node.type === "FunctionExpression" || node.type === "ArrowFunctionExpression";
}

function walkAst(
  value: unknown,
  variables: Set<string>,
  functions: Set<string>,
  visited: WeakSet<object>
): void {
  if (!value || typeof value !== "object") return;
  if (visited.has(value)) return;
  visited.add(value);

  if (Array.isArray(value)) {
    for (const item of value) {
      walkAst(item, variables, functions, visited);
    }
    return;
  }

  const node = value as AstNode;
  if (typeof node.type === "string") {
    if (node.type === "VariableDeclarator") {
      collectPatternIdentifiers(node.id, variables);
      const id = node.id as AstNode | undefined;
      if (id?.type === "Identifier" && typeof id.name === "string" && isFunctionInit(node.init)) {
        functions.add(id.name);
      }
    } else if (node.type === "FunctionDeclaration") {
      const id = node.id as AstNode | undefined;
      if (id?.type === "Identifier" && typeof id.name === "string") {
        functions.add(id.name);
      }
    }
  }

  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "start" || key === "end") continue;
    const child = node[key];
    if (child && typeof child === "object") {
      walkAst(child, variables, functions, visited);
    }
  }
}

function formatSyntaxError(err: unknown): string {
  const e = err as { message?: string; loc?: { line: number; column: number } };
  const loc = e?.loc ? ` (baris ${e.loc.line}:${e.loc.column + 1})` : "";
  const msg = typeof e?.message === "string" ? e.message : "Sintaks tidak valid";
  return `Kesalahan sintaks JavaScript${loc}: ${msg}`;
}

/**
 * Parses JavaScript into an ESTree AST via Acorn (never executes code) and
 * extracts all declared variable and function identifiers accurately.
 */
export function analyzeJsDeclarations(source: string): JsDeclarationAnalysis {
  const variables = new Set<string>();
  const functions = new Set<string>();

  if (!source.trim()) {
    return { variables, functions, syntaxError: null };
  }

  let ast: acorn.Program | null = null;
  let lastError: unknown = null;

  for (const sourceType of ["module", "script"] as const) {
    try {
      ast = acorn.parse(source, {
        ecmaVersion: "latest",
        sourceType,
        locations: true,
      });
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!ast) {
    return {
      variables,
      functions,
      syntaxError: formatSyntaxError(lastError),
    };
  }

  walkAst(ast, variables, functions, new WeakSet<object>());
  return { variables, functions, syntaxError: null };
}

export function checkJsVariableDeclared(
  varName: string,
  htmlCode: string = "",
  jsCode: string = ""
): { passed: boolean; message?: string } {
  if (!varName) {
    return { passed: false, message: "Nama variabel uji belum dikonfigurasi." };
  }
  const combined = extractCombinedJs(htmlCode, jsCode);
  const analysis = analyzeJsDeclarations(combined);
  if (analysis.syntaxError) {
    return { passed: false, message: analysis.syntaxError };
  }
  const passed = analysis.variables.has(varName);
  return {
    passed,
    message: passed ? undefined : `Variabel \`${varName}\` belum dideklarasikan.`,
  };
}

export function checkJsFunctionDeclared(
  fnName: string,
  htmlCode: string = "",
  jsCode: string = ""
): { passed: boolean; message?: string } {
  if (!fnName) {
    return { passed: false, message: "Nama fungsi uji belum dikonfigurasi." };
  }
  const combined = extractCombinedJs(htmlCode, jsCode);
  const analysis = analyzeJsDeclarations(combined);
  if (analysis.syntaxError) {
    return { passed: false, message: analysis.syntaxError };
  }
  const passed = analysis.functions.has(fnName);
  return {
    passed,
    message: passed ? undefined : `Fungsi \`${fnName}\` belum dideklarasikan.`,
  };
}
