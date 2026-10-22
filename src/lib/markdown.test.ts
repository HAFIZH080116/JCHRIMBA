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
});
