import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { searchLimiter, getClientIp } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = searchLimiter.check(`health:${ip}`);
  if (!rl.success) {
    return NextResponse.json(
      { status: "rate_limited", message: "Terlalu banyak permintaan pemeriksaan status." },
      { status: 429 }
    );
  }

  const timestamp = new Date().toISOString();

  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        service: "jchrimba-studio",
        database: "connected",
        timestamp,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    console.error("[health:GET] Database check failed:", err);
    return NextResponse.json(
      {
        status: "degraded",
        service: "jchrimba-studio",
        database: "unreachable",
        timestamp,
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}

