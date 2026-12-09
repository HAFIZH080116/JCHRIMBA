import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { feedbackLimiter, getClientIp } from "@/lib/rate-limit";
import { isCrossSiteRequest } from "@/lib/csrf";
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

const updateFeedbackSchema = z.object({
  id: z.string().min(1, "ID laporan wajib diisi.").max(64),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
  adminNote: z.string().trim().max(2000, "Catatan admin maksimal 2.000 karakter.").optional(),
});

const deleteFeedbackSchema = z.object({
  id: z.string().min(1, "ID laporan wajib diisi.").max(64),
});

function isNotFoundPrismaError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2025"
  );
}

async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const actor = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, role: true },
  });
  if (!actor || actor.role !== "ADMIN") return null;
  return actor;
}

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json(
      { ok: false, success: false, message: "Permintaan lintas-asal ditolak." },
      { status: 403 }
    );
  }

  const clientIp = getClientIp(req);
  const rateLimit = feedbackLimiter.check(`feedback:${clientIp}`);
  if (!rateLimit.success) {
    return NextResponse.json(
      {
        ok: false,
        success: false,
        message: "Terlalu banyak pengiriman masukan. Silakan tunggu beberapa saat.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(
            Math.max(rateLimit.reset - Math.ceil(Date.now() / 1000), 1)
          ),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, success: false, message: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    const errorMsg =
      parsed.error.issues[0]?.message ?? "Data masukan tidak valid.";
    return NextResponse.json(
      { ok: false, success: false, message: errorMsg },
      { status: 400 }
    );
  }

  const { kritik, saran, laporanBug } = parsed.data;

  try {
    const session = await auth().catch(() => null);
    const created = await db.feedbackReport.create({
      data: {
        userId: session?.user?.id ?? null,
        senderName: session?.user?.name ?? null,
        senderEmail: session?.user?.email ?? null,
        kritik,
        saran,
        laporanBug,
        status: "OPEN",
      },
    });

    // Log feedback safely without exposing PII
    logSecurityEvent("info", "FEEDBACK_SUBMITTED", {
      ip: clientIp,
      reportId: created?.id,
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
      ok: true,
      success: true,
      data: {
        id: created?.id ?? `tkt_${Date.now()}`,
        createdAt:
          created && "createdAt" in created && created.createdAt instanceof Date
            ? created.createdAt.toISOString()
            : new Date().toISOString(),
      },
      message:
        "Terima kasih! Kritik, saran, atau laporan bug Anda telah berhasil diterima di Ruang Dengar dan diteruskan ke Panel Admin.",
    });
  } catch (err) {
    console.error("[feedback:POST] Database error:", err);
    return NextResponse.json(
      {
        ok: false,
        success: false,
        message: "Gagal menyimpan laporan ke server. Silakan coba lagi sebentar.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ message: "Permintaan lintas-asal ditolak." }, { status: 403 });
  }

  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Akses ditolak. Hanya Admin yang dapat memperbarui status laporan." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = updateFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  try {
    const updated = await db.feedbackReport.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.adminNote !== undefined ? { adminNote: parsed.data.adminNote } : {}),
      },
    });

    logSecurityEvent("info", "FEEDBACK_STATUS_UPDATED", {
      adminId: admin.id,
      reportId: updated.id,
      status: updated.status,
    });

    return NextResponse.json({ ok: true, success: true, report: updated });
  } catch (err) {
    if (isNotFoundPrismaError(err)) {
      return NextResponse.json(
        { ok: false, success: false, message: "Laporan tidak ditemukan atau sudah dihapus." },
        { status: 404 }
      );
    }
    console.error("[feedback:PATCH] Error:", err);
    return NextResponse.json(
      { ok: false, success: false, message: "Gagal memperbarui status laporan." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ message: "Permintaan lintas-asal ditolak." }, { status: 403 });
  }

  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Akses ditolak. Hanya Admin yang dapat menghapus laporan." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = deleteFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message ?? "ID tidak valid." },
      { status: 400 }
    );
  }

  try {
    await db.feedbackReport.delete({
      where: { id: parsed.data.id },
    });

    logSecurityEvent("info", "FEEDBACK_DELETED", {
      adminId: admin.id,
      reportId: parsed.data.id,
    });

    return NextResponse.json({ ok: true, success: true });
  } catch (err) {
    if (isNotFoundPrismaError(err)) {
      return NextResponse.json(
        { ok: false, success: false, message: "Laporan tidak ditemukan atau sudah dihapus." },
        { status: 404 }
      );
    }
    console.error("[feedback:DELETE] Error:", err);
    return NextResponse.json(
      { ok: false, success: false, message: "Gagal menghapus laporan." },
      { status: 500 }
    );
  }
}
