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

interface ExercisePlayerProps {
  exerciseId: string;
  title: string;
  instructions: string;
  starterCode: string;
  tests: ExerciseTest[];
  multiFile?: boolean;
}

/** Very simple Markdown-like inline renderer for instructions */
function renderInstructions(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, "<br/>");
}

export function ExercisePlayer({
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

  const handleCheck = useCallback(() => {
    setIsChecking(true);
    // Run in next tick so loading state renders first
    setTimeout(() => {
      const testResults = runAllTests(tests, htmlCode, cssCode, jsCode);
      const s = calculateScore(testResults);
      setResults(testResults);
      setScore(s);
      setHasChecked(true);
      setIsChecking(false);
    }, 0);
  }, [tests, htmlCode, cssCode, jsCode]);

  const passedCount = results.filter((r) => r.passed).length;
  const allPassed = hasChecked && passedCount === tests.length;

  return (
    <div className="exercise-layout">
      {/* ── INSTRUKSI ─────────────────────────────────────────── */}
      <aside className="exercise-instructions">
        <h1 id="exercise-title">{title}</h1>

        <div
          className="exercise-task"
          dangerouslySetInnerHTML={{ __html: renderInstructions(instructions) }}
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
