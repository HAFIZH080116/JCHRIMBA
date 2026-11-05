import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { db } from "@/lib/db";
import { searchLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/db", () => ({
  db: {
    lesson: {
      findFirst: vi.fn(),
    },
  },
}));

const mockFindFirst = db.lesson.findFirst as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/lessons/[slug] (SEC-08 Safe Public Lesson API)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
  });

  it("mengembalikan 400 jika format slug pelajaran tidak valid", async () => {
    const req = new NextRequest("http://localhost:3000/api/lessons/SLUG_BURUK!");
    const res = await GET(req, { params: Promise.resolve({ slug: "SLUG_BURUK!" }) });
    expect(res.status).toBe(400);
  });

  it("mengembalikan 404 jika pelajaran tidak ditemukan atau belum dipublikasikan", async () => {
    mockFindFirst.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/lessons/belum-ada");
    const res = await GET(req, { params: Promise.resolve({ slug: "belum-ada" }) });
    expect(res.status).toBe(404);
  });

  it("mengembalikan detail pelajaran beserta metadata latihan tanpa ExerciseTest", async () => {
    mockFindFirst.mockResolvedValueOnce({
      id: "les_1",
      slug: "apa-itu-html",
      title: "Apa Itu HTML?",
      objective: "Memahami dasar elemen HTML",
      content: "# Materi HTML",
      codeExample: "<h1>Halo</h1>",
      starterCode: "<h1>...</h1>",
      youtubeId: null,
      version: "1.0.0",
      order: 1,
      module: {
        id: "mod_1",
        slug: "pengenalan-html",
        title: "Pengenalan HTML",
        order: 1,
        course: {
          id: "crs_1",
          slug: "html-dasar",
          title: "HTML Dasar",
          level: "BEGINNER",
        },
      },
      exercises: [
        {
          id: "ex_1",
          slug: "heading-pertama",
          title: "Membuat Heading",
          type: "HTML",
          order: 1,
        },
      ],
    });

    const req = new NextRequest("http://localhost:3000/api/lessons/apa-itu-html");
    const res = await GET(req, { params: Promise.resolve({ slug: "apa-itu-html" }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.lesson.slug).toBe("apa-itu-html");
    expect(json.lesson.exercises[0].tests).toBeUndefined();
  });
});

