"use client";

import { useState, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { PreviewPane } from "./PreviewPane";
import { ConsolePanel, type ConsoleMessage } from "./ConsolePanel";

// Dynamic import — CodeMirror is client-only and heavy
const CodeEditor = dynamic(
  () => import("./CodeEditor").then((m) => m.CodeEditor),
  { ssr: false, loading: () => <div className="editor-loading">Memuat editor...</div> }
);

type EditorTab = "html" | "css" | "js";

interface SandboxEditorProps {
  initialHtml?: string;
  initialCss?: string;
  initialJs?: string;
  /** If true, show all 3 tabs; false = HTML only */
  multiFile?: boolean;
  /** Callback when code changes (debounced 600ms) */
  onChange?: (html: string, css: string, js: string) => void;
}

const tabLabels: Record<EditorTab, string> = {
  html: "HTML",
  css: "CSS",
  js: "JS",
};

const tabLangMap: Record<EditorTab, "html" | "css" | "javascript"> = {
  html: "html",
  css: "css",
  js: "javascript",
};

export function SandboxEditor({
  initialHtml = "",
  initialCss = "",
  initialJs = "",
  multiFile = false,
  onChange,
}: SandboxEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>("html");
  const [layout, setLayout] = useState<"split" | "editor" | "preview">("split");
  const [html, setHtml] = useState(initialHtml);
  const [cssCode, setCssCode] = useState(initialCss);
  const [jsCode, setJsCode] = useState(initialJs);
  const [previewHtml, setPreviewHtml] = useState(initialHtml);
  const [previewCss, setPreviewCss] = useState(initialCss);
  const [previewJs, setPreviewJs] = useState(initialJs);
  const [consoleMessages, setConsoleMessages] = useState<ConsoleMessage[]>([]);

  const tabs = multiFile
    ? (["html", "css", "js"] as EditorTab[])
    : (["html"] as EditorTab[]);

  // Debounce preview updates — don't re-render on every keystroke
  useEffect(() => {
    const t = setTimeout(() => {
      setPreviewHtml(html);
      setPreviewCss(cssCode);
      setPreviewJs(jsCode);
      onChange?.(html, cssCode, jsCode);
    }, 600);
    return () => clearTimeout(t);
  }, [html, cssCode, jsCode, onChange]);

  const handleCodeChange = useCallback(
    (val: string) => {
      if (activeTab === "html") setHtml(val);
      else if (activeTab === "css") setCssCode(val);
      else setJsCode(val);
    },
    [activeTab]
  );

  const handleConsoleMessage = useCallback((msg: ConsoleMessage) => {
    setConsoleMessages((prev) => [...prev.slice(-99), msg]);
  }, []);

  const handleClearConsole = useCallback(() => {
    setConsoleMessages([]);
  }, []);

  const currentCode =
    activeTab === "html" ? html : activeTab === "css" ? cssCode : jsCode;

  const showEditor = layout === "split" || layout === "editor";
  const showPreview = layout === "split" || layout === "preview";

  return (
    <div className="sandbox-editor">
      {/* ── Toolbar ─────────────────────────────────────────────── */}
      <div className="sandbox-toolbar">
        <div className="sandbox-tabs" role="tablist" aria-label="Tab editor kode">
          {tabs.map((tab) => (
            <button
              key={tab}
              id={`editor-tab-${tab}`}
              role="tab"
              className={`sandbox-tab${activeTab === tab ? " active" : ""}`}
              onClick={() => setActiveTab(tab)}
              aria-selected={activeTab === tab}
              aria-controls="sandbox-editor-panel"
            >
              {tabLabels[tab]}
            </button>
          ))}
        </div>

        <div className="sandbox-layout-btns">
          {(["editor", "split", "preview"] as const).map((l) => (
            <button
              key={l}
              id={`layout-btn-${l}`}
              className={`sandbox-layout-btn${layout === l ? " active" : ""}`}
              onClick={() => setLayout(l)}
              title={l === "editor" ? "Hanya editor" : l === "split" ? "Split" : "Hanya preview"}
              aria-pressed={layout === l}
            >
              {l === "editor" ? "⌨️" : l === "split" ? "⬛⬜" : "👁️"}
            </button>
          ))}
        </div>
      </div>

      {/* ── Panels ──────────────────────────────────────────────── */}
      <div
        className={`sandbox-panels sandbox-panels-${layout}`}
        id="sandbox-editor-panel"
      >
        {showEditor && (
          <div className="sandbox-editor-panel">
            <CodeEditor
              id="code-editor"
              value={currentCode}
              onChange={handleCodeChange}
              language={tabLangMap[activeTab]}
              minHeight="320px"
              maxHeight="520px"
            />
          </div>
        )}

        {showPreview && (
          <div className="sandbox-preview-panel">
            <div className="sandbox-preview-header">
              <span className="sandbox-preview-dot" />
              <span style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                Preview
              </span>
            </div>
            <div style={{ flex: 1, overflow: "hidden" }}>
              <PreviewPane
                html={previewHtml}
                css={previewCss}
                js={previewJs}
                onConsoleMessage={handleConsoleMessage}
                onResetConsole={handleClearConsole}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Virtual Console Panel ───────────────────────────────── */}
      <ConsolePanel
        messages={consoleMessages}
        onClear={handleClearConsole}
      />
    </div>
  );
}
