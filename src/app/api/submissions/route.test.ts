import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "./route";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    exerciseSubmission: {
      findMany: vi.fn(),
    },
  },
}));

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockFindMany = db.exerciseSubmission.findMany as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/submissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mengembalikan 401 jika pengguna belum login", async () => {
    mockAuth.mockResolvedValueOnce(null);

    const req = new NextRequest("http://localhost:3000/api/submissions");
    const res = await GET(req);

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.message).toBe("Harus login dulu.");
    expect(db.exerciseSubmission.findMany).not.toHaveBeenCalled();
  });

  it("mengembalikan daftar submission milik pengguna", async () => {
    mockAuth.mockResolvedValueOnce({
      user: { id: "user-123", email: "user@test.com" },
    });

    const mockSubmissions = [
      {
        id: "sub-1",
        exerciseId: "ex-1",
        score: 100,
        passed: true,
        testsTotal: 2,
        testsPassed: 2,
        hintsUsed: 0,
        codeHtml: "<h1>Halo</h1>",
        codeCss: "",
        codeJs: "",
        testResults: [],
        submittedAt: new Date().toISOString(),
        exercise: {
          id: "ex-1",
          slug: "heading-html",
          title: "Membuat Heading",
          type: "HTML",
          lesson: {
            id: "les-1",
            slug: "tag-heading",
            title: "Tag Heading",
            module: {
              id: "mod-1",
              title: "HTML Dasar",
              course: {
                id: "course-1",
                slug: "html-dasar",
                title: "HTML Dasar",
              },
            },
          },
        },
      },
    ];

    mockFindMany.mockResolvedValueOnce(mockSubmissions);

    const req = new NextRequest("http://localhost:3000/api/submissions");
    const res = await GET(req);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.submissions).toEqual(mockSubmissions);
    expect(db.exerciseSubmission.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-123" },
        take: 20,
      })
    );
  });

  it("memfilter berdasarkan exerciseId dan limit bila diberikan", async () => {
    mockAuth.mockResolvedValueOnce({
      user: { id: "user-123", email: "user@test.com" },
    });

    mockFindMany.mockResolvedValueOnce([]);

    const req = new NextRequest(
      "http://localhost:3000/api/submissions?exerciseId=ex-999&limit=5"
    );
    const res = await GET(req);

    expect(res.status).toBe(200);
    expect(db.exerciseSubmission.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-123", exerciseId: "ex-999" },
        take: 5,
      })
    );
  });

  it("mengembalikan 500 jika terjadi kegagalan database", async () => {
    mockAuth.mockResolvedValueOnce({
      user: { id: "user-123", email: "user@test.com" },
    });

    mockFindMany.mockRejectedValueOnce(new Error("Database connection lost"));

    const req = new NextRequest("http://localhost:3000/api/submissions");
    const res = await GET(req);

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.message).toBe("Terjadi kesalahan server. Silakan coba lagi.");
  });
});
