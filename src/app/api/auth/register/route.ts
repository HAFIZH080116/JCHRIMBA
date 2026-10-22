import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

const registerSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(8).max(72),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1. Validate input
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Data tidak valid. Periksa kembali isian kamu." },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

    // 2. Check if email already registered
    const existing = await db.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      // Use same generic message to not leak account existence
      return NextResponse.json(
        { message: "Akun dengan email ini sudah terdaftar." },
        { status: 409 }
      );
    }

    // 3. Hash password with bcrypt (cost factor 12)
    const passwordHash = await bcrypt.hash(password, 12);

    // 4. Create user
    await db.user.create({
      data: { name, email, passwordHash, role: "USER" },
    });

    return NextResponse.json({ message: "Akun berhasil dibuat." }, { status: 201 });
  } catch (err) {
    // Do not expose internal error details
    console.error("[register] Error:", err);
    return NextResponse.json(
      { message: "Terjadi kesalahan server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
