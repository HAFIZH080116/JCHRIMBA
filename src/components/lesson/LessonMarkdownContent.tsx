"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { encodePlaygroundSnippet } from "@/lib/playground-codec";
import { IconCheckCircle, IconCopy, IconExternal } from "@/components/ui/Icons";
import { showToast } from "@/components/ui/Toast";

interface LessonMarkdownContentProps {
  html: string;
  lessonTitle: string;
}

type ContentSegment =
  | { kind: "html"; html: string }
  | { kind: "code"; lang: string; rawCode: string };

const CODE_FENCE_HTML_REGEX =
  /<pre><code(?:\s+class="language-([a-zA-Z0-9_-]+)")?>([\s\S]*?)<\/code><\/pre>/g;

function decodeEscapedCode(escaped: string): string {
  return escaped
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

function splitMarkdownHtml(renderedHtml: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  let lastIndex = 0;

  for (const match of renderedHtml.matchAll(CODE_FENCE_HTML_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ kind: "html", html: renderedHtml.slice(lastIndex, start) });
    }
    segments.push({
      kind: "code",
      lang: (match[1] ?? "").toLowerCase(),
      rawCode: decodeEscapedCode(match[2] ?? ""),
    });
    lastIndex = start + match[0].length;
  }

  if (lastIndex < renderedHtml.length) {
    segments.push({ kind: "html", html: renderedHtml.slice(lastIndex) });
  }

  return segments;
}

function buildPlaygroundHref(lang: string, code: string, title: string): string | null {
  if (!code.trim()) return null;
  let snippet: { title: string; html: string; css: string; js: string } | null = null;

  if (lang === "html" || lang === "htm") {
    snippet = { title, html: code, css: "", js: "" };
  } else if (lang === "css") {
    snippet = {
      title,
      html: `<div class="box contoh">\n  <h2>Contoh Elemen CSS</h2>\n  <p>Ubah kode CSS di panel sebelah untuk melihat efeknya secara langsung.</p>\n  <button class="tombol">Tombol Contoh</button>\n</div>`,
      css: code,
      js: "",
    };
  } else if (lang === "js" || lang === "javascript") {
    snippet = {
      title,
      html: `<div id="app">Buka tab Konsol untuk melihat hasil console.log().</div>`,
      css: "",
      js: code,
    };
  }

  if (!snippet) return null;
  const token = encodePlaygroundSnippet(snippet);
  return token ? `/playground?s=${encodeURIComponent(token)}` : null;
}

function LessonCodeBlock({
  lang,
  rawCode,
  lessonTitle,
}: {
  lang: string;
  rawCode: string;
  lessonTitle: string;
}) {
  const [copied, setCopied] = useState(false);

  const playgroundHref = useMemo(
    () => buildPlaygroundHref(lang, rawCode, lessonTitle),
    [lang, rawCode, lessonTitle]
  );

  const displayLang =
    lang === "javascript"
      ? "JS"
      : lang
        ? lang.toUpperCase()
        : "KODE";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      showToast("Kode berhasil disalin!", "success");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Gagal menyalin kode dari browser.", "error");
    }
  }

  return (
    <div className="lesson-code-block">
      <div className="lesson-code-toolbar">
        <span className="lesson-code-lang">{displayLang}</span>
        <div className="lesson-code-actions">
          <button
            type="button"
            onClick={handleCopy}
            className="lesson-code-btn"
            aria-label={`Salin contoh kode ${displayLang}`}
          >
            {copied ? <IconCheckCircle size={13} /> : <IconCopy size={13} />}
            <span>{copied ? "Tersalin" : "Salin Kode"}</span>
          </button>

          {playgroundHref && (
            <Link
              href={playgroundHref}
              className="lesson-code-btn lesson-code-btn-accent"
            >
              <span>Coba di Playground</span>
              <IconExternal size={12} />
            </Link>
          )}
        </div>
      </div>
      <pre>
        <code className={lang ? `language-${lang}` : undefined}>{rawCode}</code>
      </pre>
    </div>
  );
}

export function LessonMarkdownContent({
  html,
  lessonTitle,
}: LessonMarkdownContentProps) {
  const segments = useMemo(() => splitMarkdownHtml(html), [html]);

  return (
    <div className="lesson-content">
      {segments.map((seg, idx) =>
        seg.kind === "html" ? (
          <div
            key={`md-html-${idx}`}
            dangerouslySetInnerHTML={{ __html: seg.html }}
          />
        ) : (
          <LessonCodeBlock
            key={`md-code-${idx}`}
            lang={seg.lang}
            rawCode={seg.rawCode}
            lessonTitle={lessonTitle}
          />
        )
      )}
    </div>
  );
}
