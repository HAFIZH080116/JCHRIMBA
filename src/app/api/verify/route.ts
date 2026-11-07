import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { verifyCertificateByCodeOrId } from "@/lib/course-completion";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";

const querySchema = z.object({
  code: z.string().trim().min(4).max(200),
});

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = searchLimiter.check(`verify-cert:${ip}`);
  if (!rl.success) {
    return NextResponse.json(
      { message: "Terlalu banyak permintaan verifikasi. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  const rawCode = req.nextUrl.searchParams.get("code") ?? "";
  const parsed = querySchema.safeParse({ code: rawCode });
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Kode seri atau tautan sertifikat wajib diisi (min 4 karakter)." },
      { status: 400 }
    );
  }

  try {
    const verified = await verifyCertificateByCodeOrId(parsed.data.code);
    if (!verified) {
      return NextResponse.json(
        {
          valid: false,
          message: "Sertifikat tidak ditemukan atau belum menyelesaikan 100% kurikulum.",
        },
        { status: 404 }
      );
    }

    // Never expose user email or internal IDs beyond public certificate enrollmentId
    return NextResponse.json({
      valid: true,
      certificate: {
        certificateCode: verified.certificateCode,
        enrollmentId: verified.enrollmentId,
        recipientName: verified.recipientName,
        courseSlug: verified.courseSlug,
        courseTitle: verified.courseTitle,
        completedAt: verified.completedAt,
        completedLessons: verified.completedLessons,
        totalLessons: verified.totalLessons,
        passedExercisesCount: verified.passedExercisesCount,
      },
    });
  } catch (err) {
    console.error("[verify:GET] Error:", err);
    return NextResponse.json(
      { message: "Gagal memverifikasi sertifikat." },
      { status: 500 }
    );
  }
}
