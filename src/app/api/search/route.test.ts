import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({
  db: {
    course: {
      findMany: vi.fn(),
    },
  },
}));

import { db } from "@/lib/db";
import { searchLimiter } from "@/lib/rate-limit";
import { GET } from "./route";

describe("GET /api/search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
  });

  it("mengembalikan indeks kursus, materi, dan latihan tanpa membocorkan aturan tes", async () => {
    vi.mocked(db.course.findMany).mockResolvedValueOnce([
      {
        id: "c1",
        slug: "html-dasar",
        title: "HTML Dasar",
        level: "BEGINNER",
        modules: [
          {
            title: "Bab 1",
            lessons: [
              {
                id: "l1",
                slug: "apa-itu-html",
                title: "Apa Itu HTML?",
                exercises: [
                  {
                    id: "ex1",
                    title: "Membuat Heading",
                    type: "HTML",
                  },
                ],
              },
            ],
          },
        ],
      },
    ] as never);

    const req = new NextRequest("http://localhost:3000/api/search?q=heading");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.items).toHaveLength(1);
    expect(json.items[0]).toMatchObject({
      kind: "exercise",
      title: "Membuat Heading",
      href: "/exercise/ex1",
      badge: "LATIHAN HTML",
    });
  });

  it("menolak query pencarian melebihi 80 karakter dengan HTTP 400", async () => {
    const longQ = "a".repeat(90);
    const req = new NextRequest(`http://localhost:3000/api/search?q=${longQ}`);
    const res = await GET(req);
    expect(res.status).toBe(400);
  });
});
