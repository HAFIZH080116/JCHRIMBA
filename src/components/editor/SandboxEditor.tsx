"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { PreviewPane, type PreviewViewport } from "./PreviewPane";
import { ConsolePanel, type ConsoleMessage } from "./ConsolePanel";
import { buildStandaloneHtmlExport } from "@/lib/html-exporter";
import { showToast } from "@/components/ui/Toast";
import {
  IconPlay,
  IconCopy,
  IconDesktop,
  IconTablet,
  IconMobile,
  IconShieldLock,
  IconDownload,
  IconMaximize,
  IconMinimize,
} from "@/components/ui/Icons";

// Dynamic import — CodeMirror is client-only and heavy
const CodeEditor = dynamic(() => import("./CodeEditor"), {
  ssr: false,
  loading: () => <div className="editor-loading">Memuat mesin editor studio...</div>,
});

export type EditorTab = "html" | "css" | "js";
export type SandboxMode = "HTML" | "CSS" | "JS" | "MULTI";

interface SandboxEditorProps {
  initialHtml?: string;
  initialCss?: string;
  initialJs?: string;
  /** If true, show all 3 tabs; overridden when mode is explicitly provided */
  multiFile?: boolean;
  /** Language mode controlling available tabs and initial active tab */
  mode?: SandboxMode;
  defaultTab?: EditorTab;
  /** Optional title used when exporting standalone .html bundle */
  projectTitle?: string;
  /** Maximum allowed UTF-8 byte size for telemetry display (default 50 KB) */
  maxCodeBytes?: number;
  /** Callback when code changes (debounced 500ms) */
  onChange?: (html: string, css: string, js: string) => void;
}

const tabFileNames: Record<EditorTab, string> = {
  html: "index.html",
  css: "style.css",
  js: "script.js",
};

const tabSpecLabels: Record<EditorTab, string> = {
  html: "HTML",
  css: "CSS",
  js: "JavaScript",
};

const tabLangMap: Record<EditorTab, "html" | "css" | "javascript"> = {
  html: "html",
  css: "css",
  js: "javascript",
};

const FONT_SIZES = [13, 14, 16] as const;

