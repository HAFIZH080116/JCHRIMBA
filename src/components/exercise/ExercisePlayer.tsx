"use client";

import { useState, useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { SandboxEditor, type SandboxMode } from "@/components/editor/SandboxEditor";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { showToast } from "@/components/ui/Toast";
import {
  IconCheckCircle,
  IconBookBlueprint,
  IconReset,
} from "@/components/ui/Icons";
import {
  runAllTests,
  calculateScore,
  type ExerciseTest,
  type TestResult,
} from "@/lib/exercise-runner";
import { renderMarkdown } from "@/lib/markdown";
import { splitCodeIntoTabs } from "@/lib/playground-codec";
import { AiMentorChat } from "@/components/lesson/AiMentorChat";

export interface ExerciseTestSummary {
  id: string;
  slug: string;
  description: string;
  order?: number;
  checkType?: ExerciseTest["checkType"];
  checkConfig?: Record<string, unknown>;
}

export interface ExerciseBreadcrumbContext {
  courseSlug: string;
  courseTitle: string;
  lessonSlug: string;
  lessonTitle: string;
}

export interface PreviousAttemptSummary {
  id: string;
  score: number;
  passed: boolean;
  submittedAt: string;
  codeHtml: string;
  codeCss: string;
  codeJs: string;
}

export interface NextLessonTarget {
  courseSlug: string;
  slug: string;
  title: string;
}

export interface ExercisePlayerProps {
  exerciseId: string;
  title: string;
  instructions: string;
  starterCode: string;
  tests: ExerciseTestSummary[];
  hints?: string[];
  solution?: string | null;
  multiFile?: boolean;
  exerciseType?: SandboxMode;
  maxCodeBytes?: number;
  previousAttempts?: PreviousAttemptSummary[];
  nextLesson?: NextLessonTarget | null;
  breadcrumb?: ExerciseBreadcrumbContext;
}

const DRAFT_STORAGE_PREFIX = "jchrimba:draft:exercise:";

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export function getStarterSlots(
  starterCode: string,
  mode: SandboxMode
): { html: string; css: string; js: string } {
  if (mode === "JS") {
    return { html: "", css: "", js: starterCode };
  }
  if (mode === "CSS") {
    return { html: "", css: starterCode, js: "" };
  }
  if (
    mode === "MULTI" &&
    !/<!doctype\s+html/i.test(starterCode) &&
    /<(style|script)[\s>]/i.test(starterCode)
  ) {
    return splitCodeIntoTabs(starterCode);
  }
  return { html: starterCode, css: "", js: "" };
}

function getInitialDraft(
  exerciseId: string,
  starterCode: string,
  mode: SandboxMode,
  latestAttempt: PreviousAttemptSummary | undefined,
  allowStorage: boolean
) {
  const base = getStarterSlots(starterCode, mode);
  if (allowStorage && typeof window !== "undefined" && exerciseId) {
    try {
      const saved = localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${exerciseId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        const html = typeof parsed.html === "string" ? parsed.html : base.html;
        const css = typeof parsed.css === "string" ? parsed.css : base.css;
        const js = typeof parsed.js === "string" ? parsed.js : base.js;

        const isModified =
          html !== base.html || css !== base.css || js !== base.js;

        if (isModified) {
          return { html, css, js, restored: true };
        }
      }
    } catch {
      // LocalStorage unavailable / private browsing
    }
  }

  // Fallback to user's latest server submission if available
  if (latestAttempt) {
    const hasAttemptCode =
      latestAttempt.codeHtml || latestAttempt.codeCss || latestAttempt.codeJs;
    if (hasAttemptCode) {
      return {
        html: latestAttempt.codeHtml,
        css: latestAttempt.codeCss,
        js: latestAttempt.codeJs,
        restored: false,
      };
    }
  }

  return { ...base, restored: false };
}

export function ExercisePlayer(props: ExercisePlayerProps) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );

  return (
    <ExercisePlayerWorkbench
      key={isHydrated ? "client" : "server"}
      allowStorage={isHydrated}
      {...props}
    />
  );
}

