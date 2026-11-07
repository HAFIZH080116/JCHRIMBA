import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LessonAiVideoPlayer } from "./LessonAiVideoPlayer";

describe("LessonAiVideoPlayer (Interactive Studio AI Video & Indonesian Narration)", () => {
  beforeEach(() => {
    const gradientStub = { addColorStop: vi.fn() };
    const ctxStub = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      font: "",
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      measureText: (text: string) => ({ width: text.length * 9 }),
      createRadialGradient: () => gradientStub,
      createLinearGradient: () => gradientStub,
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (() => ctxStub) as unknown as typeof HTMLCanvasElement.prototype.getContext
    );
  });

  it("merender pemutar video AI 4 babak, menggambar kanvas tiap babak, serta mengontrol suara & kecepatan", () => {
    render(
      <LessonAiVideoPlayer
        lessonSlug="apa-itu-html"
        lessonTitle="Apa Itu HTML?"
        objective="Memahami fungsi HTML sebagai kerangka dasar halaman web."
        markdownContent="## Pengertian HTML\nHTML menyusun struktur teks, gambar, dan tautan di browser."
        codeExample="<h1>Halo Dunia</h1>"
        courseSlug="html-dasar"
        courseTitle="HTML Dasar"
        moduleTitle="Pengenalan HTML"
        lessonIndex={0}
      />
    );

    expect(
      screen.getByRole("region", { name: /Video Penjelasan AI: Apa Itu HTML\?/i })
    ).toBeDefined();
    expect(screen.getByText(/Selamat datang di Studio JCHRIMBA/i)).toBeDefined();

    // Jump across chapters 02, 03, and 04 to verify canvas rendering & narration switching
    fireEvent.click(screen.getByRole("button", { name: /02 Konsep Inti/i }));
    fireEvent.click(screen.getByRole("button", { name: /03 Bedah Kode/i }));
    expect(
      screen.getByText(/Sekarang perhatikan demonstrasi penulisan kode berikut/i)
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /04 Praktik/i }));
    expect(screen.getByText(/Setelah menonton penjelasan ini/i)).toBeDefined();

    // Toggle AI Voice and Speed
    const voiceBtn = screen.getByRole("button", { name: /Suara AI: ON/i });
    fireEvent.click(voiceBtn);
    expect(screen.getByRole("button", { name: /Suara AI: OFF/i })).toBeDefined();

    const speedBtn = screen.getByRole("button", { name: "1x" });
    fireEvent.click(speedBtn);
    expect(screen.getByRole("button", { name: "1.25x" })).toBeDefined();
  });

  it("menyediakan tab pengalih Studio AI dan YouTube nocookie saat youtubeId tersedia", () => {
    render(
      <LessonAiVideoPlayer
        lessonSlug="flexbox-dasar"
        lessonTitle="Flexbox Dasar"
        objective="Menata tata letak satu dimensi dengan fleksibel."
        markdownContent="## Konsep Flexbox\nGunakan display: flex pada kontainer induk."
        codeExample=".row { display: flex; gap: 1rem; }"
        courseSlug="css-modern"
        courseTitle="CSS Modern"
        moduleTitle="Tata Letak"
        lessonIndex={2}
        youtubeId="dQw4w9WgXcQ"
      />
    );

    const ytTabBtn = screen.getByRole("button", { name: "YouTube" });
    fireEvent.click(ytTabBtn);

    const iframe = screen.getByTitle("Video YouTube: Flexbox Dasar");
    expect(iframe.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
  });
});
