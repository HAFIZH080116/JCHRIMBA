"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  CHEATSHEET_ENTRIES,
  filterCheatsheetEntries,
  type CheatsheetCategory,
} from "@/lib/cheatsheet-data";
import { encodePlaygroundSnippet } from "@/lib/playground-codec";
import {
  IconCopy,
  IconCheckCircle,
  IconExternal,
  IconSearch,
  IconBookBlueprint,
} from "@/components/ui/Icons";

const CATEGORY_TABS: Array<{ key: "ALL" | CheatsheetCategory; label: string }> = [
  { key: "ALL", label: "Semua Topik" },
  { key: "HTML", label: "HTML" },
  { key: "CSS", label: "CSS" },
  { key: "JS", label: "JavaScript" },
  { key: "TS_REACT", label: "TypeScript & React" },
  { key: "PYTHON", label: "Python & Algoritma" },
  { key: "GIT", label: "Git & GitHub" },
  { key: "HTTP", label: "HTTP & Aman" },
  { key: "SQL", label: "SQL" },
];

export function CheatsheetBrowser() {
  const [category, setCategory] = useState<"ALL" | CheatsheetCategory>("ALL");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterCheatsheetEntries(CHEATSHEET_ENTRIES, category, query),
    [category, query]
  );

  async function handleCopySyntax(id: string, syntax: string) {
    try {
      await navigator.clipboard.writeText(syntax);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div>
      {/* ── FILTER & SEARCH BAR ───────────────────────────────── */}
      <div className="cheatsheet-controls">
        <div className="cheatsheet-tabs" role="tablist" aria-label="Filter bahasa pemrograman">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.key)}
                className={`sandbox-action-btn${active ? " active" : ""}`}
                style={{ padding: "0.45rem 0.85rem", fontSize: "0.76rem" }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="cheatsheet-search-box">
          <IconSearch size={15} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter sintaks (mis. flex, form, textContent, media)..."
            aria-label="Cari di kamus sintaks"
            className="cheatsheet-search-input"
          />
        </div>
      </div>

      {/* ── RESULTS GRID ──────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
          <p style={{ marginBottom: "0.75rem" }}>
            Tidak ada entri kamus yang cocok dengan kata kunci <strong>&ldquo;{query}&rdquo;</strong>.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setCategory("ALL");
              setQuery("");
            }}
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="cheatsheet-grid">
          {filtered.map((entry) => {
            const labToken = encodePlaygroundSnippet({
              title: `Kamus: ${entry.title}`,
              html: entry.labDemo.html,
              css: entry.labDemo.css,
              js: entry.labDemo.js,
            });
            const labHref = labToken
              ? `/playground?s=${encodeURIComponent(labToken)}`
              : "/playground";

            return (
              <article key={entry.id} className="card cheatsheet-card">
                <div className="cheatsheet-card-top">
                  <span className="track-index">
                    {`${entry.category} // ${entry.topic}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopySyntax(entry.id, entry.syntax)}
                    className="sandbox-action-btn"
                  >
                    {copiedId === entry.id ? (
                      <>
                        <IconCheckCircle size={12} />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <IconCopy size={12} />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>

                <h2 className="cheatsheet-card-title">{entry.title}</h2>
                <p className="cheatsheet-card-desc">{entry.summary}</p>

                <pre className="cheatsheet-code">
                  <code>{entry.syntax}</code>
                </pre>

                <div className="cheatsheet-card-footer">
                  <Link href={entry.lessonHref} className="cheatsheet-lesson-link">
                    <IconBookBlueprint size={13} />
                    <span>Materi: {entry.lessonLabel}</span>
                  </Link>

                  <Link href={labHref} className="btn btn-secondary btn-sm">
                    <span>Coba di Lab</span>
                    <IconExternal size={12} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

