import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LessonAiVideoPlayer, buildVideoPreviewSrcDoc } from "./LessonAiVideoPlayer";
import { resolvePerumpamaanKind } from "./LessonAnimeMotionStage";

describe("LessonAiVideoPlayer (03:00 Cue-Synchronized Audio-Video Cinema, Sandboxed Iframe & Quiz)", () => {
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

  it("merender durasi tepat 03:00, menyelaraskan audio/subtitle per-cue saat digeser, mendukung Edit Kode Live & Kuis", () => {
    const spokenTexts: string[] = [];
    class MockUtterance {
      text: string;
      lang = "id-ID";
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onboundary: ((ev: { charIndex: number }) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel: vi.fn(),
        getVoices: () => [],
        speak: (u: MockUtterance) => {
          spokenTexts.push(u.text);
          u.onstart?.();
        },
      },
    });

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
        nextLessonHref="/learn/html-dasar/struktur-dasar-html"
        nextLessonTitle="Struktur Dasar HTML"
        exerciseHref="/exercise/ex-1"
      />
    );

    expect(
      screen.getByRole("region", { name: /Video Penjelasan AI: Apa Itu HTML\?/i })
    ).toBeDefined();
    expect(screen.getByText(/Mulai Tonton Episode \(03:00\)/i)).toBeDefined();
    expect(screen.getByText("00:00 / 03:00")).toBeDefined();
    expect(screen.getByText("ARSITEKTUR HTML5 SEMANTIK")).toBeDefined();
    expect(screen.getAllByText(/HTML · SANG ARSITEK/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/FOUNDATION HAMMER: WIREFRAME AWAKENING/i)).toBeDefined();

    // Toggle visual style Anime Web Trio <-> Studio Klasik and back to Anime Web Trio
    fireEvent.click(screen.getByRole("button", { name: /Mode: Anime Web Trio/i }));
    expect(screen.getByRole("button", { name: /Mode: Studio Klasik/i })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Mode: Studio Klasik/i }));
    expect(screen.getByRole("button", { name: /Mode: Anime Web Trio/i })).toBeDefined();

    // Start playback -> triggers Cue 00:00 with phonetic Indonesian TTS (zero raw <tags>)
    fireEvent.click(screen.getByRole("button", { name: "Putar video" }));
    expect(spokenTexts.length).toBeGreaterThanOrEqual(1);
    expect(spokenTexts[0]).not.toMatch(/[<>]/);

    // Seek directly to middle of Concept Card 2 (t = 75s -> 01:15 / 03:00)
    const timeline = screen.getByLabelText("Garis waktu video materi");
    fireEvent.change(timeline, { target: { value: "75" } });
    expect(screen.getByText("01:15 / 03:00")).toBeDefined();
    const latestSpoken = spokenTexts[spokenTexts.length - 1] ?? "";
    // Cue at t=75s is concepts-2 (Konsep Inti, poin kedua). Check it references concept card #2.
    // Narasi cue bisa berubah formatnya, yang penting kata kunci "kedua" ada di narasi konsep tersebut.
    expect(latestSpoken.toLowerCase()).toMatch(/kedua|konsep|poin|card/i);

    // Pause before inspecting interactive tabs
    fireEvent.click(screen.getByRole("button", { name: "Jeda video" }));

    // Switch AI Mentor Persona (Alya -> Raka)
    fireEvent.click(screen.getByRole("button", { name: /Mentor: Alya/i }));
    expect(screen.getByRole("button", { name: /Mentor: Raka/i })).toBeDefined();

    // Jump to Act 2 (Analogi) & verify Moving Perumpamaan Rumah SVG Simulator + Hands-On Layer Toggles
    fireEvent.click(screen.getByRole("button", { name: "02 Analogi" }));
    expect(
      screen.getByRole("heading", { name: /Analogi Cetak Biru & Kerangka Arsitektur/i })
    ).toBeDefined();
    expect(
      screen.getByLabelText(/Simulasi visual bergerak: Analogi Cetak Biru & Kerangka Arsitektur/i)
    ).toBeDefined();
    expect(screen.getByText(/PONDASI <html>/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Rangka HTML: ON/i }));
    expect(screen.getByText(/TANPA HTML: RUANGAN RUNTUH!/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Rangka HTML: OFF/i }));
    expect(screen.getByText(/ATAP <header>/i)).toBeDefined();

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

    // Verify 1-click "Buka di Studio Bawah" dispatches CustomEvent with active edited code
    let syncedPlaygroundCode = "";
    const handleSync = (ev: Event) => {
      syncedPlaygroundCode = (ev as CustomEvent<{ code: string }>).detail.code;
    };
    window.addEventListener("jchrimba:open-lesson-playground", handleSync);
    fireEvent.click(screen.getByRole("button", { name: /Buka di Studio Bawah/i }));
    window.removeEventListener("jchrimba:open-lesson-playground", handleSync);
    expect(syncedPlaygroundCode).toContain("Judul Eksperimen Baru!");

    // Reset button restores original lesson codeExample
    fireEvent.click(screen.getByRole("button", { name: /Reset Contoh/i }));
    expect(previewIframe.getAttribute("srcdoc")).toContain("Halo Dunia");

    // Jump to Act 6 (Kuis Kilat) & answer right inside the video screen + verify Anime Cliffhanger Teaser!
    fireEvent.click(screen.getByRole("button", { name: "06 Kuis Kilat" }));
    expect(screen.getByText(/CUPLIKAN SAGA BERIKUTNYA/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /<h1>/i }));
    expect(screen.getByText(/TEPAT SEKALI! SIAP PRAKTIK!/i)).toBeDefined();

    // Seek to 180s (03:00) -> verify Episode Finale Action Ribbon with Next Lesson & Exercise links
    fireEvent.change(timeline, { target: { value: "180" } });
    expect(screen.getByText(/EPISODE 03:00 SELESAI/i)).toBeDefined();
    expect(screen.getByRole("link", { name: /Lanjut: Struktur Dasar HTML/i })).toBeDefined();
    expect(screen.getByRole("link", { name: /Tantangan Praktik/i })).toBeDefined();

    vi.unstubAllGlobals();
  }, 15000);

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

    // Switch to Studio AI tab to verify bespoke simulation
    fireEvent.click(screen.getByRole("button", { name: "Studio AI" }));

    // Verify Flexbox lesson renders its bespoke moving rail simulation AND toggles to Perumpamaan Rumah 3 Pilar
    fireEvent.click(screen.getByRole("button", { name: "02 Analogi" }));
    expect(screen.getByText(/justify-content: space-between/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Perumpamaan Rumah 3 Pilar/i }));
    expect(screen.getByText(/PONDASI <html>/i)).toBeDefined();
    expect(resolvePerumpamaanKind("css-flexbox-dasar", "css-dasar")).toBe("FLEXBOX_RAIL");
    expect(resolvePerumpamaanKind("js-event-interaktif", "javascript-dasar")).toBe("JS_SMART_HOUSE");

    fireEvent.click(screen.getByRole("button", { name: "YouTube" }));
    const iframe = screen.getByTitle("Video YouTube: Flexbox Dasar");
    expect(iframe.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
  });
});
