import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConceptQuiz, QUIZ_MASTERED_STORAGE_KEY } from "./ConceptQuiz";
import type { QuizQuestionContent } from "@/lib/content-loader";

const SAMPLE_QUESTIONS: QuizQuestionContent[] = [
  {
    id: "q1",
    question: "Tag manakah yang menandakan konten utama unik di sebuah halaman HTML?",
    options: ["<div class='utama'>", "<main>", "<section>"],
    answerIndex: 1,
    explanation: "Elemen semantik <main> merepresentasikan konten dominan dokumen bagi browser dan pembaca layar.",
  },
  {
    id: "q2",
    question: "Metode Event apakah yang mencegah halaman reload saat formulir disubmit?",
    options: ["event.stopPropagation()", "event.preventDefault()", "form.reset()"],
    answerIndex: 1,
    explanation: "event.preventDefault() membatalkan aksi bawaan pengiriman HTTP form sehingga dapat ditangani dengan JavaScript.",
  },
];

describe("ConceptQuiz component", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("disables submit button until every question has a selected option", () => {
    render(<ConceptQuiz lessonSlug="uji-kuis" questions={SAMPLE_QUESTIONS} />);

    const checkBtn = screen.getByRole("button", { name: "Periksa Konsep" });
    expect(checkBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /<main>/i }));
    expect(checkBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /event\.preventDefault\(\)/i }));
    expect(checkBtn).not.toBeDisabled();
  });

  it("evaluates answers, displays technical explanations, records mastery on 100%, and resets cleanly", () => {
    render(<ConceptQuiz lessonSlug="uji-kuis-lulus" questions={SAMPLE_QUESTIONS} />);

    // First attempt: 1 right, 1 wrong
    fireEvent.click(screen.getByRole("button", { name: /<main>/i }));
    fireEvent.click(screen.getByRole("button", { name: /form\.reset\(\)/i }));
    fireEvent.click(screen.getByRole("button", { name: "Periksa Konsep" }));

    expect(screen.getByText(/SKOR 1\/2 TEPAT/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Elemen semantik <main> merepresentasikan konten dominan/i)
    ).toBeInTheDocument();
    expect(localStorage.getItem(QUIZ_MASTERED_STORAGE_KEY)).toBeNull();

    // Reset and answer 2/2 correctly
    fireEvent.click(screen.getByRole("button", { name: /Ulangi Kuis/i }));
    fireEvent.click(screen.getByRole("button", { name: /<main>/i }));
    fireEvent.click(screen.getByRole("button", { name: /event\.preventDefault\(\)/i }));
    fireEvent.click(screen.getByRole("button", { name: "Periksa Konsep" }));

    expect(screen.getByText(/SKOR 2\/2 TEPAT/i)).toBeInTheDocument();
    expect(screen.getByText("KONSEP TERKUASAI")).toBeInTheDocument();
    expect(localStorage.getItem(QUIZ_MASTERED_STORAGE_KEY)).toContain("uji-kuis-lulus");
  });
});

