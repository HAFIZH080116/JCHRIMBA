import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildCertificateCode, syncCourseCompletion } from "./course-completion";
import { db } from "@/lib/db";

vi.mock("@/lib/db", () => ({
  db: {
    lesson: { count: vi.fn() },
    lessonProgress: { count: vi.fn() },
    enrollment: {
      findUnique: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
  },
}));

describe("course-completion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("generates deterministic JCH-<TRACK>-<8HEX> certificate codes", () => {
    const codeHtml = buildCertificateCode("cm9abc123", "html-dasar");
    const codeJs = buildCertificateCode("cm9abc123", "javascript-dasar");

    expect(codeHtml).toMatch(/^JCH-HTML-[0-9A-F]{8}$/);
    expect(codeJs).toMatch(/^JCH-JS-[0-9A-F]{8}$/);
    expect(buildCertificateCode("cm9abc123", "html-dasar")).toBe(codeHtml);
    expect(buildCertificateCode("cm9xyz999", "html-dasar")).not.toBe(codeHtml);
  });

  it("stamps Enrollment.completedAt when all published lessons are completed", async () => {
    const stampedDate = new Date("2026-10-30T12:00:00.000Z");
    vi.mocked(db.lesson.count).mockResolvedValueOnce(5);
    vi.mocked(db.lessonProgress.count).mockResolvedValueOnce(5);
    vi.mocked(db.enrollment.findUnique).mockResolvedValueOnce({
      id: "enr_1",
      completedAt: null,
    } as never);
    vi.mocked(db.enrollment.update).mockResolvedValueOnce({
      id: "enr_1",
      completedAt: stampedDate,
    } as never);

    const status = await syncCourseCompletion("usr_1", "crs_1");
    expect(status.courseCompleted).toBe(true);
    expect(status.enrollmentId).toBe("enr_1");
    expect(status.completedAt).toEqual(stampedDate);
    expect(db.enrollment.update).toHaveBeenCalledTimes(1);
  });

  it("does not overwrite existing completedAt or mark incomplete courses as done", async () => {
    vi.mocked(db.lesson.count).mockResolvedValueOnce(5);
    vi.mocked(db.lessonProgress.count).mockResolvedValueOnce(3);
    vi.mocked(db.enrollment.findUnique).mockResolvedValueOnce({
      id: "enr_2",
      completedAt: null,
    } as never);

    const incomplete = await syncCourseCompletion("usr_1", "crs_1");
    expect(incomplete.courseCompleted).toBe(false);
    expect(incomplete.completedAt).toBeNull();
    expect(db.enrollment.update).not.toHaveBeenCalled();
  });
});
