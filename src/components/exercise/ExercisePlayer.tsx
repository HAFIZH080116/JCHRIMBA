"use client";

import { useState, useCallback } from "react";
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

interface ExercisePlayerProps {
  exerciseId: string;
  title: string;
  instructions: string;
  starterCode: string;
  tests: ExerciseTestSummary[];
  multiFile?: boolean;
}

export function ExercisePlayer({
  exerciseId,
  title,
  instructions,
  starterCode,
  tests,
}: ExercisePlayerProps) {
  const [htmlCode, setHtmlCode] = useState(starterCode);
  const [cssCode, setCssCode] = useState("");
  const [jsCode, setJsCode] = useState("");
  const [results, setResults] = useState<TestResult[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [lessonCompleted, setLessonCompleted] = useState(false);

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

        {tests.length > 0 && (
          <>
            <p
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--color-text-muted)",
                marginBottom: "0.75rem",
              }}
            >
              Kriteria Penilaian
            </p>
            <div className="exercise-tests" aria-live="polite">
              {tests.map((test) => {
                const result = results.find((r) => r.testId === test.id);
                const isPassed = result?.passed === true;
                const isFailed = result?.passed === false;
                return (
                  <div
                    key={test.id}
                    className={`exercise-test${isPassed ? " pass" : isFailed ? " fail" : ""}`}
                    role="status"
                  >
                    <span className="exercise-test-icon">
                      {isPassed ? "✅" : isFailed ? "❌" : "⬜"}
                    </span>
                    <div>
                      <div className="exercise-test-desc">{test.description}</div>
                      {result && !result.passed && result.message && (
                        <div
                          style={{
                            marginTop: "0.25rem",
                            fontSize: "0.8125rem",
                            color: "var(--color-error)",
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          {result.message}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {hasChecked && score !== null && (
          <div
            style={{ marginTop: "1.5rem" }}
            aria-live="assertive"
          >
            <ProgressBar
              value={score}
              label="Skor"
              showLabel
              size="lg"
            />
            {allPassed && (
              <div
                style={{
                  marginTop: "1rem",
                  padding: "1rem",
                  background: "hsl(160 84% 39% / 0.1)",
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
          initialHtml={starterCode}
          multiFile={false}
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
            onClick={() => {
              setHtmlCode(starterCode);
              setResults([]);
              setScore(null);
              setHasChecked(false);
            }}
            variant="ghost"
            size="md"
          >
            Reset Kode
          </Button>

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
