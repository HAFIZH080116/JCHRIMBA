import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { submissionLimiter } from "@/lib/rate-limit";
import { syncCourseCompletion } from "@/lib/course-completion";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    exercise: {
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    exerciseSubmission: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    enrollment: {
      upsert: vi.fn(),
    },
    lessonProgress: {
      upsert: vi.fn(),
    },
  },
}));

vi.mock("@/lib/course-completion", () => ({
  syncCourseCompletion: vi.fn(),
}));

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockFindExercise = db.exercise.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockCountExercises = db.exercise.count as unknown as ReturnType<typeof vi.fn>;
const mockCreateSubmission = db.exerciseSubmission.create as unknown as ReturnType<typeof vi.fn>;
const mockFindPassedSubmissions = db.exerciseSubmission.findMany as unknown as ReturnType<typeof vi.fn>;
const mockUpsertEnrollment = db.enrollment.upsert as unknown as ReturnType<typeof vi.fn>;
const mockUpsertProgress = db.lessonProgress.upsert as unknown as ReturnType<typeof vi.fn>;
const mockSyncCompletion = syncCourseCompletion as unknown as ReturnType<typeof vi.fn>;

const sampleExercise = {
  id: "ex_html_1",
  lessonId: "les_1",
  maxCodeBytes: 1024,
  tests: [
    {
      id: "tst_1",
      slug: "has-h1",
      description: "Memiliki elemen h1",
      checkType: "ELEMENT_EXISTS",
      checkConfig: { selector: "h1" },
      order: 1,
    },
  ],
  lesson: {
    id: "les_1",
    module: {
      id: "mod_1",
      courseId: "crs_1",
      course: { id: "crs_1", slug: "html-dasar" },
    },
  },
};

describe("POST /api/exercise/[id]/submit (SEC-03, SEC-07, SEC-12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    submissionLimiter.clear();
  });

  it("mengembalikan 401 jika pengguna belum login", async () => {
    mockAuth.mockResolvedValueOnce(null);

    const req = new NextRequest("http://localhost:3000/api/exercise/ex_html_1/submit", {
      method: "POST",
      body: JSON.stringify({ codeHtml: "<h1>Halo</h1>" }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: "ex_html_1" }) });
    expect(res.status).toBe(401);
    expect(mockFindExercise).not.toHaveBeenCalled();
  });

  it("menolak request jika exerciseId pada body berbeda dengan parameter rute (HTTP 400)", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_1" } });

    const req = new NextRequest("http://localhost:3000/api/exercise/ex_html_1/submit", {
      method: "POST",
      body: JSON.stringify({ exerciseId: "ex_lain", codeHtml: "<h1>Halo</h1>" }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: "ex_html_1" }) });
    expect(res.status).toBe(400);
  });

  it("mengembalikan 413 jika ukuran kode melebihi maxCodeBytes latihan (SEC-12)", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_1" } });
    mockFindExercise.mockResolvedValueOnce(sampleExercise);

    const oversizedHtml = "<h1>" + "A".repeat(1200) + "</h1>";
    const req = new NextRequest("http://localhost:3000/api/exercise/ex_html_1/submit", {
      method: "POST",
      body: JSON.stringify({ codeHtml: oversizedHtml }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: "ex_html_1" }) });
    expect(res.status).toBe(413);
    expect(mockCreateSubmission).not.toHaveBeenCalled();
  });

  it("menghitung skor secara otoritatif di server dan mengabaikan klaim skor palsu dari klien (SEC-07)", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_1" } });
    mockFindExercise.mockResolvedValueOnce(sampleExercise);
    mockCreateSubmission.mockResolvedValueOnce({ id: "sub_99" });
    mockUpsertEnrollment.mockResolvedValueOnce({});
    mockCountExercises.mockResolvedValueOnce(1);
    mockFindPassedSubmissions.mockResolvedValueOnce([]);

    // Klien mencoba mengirim score: 100 & passed: true palsu namun kode HTML tidak memiliki <h1>
    const req = new NextRequest("http://localhost:3000/api/exercise/ex_html_1/submit", {
      method: "POST",
      body: JSON.stringify({
        codeHtml: "<p>Tanpa heading</p>",
        score: 100,
        passed: true,
      }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: "ex_html_1" }) });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.passed).toBe(false);
    expect(data.score).toBe(0);
    expect(mockCreateSubmission).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "usr_1",
          exerciseId: "ex_html_1",
          score: 0,
          passed: false,
        }),
      })
    );
  });

  it("menandai pelajaran selesai dan menyinkronkan sertifikat saat seluruh tes latihan lulus", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "usr_1" } });
    mockFindExercise.mockResolvedValueOnce(sampleExercise);
    mockCreateSubmission.mockResolvedValueOnce({ id: "sub_100" });
    mockUpsertEnrollment.mockResolvedValueOnce({});
    mockCountExercises.mockResolvedValueOnce(1);
    mockFindPassedSubmissions.mockResolvedValueOnce([{ exerciseId: "ex_html_1" }]);
    mockUpsertProgress.mockResolvedValueOnce({});
    mockSyncCompletion.mockResolvedValueOnce({
      courseCompleted: true,
      enrollmentId: "enr_cert_1",
      totalPublishedLessons: 5,
      completedLessons: 5,
    });

    const req = new NextRequest("http://localhost:3000/api/exercise/ex_html_1/submit", {
      method: "POST",
      body: JSON.stringify({
        codeHtml: "<h1>Judul Utama</h1>",
        hintsUsed: 1,
      }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: "ex_html_1" }) });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.passed).toBe(true);
    expect(data.score).toBe(100);
    expect(data.lessonCompleted).toBe(true);
    expect(data.courseCompleted).toBe(true);
    expect(data.certificateId).toBe("enr_cert_1");
  });

  it("membatasi frekuensi evaluasi dengan HTTP 429 saat melampaui 30 request/menit (SEC-03)", async () => {
    for (let i = 0; i < 30; i++) {
      submissionLimiter.check("usr_flood:198.51.100.77");
    }

    mockAuth.mockResolvedValueOnce({ user: { id: "usr_flood" } });
    const req = new NextRequest("http://localhost:3000/api/exercise/ex_html_1/submit", {
      method: "POST",
      headers: { "x-forwarded-for": "198.51.100.77" },
      body: JSON.stringify({ codeHtml: "<h1>Halo</h1>" }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: "ex_html_1" }) });
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeDefined();
  });
});

