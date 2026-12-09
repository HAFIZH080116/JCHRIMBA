import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncCourseCompletion } from "@/lib/course-completion";
import { checkCoursePrerequisites } from "@/lib/course-prerequisites";
import { progressLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    lesson: {
      findUnique: vi.fn(),
    },
    enrollment: {
      upsert: vi.fn(),
    },
    lessonProgress: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/course-completion", () => ({
  syncCourseCompletion: vi.fn(),
}));

vi.mock("@/lib/course-prerequisites", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    checkCoursePrerequisites: vi.fn(),
  };
});

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockFindLesson = db.lesson.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockUpsertEnrollment = db.enrollment.upsert as unknown as ReturnType<typeof vi.fn>;
const mockUpsertProgress = db.lessonProgress.upsert as unknown as ReturnType<typeof vi.fn>;
const mockFindUniqueProgress = db.lessonProgress.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockFindProgressMany = db.lessonProgress.findMany as unknown as ReturnType<typeof vi.fn>;
const mockSyncCompletion = syncCourseCompletion as unknown as ReturnType<typeof vi.fn>;
const mockCheckPrereqs = checkCoursePrerequisites as unknown as ReturnType<typeof vi.fn>;

describe("/api/progress (OWASP A01 Ownership, Rate Limit & Prerequisite Gate)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    progressLimiter.clear();
  });

  it("POST mengembalikan 401 jika belum login", async () => {
    mockAuth.mockResolvedValueOnce(null);

    const req = new NextRequest("http://localhost:3000/api/progress", {
      method: "POST",
      body: JSON.stringify({ lessonId: "cm00000000000000000000001", completed: true }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("POST menolak penyimpanan progres kursus terkunci (proyek-akhir-web) dengan HTTP 403", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_bypass" } });
    mockFindLesson.mockResolvedValueOnce({
      id: "cm00000000000000000000099",
      published: true,
      module: {
        courseId: "crs_proyek",
        course: { slug: "proyek-akhir-web", published: true },
      },
    });
    mockCheckPrereqs.mockResolvedValueOnce({ isLocked: true });

    const req = new NextRequest("http://localhost:3000/api/progress", {
      method: "POST",
      body: JSON.stringify({ lessonId: "cm00000000000000000000099", completed: true }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockUpsertProgress).not.toHaveBeenCalled();
  });

  it("POST menyimpan progres hanya untuk session.user.id dan menyinkronkan kelulusan kursus", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_owner" } });
    mockFindLesson.mockResolvedValueOnce({
      id: "cm00000000000000000000001",
      published: true,
      module: { courseId: "crs_html", course: { slug: "html-dasar", published: true } },
    });
    mockUpsertEnrollment.mockResolvedValueOnce({});
    mockFindUniqueProgress.mockResolvedValueOnce(null);
    mockUpsertProgress.mockResolvedValueOnce({
      userId: "usr_owner",
      lessonId: "cm00000000000000000000001",
      completed: true,
    });
    mockSyncCompletion.mockResolvedValueOnce({
      courseCompleted: false,
      enrollmentId: "enr_1",
      totalLessons: 6,
      completedLessons: 2,
    });

    const req = new NextRequest("http://localhost:3000/api/progress", {
      method: "POST",
      body: JSON.stringify({
        userId: "usr_victim_spoof",
        lessonId: "cm00000000000000000000001",
        completed: true,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockUpsertProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_lessonId: {
            userId: "usr_owner",
            lessonId: "cm00000000000000000000001",
          },
        },
      })
    );
  });

  it("GET memfilter progres berdasarkan userId sesi aktif dan menolak query kosong dengan 400", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_owner" } });
    const badReq = new NextRequest("http://localhost:3000/api/progress");
    const badRes = await GET(badReq);
    expect(badRes.status).toBe(400);

    mockAuth.mockResolvedValueOnce({ user: { id: "usr_owner" } });
    mockFindProgressMany.mockResolvedValueOnce([
      { lessonId: "les_1", completed: true, completedAt: new Date().toISOString() },
    ]);

    const okReq = new NextRequest("http://localhost:3000/api/progress?courseId=crs_html");
    const okRes = await GET(okReq);
    expect(okRes.status).toBe(200);
    expect(mockFindProgressMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "usr_owner",
          lesson: { module: { courseId: "crs_html" } },
        },
      })
    );
  });
});
