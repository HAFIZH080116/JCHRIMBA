/**
 * Safe, lightweight markdown renderer for lesson content and instructions.
 * Renders headings, bold, italic, inline code, code fences, lists, and paragraphs.
 * Fully escapes HTML tags within user and code content to prevent injection.
 */

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function parseInline(text: string): string {
  // First escape raw HTML
  let out = escapeHtml(text);

  // Inline code: `code`
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Bold: **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  // Italic: *text* (single asterisk)
  out = out.replace(/(^|[^*])\*([^*]+)\*([^*]|$)/g, "$1<em>$2</em>$3");

  return out;
}

export function renderMarkdown(raw: string): string {
  if (!raw) return "";

  // Normalize line breaks
  const normalized = raw.replace(/\r\n/g, "\n");

  // 1. Extract fenced code blocks first to protect code content from paragraph/inline processing
  const codeBlocks: string[] = [];
  const withPlaceholders = normalized.replace(
    /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g,
    (_, lang, code) => {
      const idx = codeBlocks.length;
      const langClass = lang ? ` class="language-${lang}"` : "";
      const escapedCode = escapeHtml(code.trimEnd());
      codeBlocks.push(`<pre><code${langClass}>${escapedCode}</code></pre>`);
      return `__CODE_BLOCK_${idx}__`;
    }
  );

  // 2. Split content into paragraph/block units by blank lines
  const rawBlocks = withPlaceholders.split(/\n\n+/);
  const renderedBlocks: string[] = [];

  for (const block of rawBlocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    // Check if this is a single code block placeholder
    if (/^__CODE_BLOCK_\d+__$/.test(trimmed)) {
      renderedBlocks.push(trimmed);
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      renderedBlocks.push(`<h3>${parseInline(trimmed.slice(4))}</h3>`);
      continue;
    }
    if (trimmed.startsWith("## ")) {
      renderedBlocks.push(`<h2>${parseInline(trimmed.slice(3))}</h2>`);
      continue;
    }
    if (trimmed.startsWith("# ")) {
      renderedBlocks.push(`<h1>${parseInline(trimmed.slice(2))}</h1>`);
      continue;
    }

    // Lists (unordered)
    const lines = trimmed.split("\n");
    const isList = lines.length > 0 && lines.every((l) => /^\s*[-*]\s+/.test(l));
    if (isList) {
      const items = lines
        .map((l) => `<li>${parseInline(l.replace(/^\s*[-*]\s+/, ""))}</li>`)
        .join("");
      renderedBlocks.push(`<ul>${items}</ul>`);
      continue;
    }

    // Mixed lines: check if block has code block placeholders inside
    if (trimmed.includes("__CODE_BLOCK_")) {
      const subParts = trimmed.split(/(__CODE_BLOCK_\d+__)/);
      for (const part of subParts) {
        if (!part.trim()) continue;
        if (/^__CODE_BLOCK_\d+__$/.test(part.trim())) {
          renderedBlocks.push(part.trim());
        } else {
          renderedBlocks.push(`<p>${parseInline(part.trim()).replace(/\n/g, "<br/>")}</p>`);
        }
      }
      continue;
    }

    // Standard paragraph
    renderedBlocks.push(`<p>${parseInline(trimmed).replace(/\n/g, "<br/>")}</p>`);
  }

  // 3. Restore code block placeholders
  let html = renderedBlocks.join("\n");
  codeBlocks.forEach((codeBlockHtml, idx) => {
    html = html.replace(new RegExp(`__CODE_BLOCK_${idx}__`, "g"), codeBlockHtml);
  });

  return html;
}
