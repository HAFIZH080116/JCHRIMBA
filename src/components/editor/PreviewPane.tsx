"use client";

import { useEffect, useRef, useState, useCallback, memo } from "react";
import type { ConsoleMessage } from "./ConsolePanel";
import { IconReset, IconShieldLock } from "@/components/ui/Icons";

export type PreviewViewport = "desktop" | "tablet" | "mobile";

interface PreviewPaneProps {
  html: string;
  css: string;
  js: string;
  viewport?: PreviewViewport;
  runNonce?: number;
  onConsoleMessage?: (msg: ConsoleMessage) => void;
  onResetConsole?: () => void;
}

/**
 * Isolated preview sandbox using a sandboxed iframe.
 * Conforms to OWASP Top 10:2025 and JCHRIMBA Security Policy:
 * - sandbox="allow-scripts": executes JS inside iframe only
 * - NO allow-same-origin: iframe has opaque ("null") origin (cannot access parent cookies, storage, or DOM)
 * - Strict CSP blocks network (connect-src 'none'), forms (form-action 'none'), frames, and base-uri hijacking
 * - Escapes </style...> and </script...> breakouts
 * - Installs console/error/heartbeat bridge in a dedicated <head> <script> so SyntaxErrors in user JS
 *   and inline <script> blocks in HTML are reliably captured in ConsolePanel
 */
export function buildSrcDoc(htmlCode: string, cssCode: string, jsCode: string): string {
  const safeCss = cssCode.replace(/<\/(style)/gi, "<\\/$1");
  const safeJs = jsCode.replace(/<\/(script)/gi, "<\\/$1");

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https: blob:; media-src data: https: blob:; connect-src 'none'; font-src data: https:; script-src 'unsafe-inline'; form-action 'none'; frame-src 'none'; object-src 'none'; base-uri 'none';"/>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #111111; }
${safeCss}
</style>
<script>
(function() {
  var MAX_ARG_LEN = 4096;
  function clampStr(str) {
    return str.length > MAX_ARG_LEN ? str.slice(0, MAX_ARG_LEN) + "… [dipotong]" : str;
  }

  function serialize(arg) {
    if (arg === null) return "null";
    if (arg === undefined) return "undefined";
    if (arg instanceof Error) {
      return clampStr(arg.name + ": " + arg.message);
    }
    if (typeof arg === "object") {
      try { return clampStr(JSON.stringify(arg)); } catch(_) { return clampStr(String(arg)); }
    }
    return clampStr(String(arg));
  }

  function postLog(level, args) {
    try {
      var list = Array.prototype.slice.call(args, 0, 25);
      window.parent.postMessage({
        type: "jchrimba:console",
        level: level,
        args: list.map(serialize),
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

  window.addEventListener("unhandledrejection", function(ev) {
    var reason = ev && ev.reason;
    var msg = reason instanceof Error ? reason.message : String(reason);
    postLog("error", ["Unhandled Promise Rejection: " + msg]);
  });

  // Immediate + periodic 500ms heartbeat for infinite-loop / freeze detection
  try { window.parent.postMessage({ type: "jchrimba:heartbeat" }, "*"); } catch (_) {}
  setInterval(function() {
    try {
      window.parent.postMessage({ type: "jchrimba:heartbeat" }, "*");
    } catch (_) {}
  }, 500);
})();
</script>
</head>
<body>
${htmlCode}
<script>
${safeJs}
</script>
</body>
</html>`;
}

const VIEWPORT_WIDTHS: Record<PreviewViewport, string> = {
  desktop: "100%",
  tablet: "768px",
  mobile: "375px",
};

export const PreviewPane = memo(function PreviewPane({
  html,
  css,
  js,
  viewport = "desktop",
  runNonce = 0,
  onConsoleMessage,
  onResetConsole,
}: PreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFrozen, setIsFrozen] = useState(false);
  const [manualReloadKey, setManualReloadKey] = useState(0);
  const lastHeartbeatRef = useRef<number>(Date.now());

  const reloadIframe = useCallback(() => {
    setIsFrozen(false);
    lastHeartbeatRef.current = Date.now();
    setManualReloadKey((prev) => prev + 1);
  }, []);

  // Re-render srcdoc and reset freeze state when code or runNonce changes
  useEffect(() => {
    onResetConsole?.();
    setIsFrozen(false);
    lastHeartbeatRef.current = Date.now();
  }, [html, css, js, runNonce, manualReloadKey, onResetConsole]);

  // Listen for secure postMessage events from opaque-origin sandboxed iframe
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // Security Check 1: Opaque origin verification ("null" in browsers, "" in jsdom)
      if (event.origin !== "null" && event.origin !== "") {
        return;
      }

      // Security Check 2: Must originate strictly from our sandboxed iframe window
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }

      // Security Check 3: Payload size limit (50 KB max)
      try {
        if (JSON.stringify(event.data).length > 50000) return;
      } catch {
        return;
      }

      const data = event.data;
      if (!data || typeof data !== "object") return;

      if (data.type === "jchrimba:heartbeat") {
        lastHeartbeatRef.current = Date.now();
        return;
      }

      if (data.type === "jchrimba:console" && Array.isArray(data.args)) {
        const level = ["log", "warn", "error", "info"].includes(data.level)
          ? data.level
          : "log";

        onConsoleMessage?.({
          id: Math.random().toString(36).slice(2) + Date.now(),
          level,
          args: data.args.slice(0, 25).map(String),
          timestamp: new Date(),
        });
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onConsoleMessage]);

  // Heartbeat watchdog — checks both JS tab and inline <script> / event handlers in HTML
  useEffect(() => {
    const hasExecutableCode =
      js.trim().length > 0 ||
      /<script\b/i.test(html) ||
      /\bon[a-z]+\s*=/i.test(html);

    if (!hasExecutableCode || isFrozen) return;

    lastHeartbeatRef.current = Date.now();

    const timer = setInterval(() => {
      const elapsed = Date.now() - lastHeartbeatRef.current;
      if (elapsed > 3500) {
        setIsFrozen(true);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [html, js, isFrozen, runNonce, manualReloadKey]);

  const srcDoc = buildSrcDoc(html, css, js);
  const frameKey = `${runNonce}-${manualReloadKey}`;
  const targetWidth = VIEWPORT_WIDTHS[viewport];

  return (
    <div className="preview-stage">
      {isFrozen ? (
        <div className="preview-freeze-guard" role="alert">
          <div className="preview-freeze-badge">
            <IconShieldLock size={18} />
            <span>PELINDUNG ANTI-MACET AKTIF</span>
          </div>
          <strong className="preview-freeze-title">
            Eksekusi Dihentikan — Perulangan Tanpa Henti Terdeteksi
          </strong>
          <p className="preview-freeze-desc">
            Kode berjalan terlalu lama (lebih dari 3,5 detik) sehingga dihentikan otomatis agar
            browser Anda tidak macet. Periksa kembali perulangan di kode Anda lalu muat ulang
            pratinjau.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={reloadIframe}
          >
            <IconReset size={14} />
            <span>Muat Ulang Pratinjau</span>
          </button>
        </div>
      ) : (
        <div
          className={`preview-viewport-frame preview-viewport-${viewport}`}
          style={{ width: targetWidth, maxWidth: "100%" }}
        >
          <iframe
            key={frameKey}
            ref={iframeRef}
            srcDoc={srcDoc}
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
            aria-label="Preview hasil kode HTML/CSS/JS terisolasi"
          />
        </div>
      )}
    </div>
  );
});
