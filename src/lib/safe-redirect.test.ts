import { describe, it, expect } from "vitest";
import { sanitizeCallbackUrl } from "./safe-redirect";

describe("sanitizeCallbackUrl (Open Redirect Protection)", () => {
  it("allows valid internal relative paths", () => {
    expect(sanitizeCallbackUrl("/dashboard")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/learn/html-dasar/apa-itu-html?tab=1#top")).toBe(
      "/learn/html-dasar/apa-itu-html?tab=1#top"
    );
  });

  it("blocks protocol-relative URLs (//evil.com)", () => {
    expect(sanitizeCallbackUrl("//evil.com")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("///evil.com/login")).toBe("/dashboard");
  });

  it("blocks backslash protocol bypasses (/\\evil.com)", () => {
    expect(sanitizeCallbackUrl("/\\evil.com")).toBe("/dashboard");
  });

  it("blocks absolute external URLs and dangerous schemes", () => {
    expect(sanitizeCallbackUrl("https://evil.com/phish")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("javascript:alert(1)")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("data:text/html,<script>alert(1)</script>")).toBe(
      "/dashboard"
    );
  });

  it("blocks control characters and non-string inputs", () => {
    expect(sanitizeCallbackUrl("/dashboard\r\nSet-Cookie: a=b")).toBe("/dashboard");
    expect(sanitizeCallbackUrl(null)).toBe("/dashboard");
    expect(sanitizeCallbackUrl(undefined)).toBe("/dashboard");
    expect(sanitizeCallbackUrl("")).toBe("/dashboard");
  });
});

