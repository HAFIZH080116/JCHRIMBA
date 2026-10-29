"use client";

import { useState, useCallback, useEffect } from "react";
import { SandboxEditor } from "@/components/editor/SandboxEditor";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  runAllTests,
  calculateScore,
  type ExerciseTest,
  type TestResult,
} from "@/lib/exercise-runner";
import { renderMarkdown } from "@/lib/markdown";

export interface ExerciseTestSummary {
  id: string;
  slug: string;
  description: string;
  order?: number;
  checkType?: ExerciseTest["checkType"];
  checkConfig?: Record<string, unknown>;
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
}

const DRAFT_STORAGE_PREFIX = "jchrimba:draft:exercise:";

function getInitialDraft(exerciseId: string, starterCode: string) {
  if (typeof window === "undefined" || !exerciseId) {
    return { html: starterCode, css: "", js: "", restored: false };
  }
  try {
    const saved = localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${exerciseId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed.html === "string" && parsed.html !== starterCode) {
        return {
          html: parsed.html,
          css: typeof parsed.css === "string" ? parsed.css : "",
          js: typeof parsed.js === "string" ? parsed.js : "",
          restored: true,
        };
      }
    }
  } catch {
    // LocalStorage unavailable / private browsing
  }
  return { html: starterCode, css: "", js: "", restored: false };
}

