import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LessonAiVideoPlayer, buildVideoPreviewSrcDoc } from "./LessonAiVideoPlayer";

describe("LessonAiVideoPlayer (Interactive Cinema 6-Act, Sandboxed Live Iframe, Teleprompter & Quiz)", () => {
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

  it("merender 6 babak dengan palet disiplin, bilah teleprompter bebas tumpang-tindih, pratinjau iframe sandbox nyata, dan kuis", () => {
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
    expect(screen.getByText("ARSITEKTUR HTML5 SEMANTIK")).toBeDefined();
    expect(screen.getByLabelText("Teks narasi episode")).toBeDefined();

    // Switch AI Mentor Persona (Alya -> Raka)
    fireEvent.click(screen.getByRole("button", { name: /Mentor: Alya/i }));
    expect(screen.getByRole("button", { name: /Mentor: Raka/i })).toBeDefined();

    // Jump to Act 2 (Analogi) & Act 4 (X-Ray Kode)
    fireEvent.click(screen.getByRole("button", { name: "02 Analogi" }));
    expect(screen.getByText(/Analogi Cetak Biru & Kerangka Arsitektur/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "04 X-Ray Kode" }));
    expect(screen.getByText(/1\. TAG PEMBUKA/i)).toBeDefined();

    // Jump to Act 5 (Live Coding) & verify real isolated sandboxed iframe + Scrimba Live Edit!
    fireEvent.click(screen.getByRole("button", { name: "05 Live Coding" }));
    const previewIframe = screen.getByTitle("Pratinjau Live Video: Apa Itu HTML?");
    expect(previewIframe.getAttribute("sandbox")).toBe("allow-scripts");
    expect(previewIframe.getAttribute("srcdoc")).toContain("Halo Dunia");

    fireEvent.click(screen.getByRole("button", { name: /Edit Kode di Video/i }));
    const liveEditor = screen.getByLabelText("Editor kode interaktif di dalam video");
    fireEvent.change(liveEditor, {
      target: {
        value: "<h1>Judul Eksperimen Baru!</h1>\n<p>Berubah langsung di dalam video.</p>",
      },
    });

    expect(screen.getByText("Judul Eksperimen Baru!")).toBeDefined();
    expect(previewIframe.getAttribute("srcdoc")).toContain("Judul Eksperimen Baru!");

    // Reset button restores original lesson codeExample
    fireEvent.click(screen.getByRole("button", { name: /Reset Contoh/i }));
    expect(previewIframe.getAttribute("srcdoc")).toContain("Halo Dunia");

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

  it("membangun srcDoc pratinjau yang terisolasi CSP ketat dan mengganti URL gambar lawas yang mati", () => {
    const htmlSrcDoc = buildVideoPreviewSrcDoc(
      `<img src="https://placekitten.com/400/300" alt="Kucing" />`,
      "html-dasar",
      "ch-1"
    );

    expect(htmlSrcDoc).toContain("connect-src 'none'");
    expect(htmlSrcDoc).toContain("form-action 'none'");
    expect(htmlSrcDoc).not.toContain("placekitten.com");
    expect(htmlSrcDoc).toContain("data:image/svg+xml");

    const jsSrcDoc = buildVideoPreviewSrcDoc(
      `console.log("</script>");`,
      "javascript-dasar",
      "ch-2"
    );
    expect(jsSrcDoc).toContain("<\\/script>");
  });

  it("menyediakan tab pengalih Studio AI (dengan palet CSS3) dan YouTube nocookie saat youtubeId tersedia", () => {
    render(
      <LessonAiVideoPlayer
        lessonSlug="css-flexbox-dasar"
        lessonTitle="Flexbox Dasar"
        objective="Menata tata letak satu dimensi dengan fleksibel."
        markdownContent="## Konsep Flexbox\nGunakan display: flex pada kontainer induk."
        codeExample=".row { display: flex; gap: 1rem; }"
        courseSlug="css-dasar"
        courseTitle="CSS Dasar"
        moduleTitle="Tata Letak"
        lessonIndex={2}
        youtubeId="dQw4w9WgXcQ"
      />
    );

    expect(screen.getByText("ATELIER DESAIN CSS3")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "YouTube" }));
    const iframe = screen.getByTitle("Video YouTube: Flexbox Dasar");
    expect(iframe.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
  });
});
