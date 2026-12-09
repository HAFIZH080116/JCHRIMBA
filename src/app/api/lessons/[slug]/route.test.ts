import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchLimiter } from "@/lib/rate-limit";
import { checkCoursePrerequisites } from "@/lib/course-prerequisites";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    lesson: {
      findFirst: vi.fn(),
    },
  },
}));

vi.mock("@/lib/course-prerequisites", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    checkCoursePrerequisites: vi.fn(),
  };
});

const mockFindFirst = db.lesson.findFirst as unknown as ReturnType<typeof vi.fn>;
const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockCheckPrereqs = checkCoursePrerequisites as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/lessons/[slug] (SEC-08 Safe Public & Prerequisite-Gated Lesson API)", () => {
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

  it("mengembalikan detail pelajaran fondasi beserta metadata latihan tanpa ExerciseTest", async () => {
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

  it("memblokir akses materi proyek-akhir-web dengan HTTP 403 bila prasyarat belum terpenuhi", async () => {
    mockFindFirst.mockResolvedValueOnce({
      id: "les_cap_1",
      slug: "proyek-kerangka-aplikasi",
      title: "Kerangka Aplikasi",
      objective: "Merakit proyek",
      content: "# Rahasia Proyek",
      module: {
        id: "mod_cap",
        slug: "bab-1",
        title: "Bab 1",
        order: 1,
        course: {
          id: "crs_4",
          slug: "proyek-akhir-web",
          title: "Proyek Akhir",
          level: "INTERMEDIATE",
        },
      },
      exercises: [],
    });
    mockAuth.mockResolvedValueOnce(null);
    mockCheckPrereqs.mockResolvedValueOnce({ isLocked: true });

    const req = new NextRequest("http://localhost:3000/api/lessons/proyek-kerangka-aplikasi");
    const res = await GET(req, {
      params: Promise.resolve({ slug: "proyek-kerangka-aplikasi" }),
    });
    expect(res.status).toBe(403);
  });
});
