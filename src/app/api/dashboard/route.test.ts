import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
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
const mockEnrollmentFindMany = db.enrollment.findMany as unknown as ReturnType<typeof vi.fn>;
const mockProgressFindMany = db.lessonProgress.findMany as unknown as ReturnType<typeof vi.fn>;
const mockSubmissionFindMany = db.exerciseSubmission.findMany as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/dashboard (OWASP A01 User-Isolated Telemetry API)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mengembalikan 401 jika belum login", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("mengembalikan ringkasan statistik, progres kursus, dan kode sertifikat milik session.user.id", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "user_a" } });
    mockEnrollmentFindMany.mockResolvedValueOnce([
      {
        id: "enr_12345678",
        userId: "user_a",
        courseId: "crs_1",
        enrolledAt: new Date("2026-10-20T00:00:00Z"),
        completedAt: new Date("2026-10-25T00:00:00Z"),
        course: {
          id: "crs_1",
          slug: "html-dasar",
          title: "HTML Dasar",
          level: "BEGINNER",
          modules: [
            {
              lessons: [
                { id: "les_1", slug: "apa-itu-html", title: "Apa Itu HTML?" },
                { id: "les_2", slug: "struktur-html", title: "Struktur HTML" },
              ],
            },
          ],
        },
      },
    ]);
    mockProgressFindMany.mockResolvedValueOnce([
      { lessonId: "les_1" },
      { lessonId: "les_2" },
    ]);
    mockSubmissionFindMany
      .mockResolvedValueOnce([{ exerciseId: "ex_1" }])
      .mockResolvedValueOnce([
        {
          id: "sub_1",
          exerciseId: "ex_1",
          score: 100,
          passed: true,
          testsTotal: 2,
          testsPassed: 2,
          hintsUsed: 0,
          submittedAt: new Date("2026-10-25T00:00:00Z"),
        },
      ]);

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mockEnrollmentFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user_a" } })
    );
    expect(json.stats).toEqual({
      enrolledCourses: 1,
      completedLessons: 2,
      passedExercises: 1,
      earnedCertificates: 1,
    });
    expect(json.enrollments[0].progressPercent).toBe(100);
    expect(json.enrollments[0].certificateCode).toContain("JCH-");
    expect(json.recentSubmissions).toHaveLength(1);
  });
});

