import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";
import { decode } from "next-auth/jwt";

vi.mock("next-auth/jwt", () => ({
  decode: vi.fn(),
}));

const mockDecode = decode as unknown as ReturnType<typeof vi.fn>;

describe("Next.js 16 Route Protection Proxy (src/proxy.ts)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.AUTH_SECRET = "test-secret-for-proxy-verification";
  });

  it("mengarahkan pengunjung tanpa sesi dari rute privat (/dashboard, /exercise, /admin) ke /login", async () => {
    for (const protectedPath of ["/dashboard", "/exercise/ex_123", "/admin"]) {
      const req = new NextRequest(`http://localhost:3000${protectedPath}`);
      const res = await proxy(req);

      expect(res.status).toBe(307);
      const location = res.headers.get("location") ?? "";
      expect(location).toContain("/login?callbackUrl=");
      expect(decodeURIComponent(location)).toContain(protectedPath);
    }
  });

  it("mengarahkan pengguna yang sudah login dari /login dan /register ke /dashboard", async () => {
    mockDecode.mockResolvedValue({ sub: "usr_active_1" });

    const req = new NextRequest("http://localhost:3000/login", {
      headers: { cookie: "authjs.session-token=valid-jwt-token" },
    });
    const res = await proxy(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("mengizinkan akses langsung ke rute publik tanpa login", async () => {
    for (const publicPath of ["/", "/courses", "/playground", "/cheatsheet", "/panduan", "/verify"]) {
      const req = new NextRequest(`http://localhost:3000${publicPath}`);
      const res = await proxy(req);
      expect(res.status).toBe(200);
    }
  });
});

