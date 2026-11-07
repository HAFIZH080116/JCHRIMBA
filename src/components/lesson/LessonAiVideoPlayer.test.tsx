import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LessonAiVideoPlayer } from "./LessonAiVideoPlayer";

describe("LessonAiVideoPlayer (Motion Studio 5-Chapter AI Video & Indonesian Presenter)", () => {
  beforeEach(() => {
    const gradientStub = { addColorStop: vi.fn() };
    const ctxStub = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      globalAlpha: 1,
      font: "",
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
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

  it("merender pemutar video AI 5 babak, menggambar kanvas tiap babak, serta mengontrol suara, musik, & kecepatan", () => {
    render(
      <LessonAiVideoPlayer
        lessonSlug="apa-itu-html"
        lessonTitle="Apa Itu HTML?"
        objective="Memahami fungsi HTML sebagai kerangka dasar halaman web."
        markdownContent={`## Pengertian HTML\n- \`<body>\`: berisi konten utama.\n\n\`\`\`html\n<h1>Halo Dunia</h1>\n\`\`\``}
        codeExample={`<h1>Halo Dunia</h1>\n<p>Selamat belajar web.</p>`}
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

    // Jump across chapters 02, 03, 04, and 05 to verify all 5 motion scenes render cleanly
    fireEvent.click(screen.getByRole("button", { name: /02 Konsep Inti/i }));
    fireEvent.click(screen.getByRole("button", { name: /03 Anatomi/i }));
    expect(screen.getByText(/Mari kita amati anatomi elemen HTML ini/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /04 Bedah Kode/i }));
    expect(
      screen.getByText(/Sekarang perhatikan demonstrasi penulisan kode berikut/i)
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /05 Praktik/i }));
    expect(screen.getByText(/Setelah menonton penjelasan ini/i)).toBeDefined();

    // Toggle AI Voice, Studio Music, and Speed
    fireEvent.click(screen.getByRole("button", { name: /Suara AI: ON/i }));
    expect(screen.getByRole("button", { name: /Suara AI: OFF/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Musik: ON/i }));
    expect(screen.getByRole("button", { name: /Musik: OFF/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "1x" }));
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
