import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { DUMMY_BCRYPT_HASH } from "@/lib/auth-constants";
import { db } from "@/lib/db";
import { accountLimiter, getClientIp } from "@/lib/rate-limit";
import { isCrossSiteRequest } from "@/lib/csrf";
import { logSecurityEvent } from "@/lib/logger";

const accountUpdateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("profile"),
    name: z
      .string()
      .transform((s) => s.replace(/[\x00-\x1f\x7f]/g, "").trim())
      .pipe(
        z
          .string()
          .min(2, "Nama tampilan minimal 2 karakter.")
          .max(100, "Nama tampilan maksimal 100 karakter.")
      ),
  }),
  z.object({
    action: z.literal("password"),
    currentPassword: z.string().min(1, "Password saat ini wajib diisi.").max(72),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter.")
      .max(72, "Password baru maksimal 72 karakter."),
  }),
]);

export async function PATCH(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ message: "Permintaan lintas-asal ditolak." }, { status: 403 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Harus login dulu." }, { status: 401 });
  }
  const userId = session.user.id;

  const clientIp = getClientIp(req);
  const rate = accountLimiter.check(`${userId}:${clientIp}`);
  if (!rate.success) {
    logSecurityEvent("warn", "ACCOUNT_RATE_LIMIT", { userId, ip: clientIp });
    return NextResponse.json(
      { message: "Terlalu banyak perubahan akun. Silakan coba lagi sebentar." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(rate.reset - Math.ceil(Date.now() / 1000), 1)),
          "X-RateLimit-Limit": String(rate.limit),
          "X-RateLimit-Remaining": String(rate.remaining),
          "X-RateLimit-Reset": String(rate.reset),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = accountUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Data tidak valid.";
    return NextResponse.json({ message: firstIssue }, { status: 400 });
  }

  try {
    if (parsed.data.action === "profile") {
      const updated = await db.user.update({
        where: { id: userId },
        data: { name: parsed.data.name },
        select: { id: true, name: true },
      });

      logSecurityEvent("info", "ACCOUNT_PROFILE_UPDATED", { userId });
      return NextResponse.json({
        message: "Nama tampilan berhasil diperbarui.",
        name: updated.name,
      });
    }

    const { currentPassword, newPassword } = parsed.data;
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { message: "Password baru harus berbeda dari password saat ini." },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });

    if (!user?.passwordHash) {
      await bcrypt.compare(currentPassword, DUMMY_BCRYPT_HASH);
      return NextResponse.json(
        { message: "Akun ini tidak menggunakan autentikasi password." },
        { status: 400 }
      );
    }

    const validCurrent = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!validCurrent) {
      logSecurityEvent("warn", "ACCOUNT_PASSWORD_MISMATCH", { userId, ip: clientIp });
      return NextResponse.json(
        { message: "Password saat ini tidak sesuai." },
        { status: 400 }
      );
    }

    const nextHash = await bcrypt.hash(newPassword, 12);
    await db.user.update({
      where: { id: userId },
      data: { passwordHash: nextHash },
      select: { id: true },
    });

    logSecurityEvent("info", "ACCOUNT_PASSWORD_CHANGED", { userId });
    return NextResponse.json({ message: "Password berhasil diperbarui." });
  } catch (err) {
    console.error("[account:PATCH] Error:", err);
    return NextResponse.json(
      { message: "Terjadi kesalahan server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}

const accountDeleteSchema = z.object({
  currentPassword: z.string().min(1, "Password konfirmasi wajib diisi.").max(72).optional(),
  confirmText: z.literal("HAPUS AKUN"),
});

export async function DELETE(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ message: "Permintaan lintas-asal ditolak." }, { status: 403 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Harus login dulu." }, { status: 401 });
  }
  const userId = session.user.id;

  const clientIp = getClientIp(req);
  const rate = accountLimiter.check(`delete:${userId}:${clientIp}`);
  if (!rate.success) {
    logSecurityEvent("warn", "ACCOUNT_DELETE_RATE_LIMIT", { userId, ip: clientIp });
    return NextResponse.json(
      { message: "Terlalu banyak permintaan. Silakan coba lagi sebentar." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = accountDeleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Ketik tepat 'HAPUS AKUN' untuk mengonfirmasi penghapusan permanen." },
      { status: 400 }
    );
  }

  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, passwordHash: true },
    });

    if (!user) {
      return NextResponse.json({ message: "Akun tidak ditemukan." }, { status: 404 });
    }

    if (user.role === "ADMIN") {
      return NextResponse.json(
        { message: "Akun ADMIN sistem tidak dapat dihapus melalui formulir mandiri." },
        { status: 403 }
      );
    }

    if (user.passwordHash) {
      if (!parsed.data.currentPassword) {
        return NextResponse.json(
          { message: "Masukkan password saat ini untuk mengonfirmasi penghapusan akun." },
          { status: 400 }
        );
      }
      const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
      if (!valid) {
        logSecurityEvent("warn", "ACCOUNT_DELETE_PASSWORD_MISMATCH", { userId, ip: clientIp });
        return NextResponse.json(
          { message: "Password konfirmasi tidak sesuai." },
          { status: 400 }
        );
      }
    }

    // Anonymize personal identifiers on feedback reports before cascading user deletion (UU PDP)
    await db.feedbackReport
      .updateMany({
        where: { userId },
        data: { userId: null, senderName: null, senderEmail: null },
      })
      .catch(() => undefined);

    await db.user.delete({ where: { id: userId } });

    logSecurityEvent("info", "ACCOUNT_DELETED", { userId, ip: clientIp });
    return NextResponse.json({
      success: true,
      message: "Akun dan seluruh data progres Anda telah dihapus permanen.",
    });
  } catch (err) {
    console.error("[account:DELETE] Error:", err);
    return NextResponse.json(
      { message: "Gagal menghapus akun. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
