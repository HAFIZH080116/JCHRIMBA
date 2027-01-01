import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { askHybridMentor } from "@/lib/ai-mentor";
import { RateLimiter, getClientIp } from "@/lib/rate-limit";

const geminiLimiter = new RateLimiter({
  intervalMs: 60_000,
  max: 30,
});

const MentorChatSchema = z.object({
  question: z.string().trim().min(1, "Pertanyaan tidak boleh kosong").max(1500),
  lessonTitle: z.string().max(200).optional(),
  lessonObjective: z.string().max(600).optional(),
  lessonContent: z.string().max(4000).optional(),
  exerciseTitle: z.string().max(200).optional(),
  exerciseInstructions: z.string().max(2000).optional(),
  codeHtml: z.string().max(8000).optional(),
  codeCss: z.string().max(8000).optional(),
  codeJs: z.string().max(8000).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1500),
      })
    )
    .max(20)
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    if (hasGeminiKey) {
      const ip = getClientIp(request);
      const limit = geminiLimiter.check(`mentor:${ip}`);
      if (!limit.success) {
        return NextResponse.json(
          { error: "Terlalu banyak permintaan dalam 1 menit. Tunggu sebentar ya." },
          { status: 429 }
        );
      }
    }

    const body: unknown = await request.json();
    const parsed = MentorChatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format pertanyaan tidak valid", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = await askHybridMentor(parsed.data);
    return NextResponse.json({
      ok: true,
      reply: result.reply,
      mode: result.mode,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses diskusi mentor" },
      { status: 500 }
    );
  }
}