interface ExercisePlayerWorkbenchProps extends ExercisePlayerProps {
  allowStorage: boolean;
}

function ExercisePlayerWorkbench({
  exerciseId,
  title,
  instructions,
  starterCode,
  tests,
  hints = [],
  solution = null,
  multiFile = false,
  exerciseType,
  maxCodeBytes = 10240,
  previousAttempts = [],
  nextLesson = null,
  breadcrumb,
  allowStorage,
}: ExercisePlayerWorkbenchProps) {
  const effectiveMode: SandboxMode =
    exerciseType ?? (multiFile ? "MULTI" : "HTML");

  const [initialDraft] = useState(() =>
    getInitialDraft(
      exerciseId,
      starterCode,
      effectiveMode,
      previousAttempts[0],
      allowStorage
    )
  );
  const [htmlCode, setHtmlCode] = useState(initialDraft.html);
  const [cssCode, setCssCode] = useState(initialDraft.css);
  const [jsCode, setJsCode] = useState(initialDraft.js);
  const [results, setResults] = useState<TestResult[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [lessonCompleted, setLessonCompleted] = useState(false);

  // Draft lokal & Reset
  const [editorKey, setEditorKey] = useState(0);
  const [isDraftRestored, setIsDraftRestored] = useState(initialDraft.restored);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const hasNotifiedDraftSave = useRef(false);

  // Petunjuk bertingkat, Pembahasan, & Riwayat Submission
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [unlockedSolution, setUnlockedSolution] = useState<string | null>(solution);
  const [attemptsHistory, setAttemptsHistory] = useState<PreviousAttemptSummary[]>(previousAttempts);
  const [showHistory, setShowHistory] = useState(false);

  // Auto-tutup konfirmasi reset setelah 5 detik jika tidak jadi diklik
  useEffect(() => {
    if (!confirmingReset) return;
    const t = window.setTimeout(() => setConfirmingReset(false), 5000);
    return () => window.clearTimeout(t);
  }, [confirmingReset]);

  // ── Draft auto-save on code change (debounced 1000ms) ─────
  useEffect(() => {
    if (!allowStorage || typeof window === "undefined" || !exerciseId) return;
    const base = getStarterSlots(starterCode, effectiveMode);
    if (
      htmlCode === base.html &&
      cssCode === base.css &&
      jsCode === base.js
    ) {
      return;
    }

    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          `${DRAFT_STORAGE_PREFIX}${exerciseId}`,
          JSON.stringify({
            html: htmlCode,
            css: cssCode,
            js: jsCode,
            savedAt: new Date().toISOString(),
          })
        );
        setIsDraftRestored(true);
        if (!hasNotifiedDraftSave.current) {
          hasNotifiedDraftSave.current = true;
          showToast("Draf kode tersimpan otomatis.", "info");
        }
      } catch {
        // Quota exceeded
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [allowStorage, exerciseId, htmlCode, cssCode, jsCode, starterCode, effectiveMode]);

  const handleReset = useCallback(() => {
    const base = getStarterSlots(starterCode, effectiveMode);
    setHtmlCode(base.html);
    setCssCode(base.css);
    setJsCode(base.js);
    setResults([]);
    setScore(null);
    setHasChecked(false);
    setSubmitMsg(null);
    setIsDraftRestored(false);
    setConfirmingReset(false);
    hasNotifiedDraftSave.current = false;
    try {
      localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${exerciseId}`);
    } catch {
      // Ignore
    }
    setEditorKey((k) => k + 1);
    showToast("Kode dikembalikan ke kode awal.", "info");
  }, [starterCode, effectiveMode, exerciseId]);

  const handleRestoreAttempt = useCallback((attempt: PreviousAttemptSummary) => {
    setHtmlCode(attempt.codeHtml);
    setCssCode(attempt.codeCss);
    setJsCode(attempt.codeJs);
    setResults([]);
    setScore(null);
    setHasChecked(false);
    setEditorKey((k) => k + 1);
    showToast("Kode dari riwayat jawaban berhasil dimuat.", "info");
  }, []);

  const handleCodeChange = useCallback(
    (html: string, css: string, js: string) => {
      setHtmlCode(html);
      setCssCode(css);
      setJsCode(js);
      if (hasChecked) {
        setResults([]);
        setScore(null);
        setHasChecked(false);
      }
    },
    [hasChecked]
  );

  const handleCheck = useCallback(async () => {
    setIsChecking(true);
    setSubmitMsg(null);

    // 1. Submit directly to server-authoritative grader
    if (exerciseId) {
      try {
        const res = await fetch(`/api/exercise/${exerciseId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            exerciseId,
            codeHtml: htmlCode,
            codeCss: cssCode,
            codeJs: jsCode,
            hintsUsed: revealedHints,
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          const nextScore = typeof data.score === "number" ? data.score : 0;
          setResults(data.testResults ?? []);
          setScore(nextScore);
          setSubmitMsg(data.message ?? "Latihan berhasil dinilai.");
          if (data.lessonCompleted) setLessonCompleted(true);
          if (data.passed && typeof data.solution === "string") {
            setUnlockedSolution(data.solution);
          }
          setAttemptsHistory((prev) =>
            [
              {
                id: typeof data.submissionId === "string" ? data.submissionId : `sub_${Date.now()}`,
                score: nextScore,
                passed: Boolean(data.passed),
                submittedAt: new Date().toISOString(),
                codeHtml: htmlCode,
                codeCss: cssCode,
                codeJs: jsCode,
              },
              ...prev,
            ].slice(0, 10)
          );
          setHasChecked(true);
          setIsChecking(false);
          showToast(
            nextScore === 100
              ? "Jawaban benar! Progres latihan tersimpan."
              : "Pemeriksaan selesai — cek rincian syarat di panel kiri.",
            nextScore === 100 ? "success" : "info"
          );
          return;
        }

        setSubmitMsg(data.message ?? "Gagal menilai kode di server.");
        showToast(data.message ?? "Gagal menilai kode di server.", "error");
      } catch {
        setSubmitMsg("Tidak dapat terhubung ke server penilaian.");
        showToast("Tidak dapat terhubung ke server penilaian.", "error");
      }
    }

    // 2. Client-side fallback only when tests include checkType and checkConfig
    const canRunClientTests =
      tests.length > 0 && tests.every((t) => t.checkType && t.checkConfig);

    if (canRunClientTests) {
      const testResults = runAllTests(tests as ExerciseTest[], htmlCode, cssCode, jsCode);
      const s = calculateScore(testResults);
      setResults(testResults);
      setScore(s);
      setHasChecked(true);
    }

    setIsChecking(false);
  }, [exerciseId, htmlCode, cssCode, jsCode, revealedHints, tests]);

  const passedCount = results.filter((r) => r.passed).length;
  const allPassed = hasChecked && passedCount === tests.length;

  return (
    <div className="exercise-layout">
      {/* ── INSTRUKSI & SPESIFIKASI PENGUJIAN ─────────────────── */}
      <aside className="exercise-instructions">
        {breadcrumb && (
          <nav className="exercise-breadcrumb" aria-label="Navigasi kembali">
            <Link
              href={`/learn/${breadcrumb.courseSlug}/${breadcrumb.lessonSlug}`}
              className="exercise-back-link"
            >
              ← {breadcrumb.lessonTitle}
            </Link>
            <span className="exercise-mode-tag">
              {`Bahasa: ${effectiveMode === "MULTI" ? "HTML, CSS & JS" : effectiveMode}`}
            </span>
          </nav>
        )}

        <div className="exercise-title-block">
          <span className="studio-eyebrow">INSTRUKSI LATIHAN</span>
          <h1 id="exercise-title">{title}</h1>
        </div>

        <div
          className="exercise-task"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(instructions) }}
        />

        {/* ── PETUNJUK BERTINGKAT (HINTS) ────────────────────── */}
        {hints.length > 0 && (
          <div className="exercise-hint-panel">
            <div className="exercise-hint-header">
              <span className="exercise-hint-title">
                PETUNJUK BERTINGKAT ({revealedHints}/{hints.length})
              </span>
              {revealedHints < hints.length && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setRevealedHints((prev) => prev + 1)}
                >
                  {revealedHints === 0
                    ? `Buka Petunjuk 1`
                    : `Petunjuk Berikutnya (${revealedHints + 1}/${hints.length})`}
                </Button>
              )}
            </div>

            {revealedHints > 0 && (
              <div className="exercise-hint-list">
                {hints.slice(0, revealedHints).map((hint, idx) => (
                  <div key={idx} className="exercise-hint-item">
                    <div className="exercise-hint-num">PETUNJUK 0{idx + 1}</div>
                    <div
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(hint) }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── PEMBAHASAN SETELAH LULUS ───────────────────────── */}
        {hasChecked && (score === 100 || allPassed) && unlockedSolution && (
          <div className="exercise-solution-panel">
            <div className="exercise-solution-header">
              <span className="exercise-solution-title">
                <IconBookBlueprint size={15} />
                <span>Pembahasan &amp; Solusi Referensi</span>
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowSolution((prev) => !prev)}
              >
                {showSolution ? "Tutup" : "Lihat Solusi"}
              </Button>
            </div>

            {showSolution && (
              <div
                className="exercise-solution-body"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(unlockedSolution) }}
              />
            )}
          </div>
        )}

        {/* ── HASIL TES ─────────────────────────────────────────── */}
        <div className="exercise-tests-header">
          <span className="exercise-tests-title">
            SYARAT KELULUSAN ({tests.length})
          </span>
          {hasChecked && (
            <span className="exercise-tests-summary">
              {passedCount}/{tests.length} LULUS
            </span>
          )}
        </div>

        {hasChecked && (
          <div style={{ marginBottom: "1rem" }}>
            <ProgressBar value={score ?? 0} />
          </div>
        )}

        <ul className="exercise-tests-list" aria-label="Daftar kriteria pengujian">
          {tests.map((test, index) => {
            const result = results.find((r) => r.slug === test.slug);
            const isPassed = result?.passed;
            const isFailed = result !== undefined && !result.passed;

            return (
              <li
                key={test.id}
                className={`exercise-test-item${
                  isPassed ? " passed" : isFailed ? " failed" : ""
                }`}
              >
                <span className="exercise-test-icon" aria-hidden="true">
                  {isPassed ? "✓" : isFailed ? "✕" : `0${index + 1}`}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="exercise-test-desc">{test.description}</div>
                  {isFailed && result?.message && (
                    <div className="exercise-test-error" role="alert">
                      {result.message}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {hasChecked && (
          <div className="exercise-feedback-stack">
            {allPassed && (
              <div className="exercise-banner exercise-banner-pass">
                <IconCheckCircle size={18} />
                <span>Semua kriteria verifikasi terpenuhi. Tantangan selesai!</span>
              </div>
            )}
            {submitMsg && (
              <div className="exercise-banner exercise-banner-info" aria-live="polite">
                <span>{submitMsg}</span>
              </div>
            )}
            {lessonCompleted && (
              <div className="exercise-banner exercise-banner-complete">
                <span>Progres pelajaran tercatat selesai di akunmu.</span>
              </div>
            )}
            {allPassed && nextLesson && (
              <Link
                href={`/learn/${nextLesson.courseSlug}/${nextLesson.slug}`}
                className="btn btn-primary btn-md btn-full"
                style={{ marginTop: "0.35rem" }}
              >
                Lanjut Materi: {nextLesson.title} →
              </Link>
            )}
            {allPassed && !nextLesson && breadcrumb && (
              <Link
                href={`/courses/${breadcrumb.courseSlug}`}
                className="btn btn-primary btn-md btn-full"
                style={{ marginTop: "0.35rem" }}
              >
                Selesai Jalur Ini — Kembali ke Silabus →
              </Link>
            )}
          </div>
        )}

        {/* ── RIWAYAT JAWABAN PELAJAR ──────────────────────────── */}
        {attemptsHistory.length > 0 && (
          <div className="exercise-history-box">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span className="exercise-tests-title">
                RIWAYAT JAWABAN ({attemptsHistory.length})
              </span>
              <button
                type="button"
                className="sandbox-action-btn"
                onClick={() => setShowHistory((v) => !v)}
              >
                {showHistory ? "Tutup" : "Lihat & Muat"}
              </button>
            </div>

            {showHistory && (
              <div className="exercise-history-list">
                {attemptsHistory.map((att) => (
                  <div key={att.id} className="exercise-history-row">
                    <div>
                      <strong
                        style={{
                          color: att.passed ? "var(--color-jade)" : "var(--color-amber)",
                        }}
                      >
                        {att.score}%
                      </strong>{" "}
                      <span style={{ color: "var(--color-text-muted)" }}>
                        ·{" "}
                        {new Date(att.submittedAt).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="sandbox-action-btn"
                      onClick={() => handleRestoreAttempt(att)}
                    >
                      Muat Kode
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </aside>

      {/* ── WORKBENCH EDITOR AREA ─────────────────────────────── */}
      <div className="exercise-editor-area">
        <div className="exercise-workbench-wrap">
          <SandboxEditor
            key={editorKey}
            initialHtml={htmlCode}
            initialCss={cssCode}
            initialJs={jsCode}
            mode={effectiveMode}
            multiFile={effectiveMode === "MULTI"}
            projectTitle={title}
            maxCodeBytes={maxCodeBytes}
            onChange={handleCodeChange}
          />
        </div>

        <div className="exercise-submit-bar">
          <Button
            id="check-answer-btn"
            onClick={handleCheck}
            isLoading={isChecking}
            variant="primary"
            size="md"
          >
            {isChecking ? "Sedang Memeriksa..." : "Periksa Jawaban"}
          </Button>

          {confirmingReset ? (
            <div
              role="group"
              aria-label="Konfirmasi reset kode"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}
            >
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)", fontWeight: 600 }}>
                Hapus perubahan kode?
              </span>
              <Button
                id="confirm-reset-code-btn"
                onClick={handleReset}
                variant="danger"
                size="sm"
              >
                Ya, Reset
              </Button>
              <Button
                onClick={() => setConfirmingReset(false)}
                variant="ghost"
                size="sm"
              >
                Batal
              </Button>
            </div>
          ) : (
            <Button
              id="reset-code-btn"
              onClick={() => setConfirmingReset(true)}
              variant="ghost"
              size="md"
            >
              <IconReset size={14} />
              <span>Reset Kode Awal</span>
            </Button>
          )}

          {isDraftRestored && (
            <span
              className="exercise-draft-pill"
              title="Perubahan terakhir dipulihkan dari penyimpanan lokal browser ini"
            >
              Draf Tersimpan Otomatis
            </span>
          )}

          {hasChecked && score !== null && (
            <span
              className={`exercise-score${score === 100 ? " pass" : ""}`}
              aria-label={`Skor: ${score} persen`}
            >
              SKOR {score}%
            </span>
          )}
        </div>

        <AiMentorChat
          exerciseTitle={title}
          exerciseInstructions={instructions}
          lessonTitle={breadcrumb?.lessonTitle}
          codeHtml={htmlCode}
          codeCss={cssCode}
          codeJs={jsCode}
        />
      </div>
    </div>
  );
}
