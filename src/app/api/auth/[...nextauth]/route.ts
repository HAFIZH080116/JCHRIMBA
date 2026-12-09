import { NextResponse, type NextRequest } from "next/server";
import { handlers } from "@/lib/auth";
import { loginLimiter, getClientIp } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/logger";

export const { GET } = handlers;

export async function POST(req: NextRequest) {
  // Prevent brute-force bypass via direct HTTP POST to /api/auth/callback/credentials
  if (req.nextUrl.pathname.endsWith("/callback/credentials")) {
    const clientIp = getClientIp(req);
    const rateCheck = loginLimiter.check(clientIp);
    if (!rateCheck.success) {
      logSecurityEvent("warn", "LOGIN_CALLBACK_RATE_LIMIT", { ip: clientIp });
      return NextResponse.json(
        { message: "Terlalu banyak percobaan masuk. Tunggu sekitar 1 menit lalu coba lagi." },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(rateCheck.reset - Math.ceil(Date.now() / 1000), 1)
            ),
          },
        }
      );
    }
  }

  return handlers.POST(req);
}
