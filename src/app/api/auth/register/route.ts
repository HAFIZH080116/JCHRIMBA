import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { registerLimiter, getClientIp } from "@/lib/rate-limit";
import { isCrossSiteRequest } from "@/lib/csrf";
import { logSecurityEvent } from "@/lib/logger";

const registerSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  email: z.email().toLowerCase().trim(),
  password: z.string().min(8).max(72),
});

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ message: "Permintaan lintas-asal ditolak." }, { status: 403 });
  }

  // 1. Enforce Rate Limiting (5 requests/min per IP) — SEC-03
  const clientIp = getClientIp(req);
  const rateLimit = registerLimiter.check(clientIp);

  if (!rateLimit.success) {
    logSecurityEvent("warn", "REGISTER_RATE_LIMIT", { ip: clientIp });
    return NextResponse.json(
      { message: "Terlalu banyak permintaan pendaftaran. Silakan coba lagi beberapa saat." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(rateLimit.reset - Math.ceil(Date.now() / 1000), 1)),
          "X-RateLimit-Limit": String(rateLimit.limit),
          "X-RateLimit-Remaining": String(rateLimit.remaining),
          "X-RateLimit-Reset": String(rateLimit.reset),
        },
      }
    );
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: "Format JSON tidak valid." }, { status: 400 });
    }

    // 2. Validate input
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Data tidak valid. Periksa kembali isian kamu." },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

    // 3. Check if email already registered
    const existing = await db.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      // SEC-11: Apply constant-time bcrypt execution to eliminate response timing discrepancy
      await bcrypt.hash("dummy_password_for_timing_protection", 12);
      return NextResponse.json(
        { message: "Akun dengan email ini sudah terdaftar." },
        { status: 409 }
      );
    }

    // 4. Hash password with bcrypt (cost factor 12)
    const passwordHash = await bcrypt.hash(password, 12);

    // 5. Create user
    await db.user.create({
      data: { name, email, passwordHash, role: "USER" },
    });

    return NextResponse.json(
      { message: "Akun berhasil dibuat." },
      {
        status: 201,
        headers: {
          "X-RateLimit-Limit": String(rateLimit.limit),
          "X-RateLimit-Remaining": String(rateLimit.remaining),
        },
      }
    );
  } catch (err) {
    // Do not expose internal error details
    console.error("[register] Error:", err);
    return NextResponse.json(
      { message: "Terjadi kesalahan server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
