import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncCourseCompletion } from "@/lib/course-completion";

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

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockFindLesson = db.lesson.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockUpsertEnrollment = db.enrollment.upsert as unknown as ReturnType<typeof vi.fn>;
const mockUpsertProgress = db.lessonProgress.upsert as unknown as ReturnType<typeof vi.fn>;
const mockFindProgressMany = db.lessonProgress.findMany as unknown as ReturnType<typeof vi.fn>;
const mockSyncCompletion = syncCourseCompletion as unknown as ReturnType<typeof vi.fn>;

describe("/api/progress (OWASP A01 Ownership & Progress Tracking)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it("POST menyimpan progres hanya untuk session.user.id dan menyinkronkan kelulusan kursus", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_owner" } });
    mockFindLesson.mockResolvedValueOnce({
      id: "cm00000000000000000000001",
      module: { courseId: "crs_html" },
    });
    mockUpsertEnrollment.mockResolvedValueOnce({});
    mockUpsertProgress.mockResolvedValueOnce({
      userId: "usr_owner",
      lessonId: "cm00000000000000000000001",
      completed: true,
    });
    mockSyncCompletion.mockResolvedValueOnce({
      courseCompleted: false,
      enrollmentId: "enr_1",
      totalPublishedLessons: 6,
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

