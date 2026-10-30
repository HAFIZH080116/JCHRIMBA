"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { IconBookmark, IconDownload } from "@/components/ui/Icons";
import {
  STUDY_NOTES_STORAGE_KEY,
  exportStudyNotesToMarkdown,
  parseStudyNotesJson,
} from "@/lib/study-notes";

function subscribeNotes(callback: () => void) {
  window.addEventListener("jchrimba:notes-updated", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("jchrimba:notes-updated", callback);
    window.removeEventListener("storage", callback);
  };
}

function getNotesRawSnapshot(): string {
  try {
    return localStorage.getItem(STUDY_NOTES_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerNotesSnapshot(): string {
  return "";
}

export function SavedNotesPanel() {
  const rawJson = useSyncExternalStore(
    subscribeNotes,
    getNotesRawSnapshot,
    getServerNotesSnapshot
  );

  const entries = useMemo(() => parseStudyNotesJson(rawJson), [rawJson]);

  function handleDownloadMarkdown() {
    const md = exportStudyNotesToMarkdown(entries, window.location.origin);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "catatan-belajar-jchrimba.md";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section style={{ marginBottom: "3rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
          marginBottom: "1.1rem",
        }}
      >
        <div>
          <span className="studio-eyebrow">ARSIP STUDI PRIBADI // BROWSER</span>
          <h2 style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
            Bookmark &amp; Catatan Pelajaran ({entries.length})
          </h2>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="btn btn-secondary btn-sm"
          >
            <IconDownload size={14} />
            <span>Unduh Ringkasan (.md)</span>
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="card" style={{ padding: "1.65rem 1.5rem" }}>
          <p style={{ fontSize: "0.9rem", margin: 0 }}>
            Belum ada materi yang ditandai atau diberi catatan pribadi. Gunakan tombol{" "}
            <strong>Tandai Materi</strong> atau <strong>+ Tulis Catatan</strong> saat membaca
            pelajaran untuk menyimpannya di sini.
          </p>
        </div>
      ) : (
        <div className="saved-notes-grid">
          {entries.map((entry) => (
            <div key={entry.lessonSlug} className="card saved-note-card">
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                    marginBottom: "0.35rem",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.68rem",
                      color: "var(--color-accent)",
                    }}
                  >
                    {entry.courseTitle.toUpperCase()}
                  </span>
                  {entry.bookmarked && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.25rem",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.66rem",
                        color: "var(--color-jade)",
                      }}
                    >
                      <IconBookmark size={12} filled />
                      <span>BOOKMARK</span>
                    </span>
                  )}
                </div>

                <h3 style={{ fontSize: "1rem", marginBottom: "0.45rem" }}>{entry.lessonTitle}</h3>

                {entry.note.trim().length > 0 && (
                  <p className="saved-note-excerpt">{entry.note}</p>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem" }}>
                <Link
                  href={`/learn/${entry.courseSlug}/${entry.lessonSlug}`}
                  className="btn btn-secondary btn-sm"
                >
                  Buka Materi →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
