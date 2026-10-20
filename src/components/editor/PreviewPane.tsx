"use client";

import { useEffect, useRef, memo } from "react";

interface PreviewPaneProps {
  html: string;
  css: string;
  js: string;
}

/**
 * Isolated preview sandbox using a sandboxed iframe.
 * CSP in next.config.ts already restricts framing globally.
 * This iframe uses `sandbox` attribute to confine user code:
 * - allow-scripts: needed to run user JS
 * - NO allow-same-origin: prevents sandbox escape
 * - NO allow-forms, allow-popups, allow-top-navigation
 */
function buildSrcDoc(htmlCode: string, cssCode: string, jsCode: string): string {
  // Sanitize: strip </script> in JS to prevent breaking out of script tag
  const safeJs = jsCode.replace(/<\/script>/gi, "<\\/script>");

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; font-family: system-ui, sans-serif; background: #fff; color: #111; }
${cssCode}
</style>
</head>
<body>
${htmlCode}
<script>
// Capture console.log and send to parent for display
(function(){
  const _log = console.log.bind(console);
  const _err = console.error.bind(console);
  console.log = function(...args){
    _log(...args);
    try { window.parent.postMessage({ type: 'console', level: 'log', args: args.map(String) }, '*'); } catch(_) {}
  };
  console.error = function(...args){
    _err(...args);
    try { window.parent.postMessage({ type: 'console', level: 'error', args: args.map(String) }, '*'); } catch(_) {}
  };
  window.onerror = function(msg, _src, line, col){
    try { window.parent.postMessage({ type: 'console', level: 'error', args: ['Line ' + line + ':' + col + ' — ' + msg] }, '*'); } catch(_) {}
    return true;
  };
})();
try {
${safeJs}
} catch(e) {
  console.error(e.message);
}
</script>
</body>
</html>`;
}

export const PreviewPane = memo(function PreviewPane({
  html,
  css,
  js,
}: PreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    // Use srcdoc — safer than blobURL, works without allow-same-origin
    iframe.srcdoc = buildSrcDoc(html, css, js);
  }, [html, css, js]);

  return (
    <iframe
      ref={iframeRef}
      title="Preview hasil kode"
      id="preview-iframe"
      sandbox="allow-scripts"
      style={{
        width: "100%",
        height: "100%",
        border: "none",
        background: "#ffffff",
        display: "block",
      }}
      aria-label="Preview hasil kode HTML/CSS/JS"
    />
  );
});
