"use client";

import { useState, useMemo } from "react";
import { SandboxEditor, type SandboxMode } from "@/components/editor/SandboxEditor";
import { IconPlay, IconCopy, IconTerminal } from "@/components/ui/Icons";

interface LessonPlaygroundProps {
  codeExample: string;
  courseSlug: string;
}

function parseCodeForPlayground(
  rawCode: string,
  courseSlug: string
): {
  mode: SandboxMode;
  html: string;
  css: string;
  js: string;
} {
  const trimmed = rawCode.trim();
  const looksLikeHtml = /<[a-z!][\s\S]*>/i.test(trimmed);

  if (courseSlug.includes("javascript") && !looksLikeHtml) {
    return {
      mode: "JS",
      html: `<div style="font-family: system-ui, sans-serif; color: #334155; font-size: 14px;">Buka panel <strong>Konsol</strong> di bawah untuk melihat hasil <code>console.log()</code>.</div>`,
      css: "",
      js: rawCode,
    };
  }

  if (courseSlug.includes("css") && !looksLikeHtml) {
    return {
      mode: "MULTI",
      html: `<div class="demo-box">\n  <h1>Eksperimen CSS</h1>\n  <p>Ubah kode di style.css untuk melihat efeknya.</p>\n</div>`,
      css: rawCode,
      js: "",
    };
  }

  if (courseSlug.includes("css") || /<style\b/i.test(trimmed)) {
    return {
      mode: "MULTI",
      html: rawCode,
      css: "",
      js: "",
    };
  }

  return {
    mode: "MULTI",
    html: rawCode,
    css: "",
    js: "",
  };
}

export function LessonPlayground({ codeExample, courseSlug }: LessonPlaygroundProps) {
  const [isLive, setIsLive] = useState(false);
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(
    () => parseCodeForPlayground(codeExample, courseSlug),
    [codeExample, courseSlug]
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(codeExample);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  }

  return (
    <section className="lesson-playground" aria-label="Contoh kode dan studio eksperimen">
      <div className="lesson-playground-header">
        <div className="lesson-playground-title">
          <IconTerminal size={16} />
          <span>CONTOH KODE &amp; LABORATORIUM LIVE</span>
        </div>

        <div className="lesson-playground-actions">
          {!isLive && (
            <button
              type="button"
              className="sandbox-action-btn"
              onClick={handleCopy}
            >
              <IconCopy size={13} />
              <span>{copied ? "Tersalin" : "Salin"}</span>
            </button>
          )}
          <button
            type="button"
            className={`sandbox-action-btn ${isLive ? "active" : "sandbox-run-btn"}`}
            onClick={() => setIsLive((v) => !v)}
          >
            <IconPlay size={12} />
            <span>{isLive ? "Tutup Studio Live" : "Jalankan di Studio Live"}</span>
          </button>
        </div>
      </div>

      {isLive ? (
        <div className="lesson-playground-live">
          <SandboxEditor
            initialHtml={parsed.html}
            initialCss={parsed.css}
            initialJs={parsed.js}
            mode={parsed.mode}
            multiFile={parsed.mode === "MULTI"}
          />
        </div>
      ) : (
        <pre className="lesson-playground-pre">
          <code>{codeExample}</code>
        </pre>
      )}
    </section>
  );
}

