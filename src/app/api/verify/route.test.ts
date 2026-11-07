import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { verifyCertificateByCodeOrId } from "@/lib/course-completion";
import { searchLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/course-completion", () => ({
  verifyCertificateByCodeOrId: vi.fn(),
}));

const mockVerify = verifyCertificateByCodeOrId as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/verify?code= (Public Certificate Verification API)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
  });

  it("mengembalikan 400 jika query code kosong atau terlalu pendek", async () => {
    const req = new NextRequest("http://localhost:3000/api/verify?code=ab");
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it("mengembalikan 404 valid: false jika sertifikat tidak ditemukan", async () => {
    mockVerify.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/verify?code=JCH-HTML-00000000");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.valid).toBe(false);
  });

  it("mengembalikan 200 valid: true beserta metadata publik tanpa email", async () => {
    mockVerify.mockResolvedValueOnce({
      certificateCode: "JCH-HTML-8F29A1C0",
      enrollmentId: "enr_8f29a1c0",
      recipientName: "Rimba Pratama",
      courseSlug: "html-dasar",
      courseTitle: "HTML Dasar",
      completedAt: new Date("2026-10-25T00:00:00Z"),
      completedLessons: 7,
      totalLessons: 7,
      passedExercisesCount: 7,
    });

    const req = new NextRequest("http://localhost:3000/api/verify?code=JCH-HTML-8F29A1C0");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.valid).toBe(true);
    expect(json.certificate.recipientName).toBe("Rimba Pratama");
    expect(json.certificate.email).toBeUndefined();
  });
});
