import { describe, it, expect } from "vitest";
import { GET } from "./route";

describe("GET /.well-known/security.txt", () => {
  it("mengembalikan dokumen RFC 9116 text/plain dengan kontak HTTPS yang valid", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");

    const text = await res.text();
    expect(text).toContain("Contact: https://jchrimba.vercel.app/lapor-bug");
    expect(text).toContain("Expires:");
    expect(text).toContain("Canonical: https://jchrimba.vercel.app/.well-known/security.txt");
    expect(text).not.toMatch(/@[a-z0-9.-]+\.[a-z]{2,}/i);
  });
});
