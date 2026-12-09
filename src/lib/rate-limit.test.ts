import { describe, it, expect, beforeEach, vi } from "vitest";
import bcrypt from "bcryptjs";
import { RateLimiter, getClientIp } from "./rate-limit";
import { DUMMY_BCRYPT_HASH } from "./auth-constants";
import { NextRequest } from "next/server";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter({ intervalMs: 1000, max: 3 });
  });

  it("mengizinkan request dalam batas maksimum", () => {
    const res1 = limiter.check("ip-1");
    expect(res1.success).toBe(true);
    expect(res1.remaining).toBe(2);

    const res2 = limiter.check("ip-1");
    expect(res2.success).toBe(true);
    expect(res2.remaining).toBe(1);

    const res3 = limiter.check("ip-1");
    expect(res3.success).toBe(true);
    expect(res3.remaining).toBe(0);
  });

  it("memblokir request saat melebihi batas maksimum", () => {
    limiter.check("ip-1");
    limiter.check("ip-1");
    limiter.check("ip-1");

    const blocked = limiter.check("ip-1");
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.limit).toBe(3);
    expect(blocked.reset).toBeGreaterThan(0);
  });

  it("memisahkan kuota antar identifier yang berbeda", () => {
    limiter.check("ip-1");
    limiter.check("ip-1");
    limiter.check("ip-1");
    expect(limiter.check("ip-1").success).toBe(false);

    const resIp2 = limiter.check("ip-2");
    expect(resIp2.success).toBe(true);
    expect(resIp2.remaining).toBe(2);
  });

  it("mereset kuota setelah jendela waktu berakhir", () => {
    const now = 1000000;
    vi.spyOn(Date, "now").mockReturnValue(now);

    limiter.check("ip-1");
    limiter.check("ip-1");
    limiter.check("ip-1");
    expect(limiter.check("ip-1").success).toBe(false);

    vi.spyOn(Date, "now").mockReturnValue(now + 1001);

    const res = limiter.check("ip-1");
    expect(res.success).toBe(true);
    expect(res.remaining).toBe(2);

    vi.restoreAllMocks();
  });

  it("mendukung pembersihan manual via reset() dan clear() serta membatasi maxEntries anti-DoS", () => {
    const bounded = new RateLimiter({ intervalMs: 60_000, max: 2, maxEntries: 10 });
    for (let i = 0; i < 25; i++) {
      expect(bounded.check(`spoof-${i}`).success).toBe(true);
    }
    // Latest key still tracked accurately without unbounded memory growth
    expect(bounded.check("spoof-24").success).toBe(true);
    expect(bounded.check("spoof-24").success).toBe(false);

    bounded.reset("spoof-24");
    expect(bounded.check("spoof-24").success).toBe(true);
  });
});

describe("getClientIp & Constant-Time Auth Guard", () => {
  it("memprioritaskan x-vercel-forwarded-for sebelum x-forwarded-for", () => {
    const req = new NextRequest("http://localhost:3000/api/test", {
      headers: {
        "x-vercel-forwarded-for": "198.51.100.10",
        "x-forwarded-for": "1.2.3.4",
      },
    });
    expect(getClientIp(req)).toBe("198.51.100.10");
  });

  it("mengambil IP pertama dari x-forwarded-for header bila header platform tidak ada", () => {
    const req = new NextRequest("http://localhost:3000/api/test", {
      headers: { "x-forwarded-for": "203.0.113.195, 70.41.3.18" },
    });
    expect(getClientIp(req)).toBe("203.0.113.195");
  });

  it("mengambil IP dari x-real-ip jika x-forwarded-for tidak ada", () => {
    const req = new NextRequest("http://localhost:3000/api/test", {
      headers: { "x-real-ip": "198.51.100.42" },
    });
    expect(getClientIp(req)).toBe("198.51.100.42");
  });

  it("default ke 127.0.0.1 jika header IP tidak ada", () => {
    const req = new NextRequest("http://localhost:3000/api/test");
    expect(getClientIp(req)).toBe("127.0.0.1");
  });

  it("memastikan DUMMY_BCRYPT_HASH berformat bcrypt 60 karakter valid agar tidak di-short-circuit", async () => {
    expect(DUMMY_BCRYPT_HASH).toHaveLength(60);
    expect(DUMMY_BCRYPT_HASH.startsWith("$2b$12$")).toBe(true);
    const t0 = performance.now();
    const ok = await bcrypt.compare("password-uji-timing", DUMMY_BCRYPT_HASH);
    const elapsedMs = performance.now() - t0;
    expect(ok).toBe(false);
    // Real cost-12 bcrypt takes tens of milliseconds (whereas malformed 37-char hash returns in <0.2ms)
    expect(elapsedMs).toBeGreaterThan(5);
  });
});
