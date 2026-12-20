import { describe, it, expect } from "vitest";
import {
  buildContentSecurityPolicy,
  generateCspNonce,
  isSandboxSrcDocPath,
} from "./csp";

describe("CSP Nonce & Policy Builder (src/lib/csp.ts)", () => {
  it("generates unique random base64 nonces matching Next.js regex", () => {
    const first = generateCspNonce();
    const second = generateCspNonce();

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
    expect(first.length).toBeGreaterThanOrEqual(22);
  });

  it("enforces strict script-src nonce without unsafe-inline in production for normal routes", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "testNonce123==",
      pathname: "/",
      isDev: false,
    });

    expect(csp).toContain("script-src 'self' 'nonce-testNonce123=='");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("worker-src 'none'");
    expect(csp).toContain("frame-ancestors 'self'");
  });

  it("allows inline scripts only on interactive srcDoc sandbox routes without pairing a nonce", () => {
    expect(isSandboxSrcDocPath("/exercise/ex_1")).toBe(true);
    expect(isSandboxSrcDocPath("/playground")).toBe(true);
    expect(isSandboxSrcDocPath("/dashboard")).toBe(false);

    const exerciseCsp = buildContentSecurityPolicy({
      nonce: "testNonce123==",
      pathname: "/exercise/ex_1",
      isDev: false,
    });
    expect(exerciseCsp).toContain("script-src 'self' 'unsafe-inline'");
    expect(exerciseCsp).not.toContain("'nonce-");
  });
});
