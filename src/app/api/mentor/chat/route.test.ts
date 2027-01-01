import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { buildLocalMentorReply } from "@/lib/ai-mentor";

describe("AI Mentor Hybrid & POST /api/mentor/chat", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("builds local contextual reply with code hints when GEMINI_API_KEY is not set", () => {
    const reply = buildLocalMentorReply({
      question: "Tolong cek kode css saya",
      lessonTitle: "CSS Dasar",
      codeCss: "body { color: red;",
    });
    expect(reply).toContain("CSS Dasar");
    expect(reply).toContain("kurung kurawal");
    expect(reply).toContain("Mode Lokal aktif");
  });

  it("returns 400 when question is empty", async () => {
    const req = new NextRequest("http://localhost/api/mentor/chat", {
      method: "POST",
      body: JSON.stringify({ question: "   " }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns local mode reply when GEMINI_API_KEY is unset", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const req = new NextRequest("http://localhost/api/mentor/chat", {
      method: "POST",
      body: JSON.stringify({
        question: "Apa fungsi flexbox?",
        lessonTitle: "Flexbox CSS",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.mode).toBe("local");
    expect(data.reply).toContain("Flexbox CSS");
  });

  it("ignores Indonesian stopwords so 'kenapa ul dulu kenapa tidak li' does not match unrelated JS entries", () => {
    const reply = buildLocalMentorReply({
      question: "kenapa ul dulu kenapa tidak li",
      lessonTitle: "Membuat Daftar Tak Berurutan",
      lessonContent: "Elemen <ul> membungkus daftar, sedangkan <li> adalah setiap item di dalamnya.",
    });
    expect(reply).not.toContain("Variabel Modern");
    expect(reply).toContain("<ul>");
  });
});
