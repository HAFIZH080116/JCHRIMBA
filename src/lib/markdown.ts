/**
 * Safe, lightweight markdown renderer for lesson content and instructions.
 * Renders headings, bold, italic, inline code, code fences, unordered/ordered lists,
 * blockquotes, horizontal rules, GFM tables, and paragraphs.
 * Fully escapes HTML tags within user and code content to prevent XSS injection.
 */

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function isSafeMarkdownHref(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#")) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  return /^https?:\/\/[^\s"'<>]+$/i.test(trimmed);
}

function parseInline(text: string): string {
  // First escape raw HTML
  let out = escapeHtml(text);

  // Protect inline code spans before processing links/bold/italic so `[a](b)` inside backticks stays literal
  const inlineCodes: string[] = [];
  out = out.replace(/`([^`]+)`/g, (_, code: string) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${code}</code>`);
    return `__INLINE_CODE_${idx}__`;
  });

  // Safe links: [label](url) — allow only https://, http://, relative /path (not //), or #anchor
  // Supports one level of balanced parentheses in URLs (e.g. wikipedia links or rejecting javascript:alert(1) cleanly)
  out = out.replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (_, label: string, rawUrl: string) => {
    if (!isSafeMarkdownHref(rawUrl)) {
      return label;
    }
    const isExternal = /^https?:\/\//i.test(rawUrl);
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${rawUrl}"${attrs}>${label}</a>`;
  });

  // Bold: **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  // Italic: *text* (single asterisk)
  out = out.replace(/(^|[^*])\*([^*]+)\*([^*]|$)/g, "$1<em>$2</em>$3");

  // Restore inline code spans
  inlineCodes.forEach((snippet, idx) => {
    out = out.replace(`__INLINE_CODE_${idx}__`, () => snippet);
  });

  return out;
}

function splitTableCells(row: string): string[] {
  let clean = row.trim();
  if (clean.startsWith("|")) clean = clean.slice(1);
  if (clean.endsWith("|")) clean = clean.slice(0, -1);
  return clean.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
}

function renderSingleBlock(trimmed: string): string {
  // Check if this is a single code block placeholder
  if (/^__CODE_BLOCK_\d+__$/.test(trimmed)) {
    return trimmed;
  }

  // Horizontal rule
  if (/^(?:---|\*\*\*|___)$/.test(trimmed)) {
    return "<hr/>";
  }

  // Headings (single-line)
  if (!trimmed.includes("\n")) {
    if (trimmed.startsWith("### ")) {
      return `<h3>${parseInline(trimmed.slice(4))}</h3>`;
    }
    if (trimmed.startsWith("## ")) {
      return `<h2>${parseInline(trimmed.slice(3))}</h2>`;
    }
    if (trimmed.startsWith("# ")) {
      return `<h1>${parseInline(trimmed.slice(2))}</h1>`;
    }
  }

  const lines = trimmed.split("\n");

  // Blockquote (> ...)
  if (lines.length > 0 && lines.every((l) => /^\s*>\s?/.test(l))) {
    const inner = lines
      .map((l) => parseInline(l.replace(/^\s*>\s?/, "").trim()))
      .join("<br/>");
    return `<blockquote><p>${inner}</p></blockquote>`;
  }

  // GFM Table (header row + separator row + optional body rows)
  if (
    lines.length >= 2 &&
    (lines[0]?.includes("|") ?? false) &&
    isTableSeparator(lines[1] ?? "")
  ) {
    const headers = splitTableCells(lines[0] ?? "");
    const thead = `<thead><tr>${headers
      .map((h) => `<th>${parseInline(h)}</th>`)
      .join("")}</tr></thead>`;
    const bodyRows = lines.slice(2).filter((l) => l.trim().includes("|"));
    const tbody =
      bodyRows.length > 0
        ? `<tbody>${bodyRows
            .map((row) => {
              const cells = splitTableCells(row);
              return `<tr>${headers
                .map((_, idx) => `<td>${parseInline(cells[idx] ?? "")}</td>`)
                .join("")}</tr>`;
            })
            .join("")}</tbody>`
        : "";
    return `<div class="md-table-wrap"><table>${thead}${tbody}</table></div>`;
  }

  // Unordered lists (- or *)
  const isUnorderedList = lines.length > 0 && lines.every((l) => /^\s*[-*]\s+/.test(l));
  if (isUnorderedList) {
    const items = lines
      .map((l) => `<li>${parseInline(l.replace(/^\s*[-*]\s+/, ""))}</li>`)
      .join("");
    return `<ul>${items}</ul>`;
  }

  // Ordered lists (1. 2. 3.)
  const isOrderedList = lines.length > 0 && lines.every((l) => /^\s*\d+\.\s+/.test(l));
  if (isOrderedList) {
    const items = lines
      .map((l) => `<li>${parseInline(l.replace(/^\s*\d+\.\s+/, ""))}</li>`)
      .join("");
    return `<ol>${items}</ol>`;
  }

  // Mixed paragraph + trailing list (e.g. "Pastikan:\n- Item 1\n- Item 2" or "Langkah:\n1. Satu")
  const firstListIdx = lines.findIndex((l) => /^\s*(?:[-*]|\d+\.)\s+/.test(l));
  if (firstListIdx > 0) {
    const intro = lines.slice(0, firstListIdx).join("\n").trim();
    const rest = lines.slice(firstListIdx).join("\n").trim();
    return `${renderSingleBlock(intro)}\n${renderSingleBlock(rest)}`;
  }

  // Mixed lines containing code block placeholders
  if (trimmed.includes("__CODE_BLOCK_")) {
    const subParts = trimmed.split(/(__CODE_BLOCK_\d+__)/);
    const out: string[] = [];
    for (const part of subParts) {
      if (!part.trim()) continue;
      if (/^__CODE_BLOCK_\d+__$/.test(part.trim())) {
        out.push(part.trim());
      } else {
        out.push(renderSingleBlock(part.trim()));
      }
    }
    return out.join("\n");
  }

  // Standard paragraph
  return `<p>${parseInline(trimmed).replace(/\n/g, "<br/>")}</p>`;
}

export function renderMarkdown(raw: string): string {
  if (!raw) return "";

  // Normalize line breaks
  const normalized = raw.replace(/\r\n/g, "\n");

  // 1. Extract fenced code blocks first to protect code content from paragraph/inline processing
  const codeBlocks: string[] = [];
  const withPlaceholders = normalized.replace(
    /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g,
    (_, lang: string, code: string) => {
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
    renderedBlocks.push(renderSingleBlock(trimmed));
  }

  // 3. Restore code block placeholders
  let html = renderedBlocks.join("\n");
  codeBlocks.forEach((codeBlockHtml, idx) => {
    html = html.replace(new RegExp(`__CODE_BLOCK_${idx}__`, "g"), () => codeBlockHtml);
  });

  return html;
}
