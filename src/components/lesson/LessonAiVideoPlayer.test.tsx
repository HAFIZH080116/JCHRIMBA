import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LessonAiVideoPlayer } from "./LessonAiVideoPlayer";

describe("LessonAiVideoPlayer (Interactive Cinema 6-Act, Scrimba Live Edit & In-Video Quiz)", () => {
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
      createRadialGradient: () => gradientStub,
      createLinearGradient: () => gradientStub,
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (() => ctxStub) as unknown as typeof HTMLCanvasElement.prototype.getContext
    );
  });

  it("merender 6 babak sinematik, mendukung Edit Kode Langsung di Video (Scrimba Mode), dan Kuis Kilat interaktif", () => {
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
        quizQuestion={{
          question: "Tag manakah yang menampilkan judul utama halaman?",
          options: ["<meta>", "<h1>", "<style>"],
          answerIndex: 1,
          explanation: "Benar! Elemen <h1> menampilkan judul utama halaman.",
        }}
      />
    );

    expect(
      screen.getByRole("region", { name: /Video Penjelasan AI: Apa Itu HTML\?/i })
    ).toBeDefined();

    // Switch AI Mentor Persona (Alya -> Raka)
    fireEvent.click(screen.getByRole("button", { name: /Mentor: Alya/i }));
    expect(screen.getByRole("button", { name: /Mentor: Raka/i })).toBeDefined();

    // Jump to Act 2 (Analogi) & Act 4 (X-Ray Kode)
    fireEvent.click(screen.getByRole("button", { name: "02 Analogi" }));
    expect(screen.getByText(/Analogi Cetak Biru & Kerangka Arsitektur/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "04 X-Ray Kode" }));
    expect(screen.getByText(/1\. TAG PEMBUKA/i)).toBeDefined();

    // Jump to Act 5 (Live Coding) & test Scrimba-style In-Video Live Code Editing!
    fireEvent.click(screen.getByRole("button", { name: "05 Live Coding" }));
    fireEvent.click(screen.getByRole("button", { name: /Edit Kode di Video/i }));

    const liveEditor = screen.getByLabelText("Editor kode interaktif di dalam video");
    fireEvent.change(liveEditor, {
      target: { value: "<h1>Judul Eksperimen Baru!</h1>\n<p>Berubah langsung di dalam video.</p>" },
    });
    expect(screen.getByText("Judul Eksperimen Baru!")).toBeDefined();

    // Jump to Act 6 (Kuis Kilat) & answer right inside the video screen!
    fireEvent.click(screen.getByRole("button", { name: "06 Kuis Kilat" }));
    fireEvent.click(screen.getByRole("button", { name: /<h1>/i }));
    expect(screen.getByText(/TEPAT SEKALI! SIAP PRAKTIK!/i)).toBeDefined();

    // Toggle Voice, Lo-Fi Music, and Speed
    fireEvent.click(screen.getByRole("button", { name: /Suara AI: ON/i }));
    expect(screen.getByRole("button", { name: /Suara AI: OFF/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Lo-Fi: ON/i }));
    expect(screen.getByRole("button", { name: /Lo-Fi: OFF/i })).toBeDefined();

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

    fireEvent.click(screen.getByRole("button", { name: "YouTube" }));
    const iframe = screen.getByTitle("Video YouTube: Flexbox Dasar");
    expect(iframe.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
  });
});
