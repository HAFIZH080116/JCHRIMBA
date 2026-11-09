import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/logger";

const feedbackSchema = z
  .object({
    kritik: z.string().trim().max(3000, "Kritik maksimal 3.000 karakter.").optional().default(""),
    saran: z.string().trim().max(3000, "Saran maksimal 3.000 karakter.").optional().default(""),
    laporanBug: z.string().trim().max(3000, "Laporan bug maksimal 3.000 karakter.").optional().default(""),
  })
  .refine(
    (data) =>
      data.kritik.length > 0 || data.saran.length > 0 || data.laporanBug.length > 0,
    {
      message: "Mohon isi setidaknya salah satu kolom: Kritik, Saran, atau Laporan Bug.",
    }
  );

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateLimit = searchLimiter.check(`feedback:${clientIp}`);
  if (!rateLimit.success) {
    return NextResponse.json(
      { message: "Terlalu banyak pengiriman masukan. Silakan tunggu beberapa saat." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { message: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    const errorMsg =
      parsed.error.issues[0]?.message ?? "Data masukan tidak valid.";
    return NextResponse.json({ message: errorMsg }, { status: 400 });
  }

  const { kritik, saran, laporanBug } = parsed.data;

  // Log feedback safely without exposing PII
  logSecurityEvent("info", "FEEDBACK_SUBMITTED", {
    ip: clientIp,
    hasKritik: Boolean(kritik),
    hasSaran: Boolean(saran),
    hasLaporanBug: Boolean(laporanBug),
    lengths: {
      kritik: kritik.length,
      saran: saran.length,
      laporanBug: laporanBug.length,
    },
  });

  return NextResponse.json({
    success: true,
    message: "Terima kasih! Kritik, saran, atau laporan bug Anda telah berhasil diterima di Ruang Dengar.",
  });
}
