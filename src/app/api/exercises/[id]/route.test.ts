import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    exercise: {
      findFirst: vi.fn(),
    },
  },
}));

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockFindFirst = db.exercise.findFirst as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/exercises/[id] (Auth & SEC-08 Safe Exercise Detail API)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
  });

  it("mengembalikan 401 jika pengguna belum login", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/exercises/ex_1");
    const res = await GET(req, { params: Promise.resolve({ id: "ex_1" }) });
    expect(res.status).toBe(401);
  });

  it("mengembalikan 400 jika format ID latihan tidak valid", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "user_1" } });
    const req = new NextRequest("http://localhost:3000/api/exercises/id$buruk!");
    const res = await GET(req, { params: Promise.resolve({ id: "id$buruk!" }) });
    expect(res.status).toBe(400);
  });

  it("mengembalikan detail latihan dengan deskripsi tes publik tanpa checkConfig (SEC-08)", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "user_1" } });
    mockFindFirst.mockResolvedValueOnce({
      id: "ex_1",
      slug: "heading-html",
      title: "Membuat Heading",
      instructions: "Buat elemen h1",
      starterCode: "<h1></h1>",
      type: "HTML",
      maxCodeBytes: 51200,
      order: 1,
      lesson: {
        id: "les_1",
        slug: "apa-itu-html",
        title: "Apa Itu HTML?",
        module: {
          id: "mod_1",
          slug: "pengenalan-html",
          title: "Pengenalan HTML",
          course: {
            id: "crs_1",
            slug: "html-dasar",
            title: "HTML Dasar",
          },
        },
      },
      tests: [
        {
          id: "test_1",
          slug: "h1-exists",
          description: "Ada elemen h1",
          order: 1,
        },
      ],
    });

    const req = new NextRequest("http://localhost:3000/api/exercises/ex_1");
    const res = await GET(req, { params: Promise.resolve({ id: "ex_1" }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.exercise.id).toBe("ex_1");
    expect(json.exercise.tests).toHaveLength(1);
    expect(json.exercise.tests[0].checkConfig).toBeUndefined();
  });
});

