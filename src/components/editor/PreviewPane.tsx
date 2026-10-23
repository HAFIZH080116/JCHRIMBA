"use client";

import { useEffect, useRef, useState, useCallback, memo } from "react";
import type { ConsoleMessage } from "./ConsolePanel";

interface PreviewPaneProps {
  html: string;
  css: string;
  js: string;
  onConsoleMessage?: (msg: ConsoleMessage) => void;
  onResetConsole?: () => void;
}

/**
 * Isolated preview sandbox using a sandboxed iframe.
 * Conforms to OWASP and JCHRIMBA Security Policy:
 * - sandbox="allow-scripts": executes JS inside iframe only
 * - NO allow-same-origin: iframe has null/opaque origin (cannot access parent cookies, storage, or DOM)
 * - CSP restricts network access (connect-src 'none') to prevent data exfiltration
 * - postMessage communication strictly validated by source and size
 */
function buildSrcDoc(htmlCode: string, cssCode: string, jsCode: string): string {
  // Sanitize: strip </script> to prevent closing tag injection
  const safeJs = jsCode.replace(/<\/script>/gi, "<\\/script>");

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https: blob:; media-src data: https: blob:; connect-src 'none'; font-src data: https:; script-src 'unsafe-inline';"/>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #111111; }
${cssCode}
</style>
</head>
<body>
${htmlCode}
<script>
(function() {
  function serialize(arg) {
    if (arg === null) return "null";
    if (arg === undefined) return "undefined";
    if (typeof arg === "object") {
      try { return JSON.stringify(arg); } catch(_) { return String(arg); }
    }
    return String(arg);
  }

  function postLog(level, args) {
    try {
      window.parent.postMessage({
        type: "jchrimba:console",
        level: level,
        args: Array.from(args).map(serialize),
      }, "*");
    } catch (_) {}
  }

  var origLog = console.log;
  var origWarn = console.warn;
  var origErr = console.error;
  var origInfo = console.info;

  console.log = function() {
    origLog.apply(console, arguments);
    postLog("log", arguments);
  };
  console.warn = function() {
    origWarn.apply(console, arguments);
    postLog("warn", arguments);
  };
  console.error = function() {
    origErr.apply(console, arguments);
    postLog("error", arguments);
  };
  console.info = function() {
    origInfo.apply(console, arguments);
    postLog("info", arguments);
  };

  window.onerror = function(msg, _src, line, col) {
    postLog("error", ["Baris " + line + ":" + col + " — " + msg]);
    return true;
  };

  // Heartbeat signal every 500ms for infinite-loop / freeze detection
  setInterval(function() {
    try {
      window.parent.postMessage({ type: "jchrimba:heartbeat" }, "*");
    } catch (_) {}
  }, 500);
})();

try {
${safeJs}
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
}
</script>
</body>
</html>`;
}

export const PreviewPane = memo(function PreviewPane({
  html,
  css,
  js,
  onConsoleMessage,
  onResetConsole,
}: PreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFrozen, setIsFrozen] = useState(false);
  const [key, setKey] = useState(0);
  const lastHeartbeatRef = useRef<number>(Date.now());

  // Reload iframe when reset or unfreeze
  const reloadIframe = useCallback(() => {
    setIsFrozen(false);
    lastHeartbeatRef.current = Date.now();
    setKey((prev) => prev + 1);
  }, []);

  // Update srcdoc and reset freeze state on code change
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    onResetConsole?.();
    setIsFrozen(false);
    lastHeartbeatRef.current = Date.now();
    iframe.srcdoc = buildSrcDoc(html, css, js);
  }, [html, css, js, onResetConsole, key]);

  // Listen for secure postMessage events from iframe
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // Security Check 1: Must originate from our iframe window
      if (event.source !== iframeRef.current?.contentWindow) {
        return;
      }

      // Security Check 2: Payload size limit (50 KB max)
      try {
        if (JSON.stringify(event.data).length > 50000) return;
      } catch {
        return;
      }

      const data = event.data;
      if (!data || typeof data !== "object") return;

      // Handle Heartbeat
      if (data.type === "jchrimba:heartbeat") {
        lastHeartbeatRef.current = Date.now();
        return;
      }

      // Handle Console Output
      if (data.type === "jchrimba:console" && Array.isArray(data.args)) {
        const level = ["log", "warn", "error", "info"].includes(data.level)
          ? data.level
          : "log";

        onConsoleMessage?.({
          id: Math.random().toString(36).slice(2) + Date.now(),
          level,
          args: data.args.map(String),
          timestamp: new Date(),
        });
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onConsoleMessage]);

  // Heartbeat watchdog (detects infinite loops / frozen UI thread)
  useEffect(() => {
    const hasJs = js.trim().length > 0;
    if (!hasJs) return;

    const timer = setInterval(() => {
      const elapsed = Date.now() - lastHeartbeatRef.current;
      // If no heartbeat for > 3.5s after running JS, flag freeze
      if (elapsed > 3500 && !isFrozen) {
        setIsFrozen(true);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [js, isFrozen]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {isFrozen && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "hsl(222 16% 12% / 0.95)",
            backdropFilter: "blur(6px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.5rem",
            textAlign: "center",
            zIndex: 10,
            color: "var(--color-text-primary)",
          }}
          role="alert"
        >
          <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>⚠️</div>
          <strong style={{ fontSize: "1rem", color: "hsl(0 84% 60%)" }}>
            Loop Tak Terbatas Terdeteksi!
          </strong>
          <p
            style={{
              fontSize: "0.875rem",
              color: "var(--color-text-secondary)",
              maxWidth: "360px",
              margin: "0.5rem 0 1rem",
            }}
          >
            Skrip JavaScript Anda membekukan halaman preview (tidak merespons selama lebih dari 3 detik).
            Editor preview dihentikan demi menjaga keamanan browser.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={reloadIframe}
          >
            Muat Ulang Preview
          </button>
        </div>
      )}

      <iframe
        key={key}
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
    </div>
  );
});
