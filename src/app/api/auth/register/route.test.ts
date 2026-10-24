import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { registerLimiter } from "@/lib/rate-limit";
import bcrypt from "bcryptjs";

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn().mockResolvedValue("hashed_secret_123"),
    compare: vi.fn().mockResolvedValue(true),
  },
}));

const mockFindUnique = db.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockCreate = db.user.create as unknown as ReturnType<typeof vi.fn>;

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    registerLimiter.clear();
  });

  it("mengembalikan 400 jika format data tidak valid", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "invalid-email", password: "123" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.message).toBe("Data tidak valid. Periksa kembali isian kamu.");
  });

  it("mengembalikan 409 jika email sudah terdaftar", async () => {
    mockFindUnique.mockResolvedValueOnce({ id: "user-existing" });

    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Budi Santoso",
        email: "budi@example.com",
        password: "Password123!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.message).toBe("Akun dengan email ini sudah terdaftar.");
    expect(bcrypt.hash).toHaveBeenCalled(); // SEC-11 constant-time verification
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("membuat user baru dan mengembalikan 201 jika data valid", async () => {
    mockFindUnique.mockResolvedValueOnce(null);
    mockCreate.mockResolvedValueOnce({ id: "new-user-1" });

    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Siti Rahma",
        email: "siti@example.com",
        password: "Password123!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.message).toBe("Akun berhasil dibuat.");
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: "Siti Rahma",
          email: "siti@example.com",
          role: "USER",
        }),
      })
    );
  });

  it("mengembalikan 429 jika melebihi rate limit 5 request per menit", async () => {
    mockFindUnique.mockResolvedValue(null);
    mockCreate.mockResolvedValue({ id: "user-id" });

    const makeRequest = () =>
      POST(
        new NextRequest("http://localhost:3000/api/auth/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "198.51.100.1",
          },
          body: JSON.stringify({
            name: "Tester",
            email: "test@example.com",
            password: "Password123!",
          }),
        })
      );

    // Kirim 5 request yang sukses
    for (let i = 0; i < 5; i++) {
      const res = await makeRequest();
      expect(res.status).toBe(201);
    }

    // Request ke-6 harus di-rate-limit (429)
    const blockedRes = await makeRequest();
    expect(blockedRes.status).toBe(429);
    const body = await blockedRes.json();
    expect(body.message).toContain("Terlalu banyak permintaan");
    expect(blockedRes.headers.get("Retry-After")).toBeTruthy();
  });
});
