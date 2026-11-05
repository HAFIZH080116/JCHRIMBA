"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { IconDownload, IconSearch } from "@/components/ui/Icons";
import { buildStandaloneHtmlExport } from "@/lib/html-exporter";

export interface SubmissionArchiveItem {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  exerciseType: string;
  lessonSlug: string;
  lessonTitle: string;
  courseSlug: string;
  courseTitle: string;
  score: number;
  passed: boolean;
  testsPassed: number;
  testsTotal: number;
  hintsUsed: number;
  codeHtml: string;
  codeCss: string;
  codeJs: string;
  submittedAtFormatted: string;
}

interface SubmissionsLedgerProps {
  submissions: SubmissionArchiveItem[];
}

type StatusFilter = "ALL" | "PASSED" | "FAILED";

export function SubmissionsLedger({ submissions }: SubmissionsLedgerProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [courseFilter, setCourseFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const courseOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of submissions) {
      if (!map.has(s.courseSlug)) {
        map.set(s.courseSlug, s.courseTitle);
      }
    }
    return Array.from(map.entries()).map(([slug, title]) => ({ slug, title }));
  }, [submissions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions.filter((sub) => {
      if (statusFilter === "PASSED" && !sub.passed) return false;
      if (statusFilter === "FAILED" && sub.passed) return false;
      if (courseFilter !== "ALL" && sub.courseSlug !== courseFilter) return false;
      if (!q) return true;
      return (
        sub.exerciseTitle.toLowerCase().includes(q) ||
        sub.lessonTitle.toLowerCase().includes(q) ||
        sub.courseTitle.toLowerCase().includes(q)
      );
    });
  }, [submissions, statusFilter, courseFilter, query]);

  const handleExportPortfolioJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: "JCHRIMBA Studio",
      totalSubmissions: filtered.length,
      passedSubmissions: filtered.filter((s) => s.passed).length,
      items: filtered,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jchrimba-portofolio-submissions.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadStandaloneHtml = (sub: SubmissionArchiveItem) => {
    const doc = buildStandaloneHtmlExport({
      title: `${sub.exerciseTitle} — ${sub.courseTitle}`,
      html: sub.codeHtml,
      css: sub.codeCss,
      js: sub.codeJs,
    });
    const blob = new Blob([doc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sub.lessonSlug}-submission.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (submissions.length === 0) {
    return (
      <div className="card" style={{ padding: "2.75rem 1.75rem", textAlign: "center" }}>
        <h2 style={{ fontSize: "1.15rem", marginBottom: "0.4rem" }}>
          Arsip Submission Masih Kosong
        </h2>
        <p style={{ maxWidth: "480px", margin: "0 auto 1.25rem", fontSize: "0.9rem" }}>
          Setiap kali kamu memverifikasi kode di Workbench Latihan, hasil pemeriksaan server beserta
          salinan kodemu akan diarsipkan secara otomatis di halaman ini.
        </p>
        <Link href="/courses" className="btn btn-primary btn-sm">
          Mulai Tantangan Pertama →
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* ── FILTER TOOLBAR ─────────────────────────────────────── */}
      <div className="cheatsheet-controls" style={{ marginBottom: "1.25rem" }}>
        <div className="cheatsheet-tabs" role="group" aria-label="Filter status kelulusan">
          {(
            [
              { key: "ALL", label: `Semua (${submissions.length})` },
              {
                key: "PASSED",
                label: `Lulus (${submissions.filter((s) => s.passed).length})`,
              },
              {
                key: "FAILED",
                label: `Revisi (${submissions.filter((s) => !s.passed).length})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`sandbox-action-btn${statusFilter === item.key ? " active" : ""}`}
              style={{ padding: "0.42rem 0.8rem", fontSize: "0.75rem" }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", flex: "1 1 320px", justifyContent: "flex-end" }}>
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter berdasarkan jalur kursus"
            className="form-input"
            style={{ width: "auto", minWidth: "180px", padding: "0.45rem 0.75rem", fontSize: "0.82rem" }}
          >
            <option value="ALL">Semua Jalur Kursus</option>
            {courseOptions.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>

          <div className="cheatsheet-search-box" style={{ minWidth: "220px" }}>
            <IconSearch size={14} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama latihan..."
              aria-label="Cari di arsip submission"
              className="cheatsheet-search-input"
            />
          </div>

          <button
            type="button"
            onClick={handleExportPortfolioJson}
            className="btn btn-secondary btn-sm"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            title="Unduh arsip portofolio submission dalam format JSON"
          >
            <IconDownload size={13} />
            <span>Unduh Portofolio (.json)</span>
          </button>
        </div>
      </div>

      {/* ── SUBMISSION ROWS ────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "2.25rem 1.5rem" }}>
          <p style={{ marginBottom: "0.75rem" }}>
            Tidak ada catatan submission yang sesuai dengan filter aktif.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setStatusFilter("ALL");
              setCourseFilter("ALL");
              setQuery("");
            }}
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {filtered.map((sub) => {
            const isExpanded = expandedId === sub.id;
            const hasCode = Boolean(
              sub.codeHtml.trim() || sub.codeCss.trim() || sub.codeJs.trim()
            );

            return (
              <div key={sub.id} className="card" style={{ padding: "1rem 1.25rem" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.85rem",
                      minWidth: "240px",
                      flex: 1,
                    }}
                  >
                    <Badge variant={sub.passed ? "success" : "warning"}>
                      {sub.passed ? "LULUS" : "REVISI"}
                    </Badge>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                        {sub.exerciseTitle}
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.72rem",
                          color: "var(--color-text-muted)",
                          marginTop: "0.15rem",
                        }}
                      >
                        {sub.courseTitle.toUpperCase()} / {sub.lessonTitle} · MODE{" "}
                        {sub.exerciseType}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "1.15rem",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.76rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <span>
                      SKOR{" "}
                      <strong
                        style={{
                          color: sub.passed ? "var(--color-jade)" : "var(--color-amber)",
                        }}
                      >
                        {sub.score}%
                      </strong>
                    </span>
                    <span>
                      TES{" "}
                      <strong>
                        {sub.testsPassed}/{sub.testsTotal}
                      </strong>
                    </span>
                    <span style={{ color: "var(--color-text-muted)" }}>
                      PETUNJUK {sub.hintsUsed}
                    </span>
                    <span style={{ color: "var(--color-text-muted)" }}>
                      {sub.submittedAtFormatted}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    {hasCode && (
                      <>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                          className="sandbox-action-btn"
                        >
                          {isExpanded ? "Tutup Kode" : "Lihat Kode"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadStandaloneHtml(sub)}
                          className="sandbox-action-btn"
                          title="Unduh salinan jawaban sebagai berkas HTML mandiri"
                        >
                          Unduh .html
                        </button>
                      </>
                    )}
                    <Link
                      href={`/exercise/${sub.exerciseId}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Workbench →
                    </Link>
                  </div>
                </div>

                {isExpanded && hasCode && (
                  <div className="submission-code-inspector">
                    {sub.codeHtml.trim() && (
                      <div className="submission-code-block">
                        <span className="submission-code-label">index.html</span>
                        <pre className="cheatsheet-code">
                          <code>{sub.codeHtml}</code>
                        </pre>
                      </div>
                    )}
                    {sub.codeCss.trim() && (
                      <div className="submission-code-block">
                        <span className="submission-code-label">style.css</span>
                        <pre className="cheatsheet-code">
                          <code>{sub.codeCss}</code>
                        </pre>
                      </div>
                    )}
                    {sub.codeJs.trim() && (
                      <div className="submission-code-block">
                        <span className="submission-code-label">script.js</span>
                        <pre className="cheatsheet-code">
                          <code>{sub.codeJs}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

