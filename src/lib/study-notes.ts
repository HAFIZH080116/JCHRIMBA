export interface StudyNoteEntry {
  lessonSlug: string;
  courseSlug: string;
  lessonTitle: string;
  courseTitle: string;
  bookmarked: boolean;
  note: string;
  updatedAt: string;
}

export const STUDY_NOTES_STORAGE_KEY = "jchrimba:study-notes:v1";
export const MAX_STUDY_NOTE_CHARS = 2000;
export const MAX_STUDY_NOTE_ENTRIES = 100;

function sanitizeShortText(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "").trim().slice(0, maxLen);
}

function sanitizeNoteBody(val: unknown): string {
  if (typeof val !== "string") return "";
  return val
    .replace(/\r\n/g, "\n")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "")
    .slice(0, MAX_STUDY_NOTE_CHARS);
}

/**
 * Pure parser for a raw JSON string of study notes (safe to combine with useSyncExternalStore).
 */
export function parseStudyNotesJson(raw: string | null | undefined): StudyNoteEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid: StudyNoteEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const lessonSlug = sanitizeShortText(obj.lessonSlug, 100);
      const courseSlug = sanitizeShortText(obj.courseSlug, 100);
      if (!lessonSlug || !courseSlug) continue;

      const lessonTitle = sanitizeShortText(obj.lessonTitle, 140) || lessonSlug;
      const courseTitle = sanitizeShortText(obj.courseTitle, 140) || courseSlug;
      const bookmarked = Boolean(obj.bookmarked);
      const note = sanitizeNoteBody(obj.note);
      if (!bookmarked && note.trim().length === 0) continue;

      const updatedAt =
        typeof obj.updatedAt === "string" && !Number.isNaN(Date.parse(obj.updatedAt))
          ? obj.updatedAt
          : new Date(0).toISOString();

      valid.push({
        lessonSlug,
        courseSlug,
        lessonTitle,
        courseTitle,
        bookmarked,
        note,
        updatedAt,
      });
    }

    valid.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    return valid.slice(0, MAX_STUDY_NOTE_ENTRIES);
  } catch {
    return [];
  }
}

/**
 * Safely reads and validates all saved lesson bookmarks & personal notes from localStorage.
 */
export function readAllStudyNotes(): StudyNoteEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return parseStudyNotesJson(localStorage.getItem(STUDY_NOTES_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function getLessonStudyNote(lessonSlug: string): {
  bookmarked: boolean;
  note: string;
  updatedAt: string | null;
} {
  const found = readAllStudyNotes().find((e) => e.lessonSlug === lessonSlug);
  if (!found) {
    return { bookmarked: false, note: "", updatedAt: null };
  }
  return {
    bookmarked: found.bookmarked,
    note: found.note,
    updatedAt: found.updatedAt,
  };
}

/**
 * Upserts or deletes (if both unbookmarked and empty note) a lesson's study note in localStorage.
 */
export function upsertLessonStudyNote(input: {
  lessonSlug: string;
  courseSlug: string;
  lessonTitle: string;
  courseTitle: string;
  bookmarked: boolean;
  note: string;
}): StudyNoteEntry[] {
  if (typeof window === "undefined") return [];

  const existing = readAllStudyNotes().filter((e) => e.lessonSlug !== input.lessonSlug);
  const cleanNote = sanitizeNoteBody(input.note);
  const shouldKeep = input.bookmarked || cleanNote.trim().length > 0;

  const nextList = shouldKeep
    ? [
        {
          lessonSlug: sanitizeShortText(input.lessonSlug, 100),
          courseSlug: sanitizeShortText(input.courseSlug, 100),
          lessonTitle: sanitizeShortText(input.lessonTitle, 140) || input.lessonSlug,
          courseTitle: sanitizeShortText(input.courseTitle, 140) || input.courseSlug,
          bookmarked: Boolean(input.bookmarked),
          note: cleanNote,
          updatedAt: new Date().toISOString(),
        },
        ...existing,
      ].slice(0, MAX_STUDY_NOTE_ENTRIES)
    : existing;

  try {
    if (nextList.length === 0) {
      localStorage.removeItem(STUDY_NOTES_STORAGE_KEY);
    } else {
      localStorage.setItem(STUDY_NOTES_STORAGE_KEY, JSON.stringify(nextList));
    }
    window.dispatchEvent(new Event("jchrimba:notes-updated"));
  } catch {
    // Ignore storage quota errors
  }

  return nextList;
}

/**
 * Formats all saved bookmarks and study notes into a clean Markdown document for `.md` download.
 */
export function exportStudyNotesToMarkdown(
  entries: StudyNoteEntry[],
  origin: string = ""
): string {
  const lines: string[] = [
    "# Buku Catatan Belajar — JCHRIMBA Studio",
    "",
    `Diekspor pada: ${new Date().toISOString().slice(0, 10)} · Total entri: ${entries.length}`,
    "",
    "---",
    "",
  ];

  if (entries.length === 0) {
    lines.push("_Belum ada pelajaran yang ditandai atau catatan pribadi yang tersimpan._");
    return lines.join("\n");
  }

  const byCourse = new Map<string, StudyNoteEntry[]>();
  for (const entry of entries) {
    const group = byCourse.get(entry.courseTitle) ?? [];
    group.push(entry);
    byCourse.set(entry.courseTitle, group);
  }

  for (const [courseTitle, items] of byCourse.entries()) {
    lines.push(`## ${courseTitle}`);
    lines.push("");

    for (const item of items) {
      const tag = item.bookmarked ? " [DITANDAI]" : "";
      const pathUrl = `${origin}/learn/${item.courseSlug}/${item.lessonSlug}`;
      lines.push(`### ${item.lessonTitle}${tag}`);
      lines.push(`- Rujukan: ${pathUrl}`);
      if (item.note.trim().length > 0) {
        lines.push("");
        lines.push(item.note.trim());
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}
