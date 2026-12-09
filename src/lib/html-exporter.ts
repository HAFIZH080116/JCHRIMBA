export interface HtmlExportInput {
  title?: string;
  html: string;
  css: string;
  js: string;
}

/**
 * Bundles user HTML, CSS, and JS into a clean, standalone HTML5 file
 * ready to be downloaded and opened locally in any browser.
 * Safely escapes closing </style...> and </script...> tags and avoids
 * String.prototype.replace `$` token corruption on student code.
 */
export function buildStandaloneHtmlExport({
  title = "Proyek Studio JCHRIMBA",
  html,
  css,
  js,
}: HtmlExportInput): string {
  const safeTitle = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const safeCss = css.replace(/<\/(style)/gi, "<\\/$1").trim();
  const safeJs = js.replace(/<\/(script)/gi, "<\\/$1").trim();

  const hasFullDocument = /<!doctype\s+html/i.test(html) || /<html[\s>]/i.test(html);

  if (hasFullDocument) {
    let output = html;
    if (safeCss) {
      const styleBlock = `\n<style>\n${safeCss}\n</style>\n`;
      if (/<\/head>/i.test(output)) {
        output = output.replace(/<\/head>/i, () => `${styleBlock}</head>`);
      } else {
        output = `${styleBlock}${output}`;
      }
    }
    if (safeJs) {
      const scriptBlock = `\n<script>\n${safeJs}\n</script>\n`;
      if (/<\/body>/i.test(output)) {
        output = output.replace(/<\/body>/i, () => `${scriptBlock}</body>`);
      } else {
        output = `${output}${scriptBlock}`;
      }
    }
    return output;
  }

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
${
  safeCss
    ? `  <style>\n    * { box-sizing: border-box; }\n${safeCss
        .split("\n")
        .map((line) => `    ${line}`)
        .join("\n")}\n  </style>\n`
    : ""
}</head>
<body>
${html.trim()}
${
  safeJs
    ? `  <script>\n${safeJs
        .split("\n")
        .map((line) => `    ${line}`)
        .join("\n")}\n  </script>\n`
    : ""
}</body>
</html>
`;
}
