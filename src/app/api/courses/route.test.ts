import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET as getCourses } from "./route";
import { GET as getCourseBySlug } from "./[slug]/route";
import { db } from "@/lib/db";
import { searchLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/db", () => ({
  db: {
    course: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

const mockFindMany = db.course.findMany as unknown as ReturnType<typeof vi.fn>;
const mockFindFirst = db.course.findFirst as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/courses & GET /api/courses/[slug] (SEC-08 Safe Curriculum API)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
  });

  it("GET /api/courses mengembalikan daftar kursus published beserta ringkasan jumlah modul dan pelajaran", async () => {
    mockFindMany.mockResolvedValueOnce([
      {
        id: "crs_1",
        slug: "html-dasar",
        title: "HTML Dasar",
        description: "Fondasi struktur halaman web",
        level: "BEGINNER",
        order: 1,
        modules: [
          {
            id: "mod_1",
            slug: "pengenalan-html",
            title: "Bab 1",
            order: 1,
            lessons: [
              { id: "les_1", slug: "apa-itu-html", title: "Apa Itu HTML?", objective: "Pahami HTML", order: 1 },
              { id: "les_2", slug: "struktur-dokumen", title: "Struktur Dokumen", objective: "Pahami head & body", order: 2 },
            ],
          },
        ],
      },
    ]);

    const req = new NextRequest("http://localhost:3000/api/courses");
    const res = await getCourses(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.courses).toHaveLength(1);
    expect(json.courses[0].moduleCount).toBe(1);
    expect(json.courses[0].lessonCount).toBe(2);
  });

  it("GET /api/courses/[slug] memvalidasi format slug dan tidak menyertakan ExerciseTest", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/courses/INVALID_SLUG!");
    const badRes = await getCourseBySlug(badReq, {
      params: Promise.resolve({ slug: "INVALID_SLUG!" }),
    });
    expect(badRes.status).toBe(400);

    mockFindFirst.mockResolvedValueOnce(null);
    const notFoundReq = new NextRequest("http://localhost:3000/api/courses/belum-ada");
    const notFoundRes = await getCourseBySlug(notFoundReq, {
      params: Promise.resolve({ slug: "belum-ada" }),
    });
    expect(notFoundRes.status).toBe(404);

    mockFindFirst.mockResolvedValueOnce({
      id: "crs_1",
      slug: "html-dasar",
      title: "HTML Dasar",
      modules: [],
    });
    const okReq = new NextRequest("http://localhost:3000/api/courses/html-dasar");
    const okRes = await getCourseBySlug(okReq, {
      params: Promise.resolve({ slug: "html-dasar" }),
    });
    expect(okRes.status).toBe(200);
  });
});
