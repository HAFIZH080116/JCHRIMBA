"use client";

import { useState, useMemo, useSyncExternalStore } from "react";
import { IconCheckCircle, IconReset, IconCompass } from "@/components/ui/Icons";
import type { QuizQuestionContent } from "@/lib/content-loader";

export const QUIZ_MASTERED_STORAGE_KEY = "jchrimba:quiz-mastered:v1";
const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"] as const;

interface ConceptQuizProps {
  lessonSlug: string;
  questions: QuizQuestionContent[];
}

function subscribeQuizMastery(callback: () => void) {
  window.addEventListener("jchrimba:quiz-updated", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("jchrimba:quiz-updated", callback);
    window.removeEventListener("storage", callback);
  };
}

function getQuizMasterySnapshot(): string {
  try {
    return localStorage.getItem(QUIZ_MASTERED_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerQuizMasterySnapshot(): string {
  return "";
}

function parseMasteredSlugs(raw: string): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function recordMasteredLesson(lessonSlug: string) {
  try {
    const current = parseMasteredSlugs(
      localStorage.getItem(QUIZ_MASTERED_STORAGE_KEY) ?? ""
    );
    if (!current.includes(lessonSlug)) {
      const next = [...current.slice(-99), lessonSlug];
      localStorage.setItem(QUIZ_MASTERED_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("jchrimba:quiz-updated"));
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function ConceptQuiz({ lessonSlug, questions }: ConceptQuizProps) {
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const rawMastered = useSyncExternalStore(
    subscribeQuizMastery,
    getQuizMasterySnapshot,
    getServerQuizMasterySnapshot
  );

  const isPreviouslyMastered = useMemo(
    () => parseMasteredSlugs(rawMastered).includes(lessonSlug),
    [rawMastered, lessonSlug]
  );

  if (questions.length === 0) return null;

  const answeredCount = questions.filter((q) => selections[q.id] !== undefined).length;
  const allAnswered = answeredCount === questions.length;
  const correctCount = questions.filter(
    (q) => selections[q.id] === q.answerIndex
  ).length;
  const allCorrect = submitted && correctCount === questions.length;

  function handleSelectOption(questionId: string, optionIdx: number) {
    if (submitted) return;
    setSelections((prev) => ({ ...prev, [questionId]: optionIdx }));
  }

  function handleCheckAnswers() {
    if (!allAnswered) return;
    setSubmitted(true);
    const totalRight = questions.filter(
      (q) => selections[q.id] === q.answerIndex
    ).length;
    if (totalRight === questions.length) {
      recordMasteredLesson(lessonSlug);
    }
    void fetch("/api/progress/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonSlug,
        correctCount: totalRight,
        totalQuestions: questions.length,
      }),
    }).catch(() => {
      // Guest or offline: localStorage fallback remains active
    });
  }

  function handleResetQuiz() {
    setSelections({});
    setSubmitted(false);
  }

  return (
    <section className="concept-quiz" aria-label="Kuis pemahaman konsep">
      <div className="concept-quiz-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <span style={{ color: "var(--color-accent)", display: "inline-flex" }}>
            <IconCompass size={17} />
          </span>
          <div>
            <span className="studio-eyebrow">
              {`KUIS SINGKAT (${questions.length} SOAL)`}
            </span>
            <h3 className="concept-quiz-title">Uji Pemahaman Materi</h3>
          </div>
        </div>

        {(allCorrect || isPreviouslyMastered) && (
          <span className="concept-quiz-mastery-pill">
            <IconCheckCircle size={13} />
            <span>KONSEP TERKUASAI</span>
          </span>
        )}
      </div>

      <div className="concept-quiz-list">
        {questions.map((q, qIdx) => {
          const selectedIdx = selections[q.id];
          const isQuestionCorrect = submitted && selectedIdx === q.answerIndex;

          return (
            <div key={q.id} className="concept-quiz-card">
              <div className="concept-quiz-q-head">
                <span className="concept-quiz-q-num">{`SOAL 0${qIdx + 1}`}</span>
                {submitted && (
                  <span
                    className={`concept-quiz-q-status ${
                      isQuestionCorrect ? "correct" : "wrong"
                    }`}
                  >
                    {isQuestionCorrect ? "✓ TEPAT" : "✕ PERLU TINJAUAN"}
                  </span>
                )}
              </div>

              <p className="concept-quiz-question">{q.question}</p>

              <div
                className="concept-quiz-options"
                role="group"
                aria-label={`Pilihan jawaban untuk soal ${qIdx + 1}`}
              >
                {q.options.map((optionText, optIdx) => {
                  const isSelected = selectedIdx === optIdx;
                  const isRightOption = q.answerIndex === optIdx;

                  let stateClass = "";
                  if (submitted) {
                    if (isRightOption) {
                      stateClass = " option-correct";
                    } else if (isSelected && !isRightOption) {
                      stateClass = " option-wrong";
                    } else {
                      stateClass = " option-dim";
                    }
                  } else if (isSelected) {
                    stateClass = " option-selected";
                  }

                  const labelLetter =
                    OPTION_LABELS[optIdx] ?? String(optIdx + 1);

                  return (
                    <button
                      key={`${q.id}-opt-${optIdx}`}
                      type="button"
                      disabled={submitted}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={`concept-quiz-option${stateClass}`}
                    >
                      <span className="concept-quiz-opt-key">
                        {submitted && isRightOption
                          ? "✓"
                          : submitted && isSelected && !isRightOption
                          ? "✕"
                          : labelLetter}
                      </span>
                      <span className="concept-quiz-opt-text">{optionText}</span>
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={`concept-quiz-explanation ${
                    isQuestionCorrect ? "ok" : "review"
                  }`}
                >
                  <span className="concept-quiz-exp-label">Penjelasan:</span>{" "}
                  <span>{q.explanation}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="concept-quiz-footer">
        {!submitted ? (
          <>
            <span className="concept-quiz-progress-label">
              {`${answeredCount}/${questions.length} SOAL TERPILIH`}
            </span>
            <button
              type="button"
              disabled={!allAnswered}
              onClick={handleCheckAnswers}
              className="btn btn-primary btn-sm"
            >
              Periksa Konsep
            </button>
          </>
        ) : (
          <>
            <span
              className={`concept-quiz-score ${allCorrect ? "perfect" : "partial"}`}
              role="status"
            >
              {`SKOR ${correctCount}/${questions.length} TEPAT`}
              {allCorrect
                ? " — Siap lanjut ke Tantangan Praktik!"
                : " — Tinjau pembahasan di atas."}
            </span>
            <button
              type="button"
              onClick={handleResetQuiz}
              className="btn btn-secondary btn-sm"
            >
              <IconReset size={13} />
              <span>Ulangi Kuis</span>
            </button>
          </>
        )}
      </div>
    </section>
  );
}

