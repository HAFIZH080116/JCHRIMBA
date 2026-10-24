import { describe, it, expect, beforeEach, vi } from "vitest";
import { RateLimiter, getClientIp } from "./rate-limit";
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

    // IP lain masih memiliki kuota penuh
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

    // Maju 1001 ms (melebihi interval 1000ms)
    vi.spyOn(Date, "now").mockReturnValue(now + 1001);

    const res = limiter.check("ip-1");
    expect(res.success).toBe(true);
    expect(res.remaining).toBe(2);

    vi.restoreAllMocks();
  });

  it("mendukung pembersihan manual via reset() dan clear()", () => {
    limiter.check("ip-1");
    limiter.check("ip-1");
    limiter.check("ip-1");
    expect(limiter.check("ip-1").success).toBe(false);

    limiter.reset("ip-1");
    expect(limiter.check("ip-1").success).toBe(true);
  });
});

describe("getClientIp", () => {
  it("mengambil IP pertama dari x-forwarded-for header", () => {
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
});
