import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { PATCH } from "./route";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { accountLimiter } from "@/lib/rate-limit";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe("PATCH /api/account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accountLimiter.clear();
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

    // Wrong current password -> 400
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

    // Valid current password -> 200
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
});
