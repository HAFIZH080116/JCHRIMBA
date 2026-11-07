import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { db } from "@/lib/db";
import { searchLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/db", () => ({
  db: {
    $queryRaw: vi.fn(),
  },
}));

const mockQueryRaw = db.$queryRaw as unknown as ReturnType<typeof vi.fn>;

describe("GET /api/health (Operational Health Probe & Safe Error Handling)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
  });

  it("mengembalikan 200 ok saat koneksi PostgreSQL sehat", async () => {
    mockQueryRaw.mockResolvedValueOnce([{ "?column?": 1 }]);

    const req = new NextRequest("http://localhost:3000/api/health");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.status).toBe("ok");
    expect(json.database).toBe("connected");
  });

  it("mengembalikan 503 degraded tanpa membocorkan detail kredensial saat database gagal dihubungi", async () => {
    const spyErr = vi.spyOn(console, "error").mockImplementation(() => {});
    mockQueryRaw.mockRejectedValueOnce(new Error("FATAL: password authentication failed"));

    const req = new NextRequest("http://localhost:3000/api/health");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.status).toBe("degraded");
    expect(json.database).toBe("unreachable");
    expect(JSON.stringify(json)).not.toContain("password");
    spyErr.mockRestore();
  });
});