export function resolveTabsForMode(
  mode?: SandboxMode,
  multiFile?: boolean
): { tabs: EditorTab[]; initialTab: EditorTab } {
  const effectiveMode: SandboxMode = mode ?? (multiFile ? "MULTI" : "HTML");
  switch (effectiveMode) {
    case "MULTI":
      return { tabs: ["html", "css", "js"], initialTab: "html" };
    case "JS":
      return { tabs: ["js", "html"], initialTab: "js" };
    case "CSS":
      return { tabs: ["css", "html"], initialTab: "css" };
    case "HTML":
    default:
      return { tabs: ["html"], initialTab: "html" };
  }
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function SandboxEditor({
  initialHtml = "",
  initialCss = "",
  initialJs = "",
  multiFile = false,
  mode,
  defaultTab,
  projectTitle = "Proyek Studio JCHRIMBA",
  maxCodeBytes = 51200,
  onChange,
}: SandboxEditorProps) {
  const { tabs, initialTab } = useMemo(
    () => resolveTabsForMode(mode, multiFile),
    [mode, multiFile]
  );

  const [activeTab, setActiveTab] = useState<EditorTab>(defaultTab ?? initialTab);
  const [layout, setLayout] = useState<"split" | "editor" | "preview">("split");
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const [autoRun, setAutoRun] = useState(true);
  const [runNonce, setRunNonce] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<number>(14);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSecurityInfo, setShowSecurityInfo] = useState(false);

  const [html, setHtml] = useState(initialHtml);
  const [cssCode, setCssCode] = useState(initialCss);
  const [jsCode, setJsCode] = useState(initialJs);

  const [previewHtml, setPreviewHtml] = useState(initialHtml);
  const [previewCss, setPreviewCss] = useState(initialCss);
  const [previewJs, setPreviewJs] = useState(initialJs);
  const [consoleMessages, setConsoleMessages] = useState<ConsoleMessage[]>([]);

  // Escape key exits Zen Fullscreen mode
  useEffect(() => {
    if (!isFullscreen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  // Notify parent onChange (always debounced) & auto-update preview if autoRun is enabled
  useEffect(() => {
    const t = setTimeout(() => {
      onChange?.(html, cssCode, jsCode);
      if (autoRun) {
        setPreviewHtml(html);
        setPreviewCss(cssCode);
        setPreviewJs(jsCode);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [html, cssCode, jsCode, autoRun, onChange]);

  const handleRunNow = useCallback(() => {
    setIsRunning(true);
    setPreviewHtml(html);
    setPreviewCss(cssCode);
    setPreviewJs(jsCode);
    setRunNonce((n) => n + 1);
    onChange?.(html, cssCode, jsCode);
    window.setTimeout(() => setIsRunning(false), 240);
  }, [html, cssCode, jsCode, onChange]);

  const handleCodeChange = useCallback(
    (val: string) => {
      if (activeTab === "html") setHtml(val);
      else if (activeTab === "css") setCssCode(val);
      else setJsCode(val);
    },
    [activeTab]
  );

  const currentCode =
    activeTab === "html" ? html : activeTab === "css" ? cssCode : jsCode;

  const handleCopyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      showToast("Kode disalin ke clipboard.", "info");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in non-secure context
    }
  }, [currentCode]);

  const handleExportHtml = useCallback(() => {
    const bundled = buildStandaloneHtmlExport({
      title: projectTitle,
      html,
      css: cssCode,
      js: jsCode,
    });
    const slugName = projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "jchrimba-studio";
    const blob = new Blob([bundled], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slugName}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast("Berkas .html berhasil diunduh.", "success");
  }, [projectTitle, html, cssCode, jsCode]);

  const cycleFontSize = useCallback(() => {
    setFontSize((curr) => {
      const idx = FONT_SIZES.indexOf(curr as (typeof FONT_SIZES)[number]);
      return FONT_SIZES[(idx + 1) % FONT_SIZES.length] ?? 14;
    });
  }, []);

  const handleConsoleMessage = useCallback((msg: ConsoleMessage) => {
    setConsoleMessages((prev) => [...prev.slice(-99), msg]);
  }, []);

  const handleClearConsole = useCallback(() => {
    setConsoleMessages([]);
  }, []);

  const lineCount = useMemo(
    () => (currentCode.length === 0 ? 1 : currentCode.split("\n").length),
    [currentCode]
  );

  const totalBytes = useMemo(() => {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(html + cssCode + jsCode).length;
    }
    return (html + cssCode + jsCode).length;
  }, [html, cssCode, jsCode]);

  const isNearByteLimit = totalBytes > maxCodeBytes * 0.85;
  const isOverByteLimit = totalBytes > maxCodeBytes;

  const showEditor = layout === "split" || layout === "editor";
  const showPreview = layout === "split" || layout === "preview";

  const hasContentForTab = (tab: EditorTab) => {
    if (tab === "html") return html.trim().length > 0;
    if (tab === "css") return cssCode.trim().length > 0;
    return jsCode.trim().length > 0;
  };

  return (
    <div className={`sandbox-editor${isFullscreen ? " sandbox-fullscreen" : ""}`}>
      {/* ── Workbench Top Toolbar ────────────────────────────────── */}
      <div className="sandbox-toolbar">
        <div className="sandbox-tabs" role="tablist" aria-label="Tab berkas kode">
          {tabs.map((tab) => (
            <button
              key={tab}
              id={`editor-tab-${tab}`}
              type="button"
              role="tab"
              className={`sandbox-tab${activeTab === tab ? " active" : ""}`}
              onClick={() => setActiveTab(tab)}
              aria-selected={activeTab === tab}
              aria-controls="sandbox-editor-panel"
            >
              <span
                className={`sandbox-tab-dot sandbox-tab-dot-${tab}${
                  hasContentForTab(tab) ? " filled" : ""
                }`}
              />
              <span>{tabFileNames[tab]}</span>
            </button>
          ))}
        </div>

        <div className="sandbox-actions">
          <button
            type="button"
            id="sandbox-run-btn"
            className="sandbox-action-btn sandbox-run-btn"
            onClick={handleRunNow}
            disabled={isRunning}
            aria-busy={isRunning}
            title="Jalankan kode sekarang (Ctrl+Enter)"
          >
            {isRunning ? <span className="btn-spinner" aria-hidden="true" /> : <IconPlay size={12} />}
            <span>{isRunning ? "Menjalankan..." : "Jalankan"}</span>
            {!isRunning && <kbd className="sandbox-kbd">Ctrl+↵</kbd>}
          </button>

          <button
            type="button"
            className={`sandbox-action-btn${autoRun ? " active" : ""}`}
            onClick={() => setAutoRun((prev) => !prev)}
            aria-pressed={autoRun}
            title={
              autoRun
                ? "Auto-Run aktif: preview diperbarui otomatis. Klik untuk jeda saat menulis loop."
                : "Auto-Run dijeda: klik Jalankan atau tekan Ctrl+Enter untuk memperbarui preview."
            }
          >
            <span className={`sandbox-autorun-led${autoRun ? " on" : ""}`} />
            <span>{autoRun ? "Auto" : "Manual"}</span>
          </button>

          <button
            type="button"
            className="sandbox-action-btn"
            onClick={cycleFontSize}
            title="Ubah ukuran huruf editor (13px / 14px / 16px)"
          >
            <span>Aa {fontSize}</span>
          </button>

          <button
            type="button"
            className="sandbox-action-btn"
            onClick={handleCopyCode}
            title="Salin kode pada tab aktif"
          >
            <IconCopy size={13} />
            <span>{copied ? "Tersalin" : "Salin"}</span>
          </button>

          <button
            type="button"
            className="sandbox-action-btn"
            onClick={handleExportHtml}
            title="Unduh seluruh proyek (HTML+CSS+JS) sebagai satu berkas .html mandiri"
          >
            <IconDownload size={13} />
            <span>.html</span>
          </button>

          <div className="sandbox-layout-btns" role="group" aria-label="Tata letak panel">
            {(["editor", "split", "preview"] as const).map((l) => (
              <button
                key={l}
                type="button"
                id={`layout-btn-${l}`}
                className={`sandbox-layout-btn${layout === l ? " active" : ""}`}
                onClick={() => setLayout(l)}
                title={
                  l === "editor"
                    ? "Fokus editor kode"
                    : l === "split"
                    ? "Tampilan berdampingan (Split)"
                    : "Fokus kanvas preview"
                }
                aria-pressed={layout === l}
              >
                {l === "editor" ? "Kode" : l === "split" ? "Split" : "Visual"}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`sandbox-action-btn${isFullscreen ? " active" : ""}`}
            onClick={() => setIsFullscreen((v) => !v)}
            aria-pressed={isFullscreen}
            title={isFullscreen ? "Keluar layar penuh (Esc)" : "Mode fokus layar penuh"}
          >
            {isFullscreen ? <IconMinimize size={13} /> : <IconMaximize size={13} />}
          </button>
        </div>
      </div>

      {/* ── Workbench Dual Panels ────────────────────────────────── */}
      <div
        className={`sandbox-panels sandbox-panels-${layout}`}
        id="sandbox-editor-panel"
        style={isFullscreen ? { flex: 1, minHeight: 0 } : undefined}
      >
        {showEditor && (
          <div className="sandbox-editor-panel">
            <CodeEditor
              id="code-editor"
              value={currentCode}
              onChange={handleCodeChange}
              onRunShortcut={handleRunNow}
              language={tabLangMap[activeTab]}
              fontSize={fontSize}
              minHeight={isFullscreen ? "55vh" : "320px"}
              maxHeight={isFullscreen ? "72vh" : "520px"}
            />
          </div>
        )}

        {showPreview && (
          <div className="sandbox-preview-panel">
            <div className="sandbox-preview-header">
              <div className="sandbox-preview-status">
                <span className={`sandbox-preview-dot${autoRun ? "" : " paused"}`} />
                <span className="sandbox-preview-title">
                  {autoRun ? "PRATINJAU LANGSUNG" : "MODE MANUAL"}
                </span>
              </div>

              <div className="sandbox-viewport-btns" role="group" aria-label="Ukuran layar preview">
                {(
                  [
                    { id: "desktop", label: "Penuh", icon: <IconDesktop size={13} /> },
                    { id: "tablet", label: "768px", icon: <IconTablet size={13} /> },
                    { id: "mobile", label: "375px", icon: <IconMobile size={13} /> },
                  ] as const
                ).map((vp) => (
                  <button
                    key={vp.id}
                    type="button"
                    className={`sandbox-vp-btn${viewport === vp.id ? " active" : ""}`}
                    onClick={() => setViewport(vp.id)}
                    aria-pressed={viewport === vp.id}
                    title={`Simulasi layar ${vp.id} (${vp.label})`}
                  >
                    {vp.icon}
                    <span>{vp.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sandbox-preview-canvas">
              <PreviewPane
                html={previewHtml}
                css={previewCss}
                js={previewJs}
                viewport={viewport}
                runNonce={runNonce}
                onConsoleMessage={handleConsoleMessage}
                onResetConsole={handleClearConsole}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Virtual Console Panel ────────────────────────────────── */}
      <ConsolePanel
        messages={consoleMessages}
        onClear={handleClearConsole}
      />

      {/* ── Telemetry & Security Inspector Footer ────────────────── */}
      <div className="sandbox-telemetry-bar">
        <button
          type="button"
          className="sandbox-security-pill"
          onClick={() => setShowSecurityInfo((v) => !v)}
          aria-expanded={showSecurityInfo}
          title="Lihat informasi keamanan ruang uji kode"
        >
          <IconShieldLock size={13} />
          <span>Ruang Uji Aman</span>
          <span className="sandbox-security-sep">·</span>
          <span className="sandbox-security-detail">Tanpa Akses Jaringan</span>
        </button>

        <div className="sandbox-telemetry-metrics">
          <span>{tabSpecLabels[activeTab]}</span>
          <span className="sandbox-security-sep">·</span>
          <span>{lineCount} baris</span>
          <span className="sandbox-security-sep">·</span>
          <span
            className={
              isOverByteLimit
                ? "telemetry-bytes-over"
                : isNearByteLimit
                ? "telemetry-bytes-warn"
                : ""
            }
          >
            {formatByteSize(totalBytes)} / {formatByteSize(maxCodeBytes)}
          </span>
        </div>
      </div>

      {showSecurityInfo && (
        <div className="sandbox-security-drawer" role="region" aria-label="Detail keamanan ruang uji">
          <div>
            <strong>Ruang Terisolasi (iframe sandbox):</strong> Kode Anda berjalan di wadah terpisah
            sehingga tidak dapat mengakses data akun, cookie login, atau halaman utama website.
          </div>
          <div>
            <strong>Tanpa Jaringan Luar &amp; Anti-Macet:</strong> Akses internet keluar dari hasil
            kode diblokir penuh dan perulangan tanpa henti dihentikan otomatis setelah 3,5 detik.
          </div>
        </div>
      )}
    </div>
  );
}
