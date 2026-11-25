"use client";

import { useState, useMemo, useSyncExternalStore } from "react";
import { IconBookmark, IconBookBlueprint, IconCheckCircle } from "@/components/ui/Icons";
import { showToast } from "@/components/ui/Toast";
import {
  MAX_STUDY_NOTE_CHARS,
  STUDY_NOTES_STORAGE_KEY,
  parseStudyNotesJson,
  upsertLessonStudyNote,
} from "@/lib/study-notes";

interface LessonNotebookProps {
  lessonSlug: string;
  courseSlug: string;
  lessonTitle: string;
  courseTitle: string;
}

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

export function LessonNotebook({
  lessonSlug,
  courseSlug,
  lessonTitle,
  courseTitle,
}: LessonNotebookProps) {
  const rawJson = useSyncExternalStore(
    subscribeNotes,
    getNotesRawSnapshot,
    getServerNotesSnapshot
  );

  const savedEntry = useMemo(
    () => parseStudyNotesJson(rawJson).find((e) => e.lessonSlug === lessonSlug) ?? null,
    [rawJson, lessonSlug]
  );

  const isBookmarked = savedEntry?.bookmarked ?? false;
  const savedNote = savedEntry?.note ?? "";

  const [isOpen, setIsOpen] = useState(false);
  const [draftOverride, setDraftOverride] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const currentNote = draftOverride !== null ? draftOverride : savedNote;
  const effectiveOpen = isOpen || savedNote.trim().length > 0;

  function handleToggleBookmark() {
    const nextState = !isBookmarked;
    upsertLessonStudyNote({
      lessonSlug,
      courseSlug,
      lessonTitle,
      courseTitle,
      bookmarked: nextState,
      note: currentNote,
    });
    showToast(
      nextState ? "Materi disimpan ke bookmark." : "Bookmark materi dihapus.",
      "info"
    );
  }

  function handleSaveNote() {
    upsertLessonStudyNote({
      lessonSlug,
      courseSlug,
      lessonTitle,
      courseTitle,
      bookmarked: isBookmarked,
      note: currentNote,
    });
    setDraftOverride(null);
    setJustSaved(true);
    showToast("Catatan belajar berhasil disimpan.", "success");
    setTimeout(() => setJustSaved(false), 1800);
  }

  function handleClearNote() {
    setDraftOverride("");
    upsertLessonStudyNote({
      lessonSlug,
      courseSlug,
      lessonTitle,
      courseTitle,
      bookmarked: isBookmarked,
      note: "",
    });
    setDraftOverride(null);
    setIsOpen(false);
    showToast("Catatan belajar dibersihkan.", "info");
  }

  return (
    <section className="lesson-notebook" aria-label="Bookmark dan catatan belajar pribadi">
      <div className="lesson-notebook-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <span style={{ color: "var(--color-accent)", display: "inline-flex" }}>
            <IconBookBlueprint size={16} />
          </span>
          <div>
            <span className="studio-eyebrow">CATATAN BELAJAR PRIBADI</span>
            <div style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--color-text-primary)" }}>
              Bookmark &amp; Ringkasan Pribadi
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleToggleBookmark}
            className={`sandbox-action-btn${isBookmarked ? " active" : ""}`}
            aria-pressed={isBookmarked}
          >
            <IconBookmark size={13} filled={isBookmarked} />
            <span>{isBookmarked ? "Tersimpan di Bookmark" : "Tandai Materi"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="sandbox-action-btn"
          >
            <span>{effectiveOpen ? "Sembunyikan Catatan" : "+ Tulis Catatan"}</span>
          </button>
        </div>
      </div>

      {effectiveOpen && (
        <div className="lesson-notebook-body">
          <textarea
            value={currentNote}
            onChange={(e) => setDraftOverride(e.target.value.slice(0, MAX_STUDY_NOTE_CHARS))}
            rows={4}
            maxLength={MAX_STUDY_NOTE_CHARS}
            placeholder="Catat poin penting, rumus CSS, atau pengingat pribadi untuk pelajaran ini..."
            className="lesson-notebook-textarea"
            aria-label={`Catatan pribadi untuk ${lessonTitle}`}
          />

          <div className="lesson-notebook-footer">
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                color: "var(--color-text-muted)",
              }}
            >
              {currentNote.length}/{MAX_STUDY_NOTE_CHARS} KARAKTER · TERSIMPAN DI BROWSER
            </span>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {savedNote.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearNote}
                  className="btn btn-ghost btn-sm"
                >
                  Bersihkan
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveNote}
                className="btn btn-primary btn-sm"
              >
                {justSaved ? (
                  <>
                    <IconCheckCircle size={13} />
                    <span>Catatan Tersimpan</span>
                  </>
                ) : (
                  <span>Simpan Catatan</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
