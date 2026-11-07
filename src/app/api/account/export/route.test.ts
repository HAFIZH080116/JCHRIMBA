import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { accountLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: vi.fn(),
    },
    enrollment: {
      findMany: vi.fn(),
    },
    lessonProgress: {
      findMany: vi.fn(),
    },
    exerciseSubmission: {
      findMany: vi.fn(),
    },
  },
}));

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockUserFindUnique = db.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockEnrollmentFindMany = db.enrollment.findMany as unknown as ReturnType<typeof vi.fn>;
const mockProgressFindMany = db.lessonProgress.findMany as unknown as ReturnType<typeof vi.fn>;
const mockSubmissionFindMany = db.exerciseSubmission.findMany as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/account/export (OWASP A01/A02 Account Data Portability)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accountLimiter.clear();
  });

  it("mengembalikan 401 jika belum login", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/account/export");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("mengembalikan arsip JSON terisolasi milik session.user.id tanpa passwordHash", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_export_1" } });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_export_1",
      name: "Rimba Pratama",
      email: "rimba@jchrimba.dev",
      role: "USER",
      createdAt: new Date("2026-10-20T00:00:00Z"),
    });
    mockEnrollmentFindMany.mockResolvedValueOnce([
      {
        id: "enr_abc12345",
        courseId: "crs_1",
        enrolledAt: new Date("2026-10-20T00:00:00Z"),
        completedAt: new Date("2026-10-25T00:00:00Z"),
        course: { slug: "html-dasar", title: "HTML Dasar", level: "BEGINNER" },
      },
    ]);
    mockProgressFindMany.mockResolvedValueOnce([
      {
        lessonId: "les_1",
        completed: true,
        completedAt: new Date("2026-10-25T00:00:00Z"),
        lastViewedAt: new Date("2026-10-25T00:00:00Z"),
        lesson: {
          slug: "apa-itu-html",
          title: "Apa Itu HTML?",
          module: {
            title: "Pengenalan HTML",
            course: { slug: "html-dasar", title: "HTML Dasar" },
          },
        },
      },
    ]);
    mockSubmissionFindMany.mockResolvedValueOnce([
      {
        id: "sub_1",
        exerciseId: "ex_1",
        score: 100,
        passed: true,
        testsPassed: 2,
        testsTotal: 2,
        hintsUsed: 0,
        codeHtml: "<h1>Halo</h1>",
        codeCss: "",
        codeJs: "",
        submittedAt: new Date("2026-10-25T00:00:00Z"),
      },
    ]);

    const req = new NextRequest("http://localhost:3000/api/account/export");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain(
      'filename="jchrimba-akun-data.json"'
    );
    expect(json.account.email).toBe("rimba@jchrimba.dev");
    expect(json.account.passwordHash).toBeUndefined();
    expect(json.certificates).toHaveLength(1);
    expect(json.gamification.totalXp).toBeGreaterThan(0);
  });
});

