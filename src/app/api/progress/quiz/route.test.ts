import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    lesson: { findUnique: vi.fn() },
    lessonProgress: { findUnique: vi.fn(), upsert: vi.fn() },
  },
}));

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

describe("POST /api/progress/quiz", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when user is not authenticated", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const req = new Request("http://localhost/api/progress/quiz", {
      method: "POST",
      body: JSON.stringify({ lessonSlug: "apa-itu-html", correctCount: 2, totalQuestions: 2 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 when correctCount exceeds totalQuestions", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "u1" } } as never);
    const req = new Request("http://localhost/api/progress/quiz", {
      method: "POST",
      body: JSON.stringify({ lessonSlug: "apa-itu-html", correctCount: 5, totalQuestions: 2 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("upserts quiz progress and marks mastered when all answers are correct", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "u1" } } as never);
    vi.mocked(db.lesson.findUnique).mockResolvedValue({ id: "l1" } as never);
    vi.mocked(db.lessonProgress.findUnique).mockResolvedValue(null as never);
    vi.mocked(db.lessonProgress.upsert).mockResolvedValue({
      quizScore: 2,
      quizTotal: 2,
      quizMastered: true,
    } as never);

    const req = new Request("http://localhost/api/progress/quiz", {
      method: "POST",
      body: JSON.stringify({ lessonSlug: "apa-itu-html", correctCount: 2, totalQuestions: 2 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.progress.quizMastered).toBe(true);
  });
});
