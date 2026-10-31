import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  buildCertificateCode,
  syncCourseCompletion,
  parseCertificateQueryInput,
  verifyCertificateByCodeOrId,
} from "./course-completion";
import { db } from "@/lib/db";

vi.mock("@/lib/db", () => ({
  db: {
    lesson: { count: vi.fn() },
    lessonProgress: { count: vi.fn() },
    exerciseSubmission: { findMany: vi.fn() },
    enrollment: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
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

  it("parses serial codes, certificate URLs, and rejects malformed inputs", () => {
    expect(parseCertificateQueryInput("  jch-proyek-a1b2c3d4 ")).toEqual({
      kind: "serial",
      value: "JCH-PROYEK-A1B2C3D4",
      trackTag: "PROYEK",
    });
    expect(
      parseCertificateQueryInput("https://jchrimba.dev/certificates/cm9cert12345?ref=cv")
    ).toEqual({
      kind: "id",
      value: "cm9cert12345",
    });
    expect(parseCertificateQueryInput("<script>alert(1)</script>")).toBeNull();
    expect(parseCertificateQueryInput("JCH-HTML-ZZZZZZZZ")).toBeNull();
  });

  it("verifies an authentic certificate by its deterministic serial code", async () => {
    const expectedCode = buildCertificateCode("enr_proyek_1", "proyek-akhir-web");
    const completedDate = new Date("2026-10-31T01:00:00.000Z");

    vi.mocked(db.enrollment.findMany).mockResolvedValueOnce([
      {
        id: "enr_proyek_1",
        userId: "usr_9",
        courseId: "crs_4",
        completedAt: completedDate,
        user: { name: "Rimba Pratama" },
        course: {
          slug: "proyek-akhir-web",
          title: "Proyek Akhir: Aplikasi Web Interaktif",
          level: "INTERMEDIATE",
        },
      },
    ] as never);

    vi.mocked(db.lesson.count).mockResolvedValueOnce(3);
    vi.mocked(db.lessonProgress.count).mockResolvedValueOnce(3);
    vi.mocked(db.enrollment.findUnique).mockResolvedValueOnce({
      id: "enr_proyek_1",
      completedAt: completedDate,
    } as never);
    vi.mocked(db.exerciseSubmission.findMany).mockResolvedValueOnce([
      { exerciseId: "ex_1" },
      { exerciseId: "ex_2" },
      { exerciseId: "ex_3" },
    ] as never);

    const verified = await verifyCertificateByCodeOrId(expectedCode.toLowerCase());
    expect(verified).not.toBeNull();
    expect(verified?.certificateCode).toBe(expectedCode);
    expect(verified?.recipientName).toBe("Rimba Pratama");
    expect(verified?.passedExercisesCount).toBe(3);
  });
});
