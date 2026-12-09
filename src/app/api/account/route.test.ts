import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { PATCH, DELETE } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { accountLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
  DUMMY_BCRYPT_HASH: "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oL5v5zW2G",
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    feedbackReport: {
      updateMany: vi.fn(),
    },
  },
}));

describe("PATCH & DELETE /api/account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accountLimiter.clear();
  });

  it("rejects cross-site CSRF requests with mismatched Origin (HTTP 403)", async () => {
    const req = new NextRequest("http://localhost:3000/api/account", {
      method: "PATCH",
      headers: { Origin: "https://evil.example.com" },
      body: JSON.stringify({ action: "profile", name: "Attacker" }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(403);
  });

  it("rejects unauthenticated requests with 401", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);

    const req = new NextRequest("http://localhost:3000/api/account", {
      method: "PATCH",
      body: JSON.stringify({ action: "profile", name: "Rimba" }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(401);
  });

  it("updates display name for authenticated user only", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "usr_42", email: "user@test.dev" },
    } as never);
    vi.mocked(db.user.update).mockResolvedValueOnce({
      id: "usr_42",
      name: "Rimba Pratama",
    } as never);

    const req = new NextRequest("http://localhost:3000/api/account", {
      method: "PATCH",
      body: JSON.stringify({ action: "profile", name: "  Rimba Pratama  " }),
    });

    const res = await PATCH(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.name).toBe("Rimba Pratama");
    expect(db.user.update).toHaveBeenCalledWith({
      where: { id: "usr_42" },
      data: { name: "Rimba Pratama" },
      select: { id: true, name: true },
    });
  });

  it("verifies current password before updating passwordHash", async () => {
    const oldHash = await bcrypt.hash("OldPass123!", 4);

    vi.mocked(auth).mockResolvedValue({
      user: { id: "usr_42", email: "user@test.dev" },
    } as never);
    vi.mocked(db.user.findUnique).mockResolvedValue({
      id: "usr_42",
      passwordHash: oldHash,
    } as never);
    vi.mocked(db.user.update).mockResolvedValue({ id: "usr_42" } as never);

    const badReq = new NextRequest("http://localhost:3000/api/account", {
      method: "PATCH",
      body: JSON.stringify({
        action: "password",
        currentPassword: "WrongPassword!",
        newPassword: "NewSecurePass123!",
      }),
    });
    const badRes = await PATCH(badReq);
    expect(badRes.status).toBe(400);
    expect(db.user.update).not.toHaveBeenCalled();

    const okReq = new NextRequest("http://localhost:3000/api/account", {
      method: "PATCH",
      body: JSON.stringify({
        action: "password",
        currentPassword: "OldPass123!",
        newPassword: "NewSecurePass123!",
      }),
    });
    const okRes = await PATCH(okReq);
    expect(okRes.status).toBe(200);
    expect(db.user.update).toHaveBeenCalledTimes(1);
  });

  it("supports self-service DELETE /api/account with password confirmation and blocks ADMIN deletion", async () => {
    const hash = await bcrypt.hash("MySecret123!", 4);

    // Block ADMIN deletion -> 403
    vi.mocked(auth).mockResolvedValueOnce({ user: { id: "adm_1" } } as never);
    vi.mocked(db.user.findUnique).mockResolvedValueOnce({
      id: "adm_1",
      role: "ADMIN",
      passwordHash: hash,
    } as never);

    const admReq = new NextRequest("http://localhost:3000/api/account", {
      method: "DELETE",
      body: JSON.stringify({ confirmText: "HAPUS AKUN", currentPassword: "MySecret123!" }),
    });
    expect((await DELETE(admReq)).status).toBe(403);

    // Valid USER deletion -> 200 & anonymizes feedback + deletes user
    vi.mocked(auth).mockResolvedValueOnce({ user: { id: "usr_99" } } as never);
    vi.mocked(db.user.findUnique).mockResolvedValueOnce({
      id: "usr_99",
      role: "USER",
      passwordHash: hash,
    } as never);
    vi.mocked(db.feedbackReport.updateMany).mockResolvedValueOnce({ count: 1 } as never);
    vi.mocked(db.user.delete).mockResolvedValueOnce({ id: "usr_99" } as never);

    const delReq = new NextRequest("http://localhost:3000/api/account", {
      method: "DELETE",
      body: JSON.stringify({ confirmText: "HAPUS AKUN", currentPassword: "MySecret123!" }),
    });
    const delRes = await DELETE(delReq);
    expect(delRes.status).toBe(200);
    expect(db.feedbackReport.updateMany).toHaveBeenCalledTimes(1);
    expect(db.user.delete).toHaveBeenCalledWith({ where: { id: "usr_99" } });
  });
});