export function ExercisePlayer({
  exerciseId,
  title,
  instructions,
  starterCode,
  tests,
  hints = [],
  solution = null,
  multiFile = false,
}: ExercisePlayerProps) {
  const [initialDraft] = useState(() => getInitialDraft(exerciseId, starterCode));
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

  // Petunjuk bertingkat & Pembahasan
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  // ── Draft auto-save on code change (debounced 1000ms) ─────
  useEffect(() => {
    if (typeof window === "undefined" || !exerciseId) return;
    // Jangan simpan jika kode masih persis starter code
    if (htmlCode === starterCode && !cssCode && !jsCode) return;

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
      } catch {
        // Quota exceeded
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [exerciseId, htmlCode, cssCode, jsCode, starterCode]);

  const handleReset = useCallback(() => {
    setHtmlCode(starterCode);
    setCssCode("");
    setJsCode("");
    setResults([]);
    setScore(null);
    setHasChecked(false);
    setSubmitMsg(null);
    setIsDraftRestored(false);
    try {
      localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${exerciseId}`);
    } catch {
      // Ignore
    }
    setEditorKey((k) => k + 1);
  }, [starterCode, exerciseId]);

  const handleCodeChange = useCallback(
    (html: string, css: string, js: string) => {
      setHtmlCode(html);
      setCssCode(css);
      setJsCode(js);
      // Reset results on edit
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
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          setResults(data.testResults ?? []);
          setScore(typeof data.score === "number" ? data.score : 0);
          setSubmitMsg(data.message ?? "Latihan berhasil dinilai.");
          if (data.lessonCompleted) setLessonCompleted(true);
          setHasChecked(true);
          setIsChecking(false);
          return;
        }

        // Error response (e.g. 401 unauthenticated, 429 rate limit, 413 payload)
        setSubmitMsg(data.message ?? "Gagal menilai kode di server.");
      } catch {
        setSubmitMsg("Tidak dapat terhubung ke server penilaian.");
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
  }, [exerciseId, htmlCode, cssCode, jsCode, tests]);

  const passedCount = results.filter((r) => r.passed).length;
  const allPassed = hasChecked && passedCount === tests.length;

  return (
    <div className="exercise-layout">
      {/* ── INSTRUKSI ─────────────────────────────────────────── */}
      <aside className="exercise-instructions">
        <h1 id="exercise-title">{title}</h1>

        <div
          className="exercise-task"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(instructions) }}
        />

        {/* ── PETUNJUK BERTINGKAT (HINTS) ────────────────────── */}
        {hints.length > 0 && (
          <div
            style={{
              margin: "1.5rem 0",
              padding: "1rem",
              background: "hsl(220 20% 12%)",
              border: "1px solid hsl(220 20% 20%)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: revealedHints > 0 ? "0.75rem" : "0",
              }}
            >
              <span
                style={{
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.375rem",
                }}
              >
                💡 Butuh Bantuan?
              </span>
              {revealedHints < hints.length && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setRevealedHints((prev) => prev + 1)}
                >
                  {revealedHints === 0
                    ? `Buka Petunjuk (1/${hints.length})`
                    : `Buka Petunjuk (${revealedHints + 1}/${hints.length})`}
                </Button>
              )}
            </div>

            {revealedHints > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {hints.slice(0, revealedHints).map((hint, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "0.75rem",
                      background: "hsl(220 20% 15%)",
                      borderLeft: "3px solid var(--color-purple-500)",
                      borderRadius: "0 var(--radius-sm) var(--radius-sm) 0",
                      fontSize: "0.875rem",
                      lineHeight: "1.5",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        color: "var(--color-purple-300)",
                        marginBottom: "0.25rem",
                      }}
                    >
                      Petunjuk {idx + 1}:
                    </div>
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
        {hasChecked && (score === 100 || allPassed) && solution && (
          <div
            style={{
              margin: "1.5rem 0",
              padding: "1rem",
              background: "hsl(160 84% 39% / 0.1)",
              border: "1px solid hsl(160 84% 39% / 0.3)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  color: "var(--color-success)",
                }}
              >
                📖 Pembahasan & Solusi Resmi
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
                style={{
                  marginTop: "0.75rem",
                  fontSize: "0.875rem",
                  lineHeight: "1.6",
                  color: "var(--color-text-secondary)",
                }}
                dangerouslySetInnerHTML={{ __html: renderMarkdown(solution) }}
              />
            )}
          </div>
        )}

        {/* ── HASIL TES ─────────────────────────────────────────── */}
        <div className="exercise-tests-header">
          <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>
            Kriteria Pengujian ({tests.length})
          </span>
          {hasChecked && (
            <span style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
              {passedCount}/{tests.length} lulus
            </span>
          )}
        </div>

        {hasChecked && (
          <div style={{ marginBottom: "1rem" }}>
            <ProgressBar value={score ?? 0} />
          </div>
        )}

        <ul className="exercise-tests-list" aria-label="Daftar kriteria pengujian">
          {tests.map((test) => {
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
                  {isPassed ? "✓" : isFailed ? "✗" : "○"}
                </span>
                <div style={{ flex: 1 }}>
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
          <div style={{ marginTop: "1.25rem" }}>
            {allPassed && (
              <div
                style={{
                  padding: "0.75rem 1rem",
                  background: "hsl(160 84% 39% / 0.12)",
                  border: "1px solid hsl(160 84% 39% / 0.3)",
                  borderRadius: "var(--radius-md)",
                  fontSize: "0.9375rem",
                  color: "var(--color-success)",
                  fontWeight: 600,
                }}
              >
                🎉 Semua kriteria terpenuhi! Latihan selesai.
              </div>
            )}
            {submitMsg && (
              <div
                style={{
                  marginTop: "0.75rem",
                  padding: "0.625rem 1rem",
                  background: "hsl(265 90% 58% / 0.1)",
                  border: "1px solid hsl(265 90% 58% / 0.25)",
                  borderRadius: "var(--radius-md)",
                  fontSize: "0.875rem",
                  color: "var(--color-purple-300)",
                }}
                aria-live="polite"
              >
                ✓ {submitMsg}
              </div>
            )}
            {lessonCompleted && (
              <div
                style={{
                  marginTop: "0.75rem",
                  padding: "0.75rem 1rem",
                  background: "hsl(45 95% 55% / 0.1)",
                  border: "1px solid hsl(45 95% 55% / 0.3)",
                  borderRadius: "var(--radius-md)",
                  fontSize: "0.875rem",
                  color: "hsl(45 95% 65%)",
                  fontWeight: 600,
                }}
              >
                ⭐ Pelajaran ini sudah kamu selesaikan!
              </div>
            )}
          </div>
        )}
      </aside>

      {/* ── EDITOR AREA ───────────────────────────────────────── */}
      <div className="exercise-editor-area">
        <SandboxEditor
          key={editorKey}
          initialHtml={htmlCode}
          initialCss={cssCode}
          initialJs={jsCode}
          multiFile={multiFile}
          onChange={handleCodeChange}
        />

        <div className="exercise-submit-bar">
          <Button
            id="check-answer-btn"
            onClick={handleCheck}
            isLoading={isChecking}
            variant="primary"
            size="md"
          >
            {isChecking ? "Memeriksa..." : "Periksa Jawaban"}
          </Button>

          <Button
            id="reset-code-btn"
            onClick={handleReset}
            variant="ghost"
            size="md"
          >
            Reset Kode
          </Button>

          {isDraftRestored && (
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--color-text-muted)",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
              title="Perubahan terakhir tersimpan di browser ini"
            >
              💾 Draft lokal dipulihkan
            </span>
          )}

          {hasChecked && score !== null && (
            <span
              className="exercise-score gradient-text"
              aria-label={`Skor: ${score} persen`}
            >
              {score}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
