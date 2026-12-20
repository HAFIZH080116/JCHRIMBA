import { describe, it, expect } from "vitest";
import { renderMarkdown } from "./markdown";

describe("renderMarkdown", () => {
  it("renders code blocks without destroying backticks or wrapping lines in <p>", () => {
    const raw = `### 1. External CSS

\`\`\`html
<head>
  <link rel="stylesheet" href="style.css" />
</head>
\`\`\`

### 2. Internal CSS

\`\`\`html
<head>
  <style>
    h1 { color: blue; }
  </style>
</head>
\`\`\``;

    const html = renderMarkdown(raw);

    // Code blocks must be properly wrapped in pre and code with class
    expect(html).toContain('<h3>1. External CSS</h3>');
    expect(html).toContain('<pre><code class="language-html">&lt;head&gt;\n  &lt;link rel=&quot;stylesheet&quot; href=&quot;style.css&quot; /&gt;\n&lt;/head&gt;</code></pre>');
    expect(html).toContain('<h3>2. Internal CSS</h3>');
    expect(html).toContain('<pre><code class="language-html">&lt;head&gt;\n  &lt;style&gt;\n    h1 { color: blue; }\n  &lt;/style&gt;\n&lt;/head&gt;</code></pre>');

    // Must NOT contain broken backticks or pill code tags like ``<code>html</code>
    expect(html).not.toContain("``");
    expect(html).not.toContain("<code>html</code>");
  });

  it("renders inline code, bold, headings, and unordered lists", () => {
    const raw = `## Judul Utama

Paragraf biasa dengan **teks tebal** dan \`kode inline\`.

- Item 1 dengan **tebal**
- Item 2 dengan \`kode\``;

    const html = renderMarkdown(raw);

    expect(html).toContain("<h2>Judul Utama</h2>");
    expect(html).toContain("<p>Paragraf biasa dengan <strong>teks tebal</strong> dan <code>kode inline</code>.</p>");
    expect(html).toContain("<ul><li>Item 1 dengan <strong>tebal</strong></li><li>Item 2 dengan <code>kode</code></li></ul>");
  });

  it("escapes raw HTML tags to prevent XSS injection", () => {
    const raw = `<script>alert('xss')</script>`;
    const html = renderMarkdown(raw);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&#039;xss&#039;)&lt;/script&gt;");
  });

  it("renders GFM tables, blockquotes, and ordered lists safely", () => {
    const raw = `> Gunakan \`<table>\` murni untuk **data tabular**.

| Elemen | Peran |
|--------|-------|
| \`<th>\` | Kepala kolom |
| \`<td>\` | <img src=x onerror=alert(1)> |

Langkah pengerjaan:
1. Buat elemen \`<form>\`
2. Tambahkan tombol **submit**`;

    const html = renderMarkdown(raw);

    expect(html).toContain("<blockquote><p>Gunakan <code>&lt;table&gt;</code> murni untuk <strong>data tabular</strong>.</p></blockquote>");
    expect(html).toContain('<div class="md-table-wrap"><table><thead><tr><th>Elemen</th><th>Peran</th></tr></thead>');
    expect(html).toContain("<td><code>&lt;th&gt;</code></td>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain("<ol><li>Buat elemen <code>&lt;form&gt;</code></li><li>Tambahkan tombol <strong>submit</strong></li></ol>");
  });

  it("renders safe links (https and relative) while neutralizing javascript:/data:/protocol-relative URLs", () => {
    const raw = [
      "Baca [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML) atau [Kamus Kode](/cheatsheet).",
      "Berbahaya: [klik](javascript:alert(1)) dan [evil](//evil.example/x) dan `[a](https://x.com)`.",
    ].join("\n\n");

    const html = renderMarkdown(raw);

    expect(html).toContain(
      '<a href="https://developer.mozilla.org/en-US/docs/Web/HTML" target="_blank" rel="noopener noreferrer">MDN</a>'
    );
    expect(html).toContain('<a href="/cheatsheet">Kamus Kode</a>');
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain('href="//evil.example/x"');
    expect(html).toContain("Berbahaya: klik dan evil dan <code>[a](https://x.com)</code>.");
  });
});
