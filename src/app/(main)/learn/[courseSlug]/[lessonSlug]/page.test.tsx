import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const findUniqueMock = vi.fn();
const findManyMock = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    lesson: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
    module: {
      findMany: (...args: unknown[]) => findManyMock(...args),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: async () => null,
}));

vi.mock("@/components/lesson/LessonPlayground", () => ({
  LessonPlayground: ({ lessonTitle }: { lessonTitle: string }) => (
    <div data-testid="lesson-playground">{lessonTitle}</div>
  ),
}));

import LessonPage from "./page";

describe("LessonPage (/learn/[courseSlug]/[lessonSlug])", () => {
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

    findUniqueMock.mockResolvedValue({
      id: "les_html_01",
      slug: "apa-itu-html",
      title: "Apa Itu HTML?",
      objective: "Memahami struktur dokumen HTML dasar.",
      content: "## Apa Itu Tag?\nTag ditulis dengan kurung sudut.\n\n```html\n<h1>Halo</h1>\n```",
      codeExample: "<h1>Halo Dunia</h1>",
      youtubeId: null,
      module: {
        id: "mod_1",
        courseId: "crs_1",
        title: "Struktur Dokumen",
        course: { slug: "html-dasar", title: "HTML Dasar" },
        lessons: [{ id: "les_html_01", slug: "apa-itu-html", title: "Apa Itu HTML?", order: 1 }],
      },
      exercises: [
        { id: "ex_1", slug: "latihan-html-1", title: "Buat Heading Pertama", type: "HTML" },
      ],
    });

    findManyMock.mockResolvedValue([
      {
        id: "mod_1",
        title: "Struktur Dokumen",
        lessons: [{ id: "les_html_01", slug: "apa-itu-html", title: "Apa Itu HTML?" }],
      },
    ]);
  });

  it("merender Video AI, Playground, Kuis Konsep, dan Catatan tanpa memicu error duplicate React key", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const jsx = await LessonPage({
      params: Promise.resolve({ courseSlug: "html-dasar", lessonSlug: "apa-itu-html" }),
    });
    render(jsx);

    expect(
      screen.getByRole("region", { name: /Video Penjelasan AI: Apa Itu HTML\?/i })
    ).toBeDefined();
    expect(screen.getByTestId("lesson-playground")).toBeDefined();

    const duplicateKeyErrors = errorSpy.mock.calls.filter((call) =>
      call.some((arg) => String(arg).includes("Encountered two children with the same key"))
    );
    expect(duplicateKeyErrors).toHaveLength(0);

    errorSpy.mockRestore();
  });

  it("merender layar peringatan terkunci saat pengguna belum memenuhi prasyarat proyek akhir", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "les_proyek_01",
      slug: "proyek-struktur-papan-tugas",
      title: "Arsitektur Semantik Aplikasi Papan Tugas",
      objective: "Merancang kerangka HTML5 semantik untuk papan tugas.",
      content: "## Kerangka Proyek\nRancang struktur papan tugas.",
      codeExample: "<main><h1>Papan Tugas</h1></main>",
      youtubeId: null,
      module: {
        id: "mod_p",
        courseId: "crs_p",
        title: "Proyek Bab 1",
        course: { slug: "proyek-akhir-web", title: "Proyek Akhir: Aplikasi Web Interaktif" },
        lessons: [
          {
            id: "les_proyek_01",
            slug: "proyek-struktur-papan-tugas",
            title: "Arsitektur Semantik Aplikasi Papan Tugas",
            order: 1,
          },
        ],
      },
      exercises: [],
    });

    const jsx = await LessonPage({
      params: Promise.resolve({
        courseSlug: "proyek-akhir-web",
        lessonSlug: "proyek-struktur-papan-tugas",
      }),
    });
    render(jsx);

    expect(screen.getByText("AKSES PROYEK AKHIR TERKUNCI")).toBeInTheDocument();
    expect(screen.getByText(/Selesaikan 3 Kursus Fondasi Terlebih Dahulu/i)).toBeInTheDocument();
    expect(screen.getByText("HTML Dasar")).toBeInTheDocument();
    expect(screen.getByText("CSS Dasar")).toBeInTheDocument();
    expect(screen.getByText("JavaScript Dasar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Kembali ke Katalog Kursus/i })).toHaveAttribute(
      "href",
      "/courses"
    );
  });
});
