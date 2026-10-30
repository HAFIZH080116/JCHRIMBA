"use server";

import { headers } from "next/headers";
import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";
import { loginLimiter, getClientIpFromHeaders } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/logger";
import { sanitizeCallbackUrl } from "@/lib/safe-redirect";

export interface LoginState {
  error?: string;
  success?: string;
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  // 1. Rate-limit login attempts per client IP (10 attempts/min)
  const reqHeaders = await headers();
  const clientIp = getClientIpFromHeaders(reqHeaders);
  const rateCheck = loginLimiter.check(clientIp);

  if (!rateCheck.success) {
    logSecurityEvent("warn", "LOGIN_RATE_LIMIT", { ip: clientIp });
    return {
      error: "Terlalu banyak percobaan masuk. Tunggu sekitar 1 menit lalu coba lagi.",
    };
  }

  const email = formData.get("email");
  const password = formData.get("password");
  const callbackUrl = formData.get("callbackUrl");

  if (!email || !password || typeof email !== "string" || typeof password !== "string") {
    return { error: "Email dan password wajib diisi." };
  }

  // 2. Prevent Open Redirect (blocks //evil.com, /\evil.com, external URLs)
  const destination = sanitizeCallbackUrl(callbackUrl, "/dashboard");

  try {
    await signIn("credentials", {
      email: email.trim().toLowerCase(),
      password,
      redirectTo: destination,
    });
    return { success: "Berhasil masuk! Sedang mengalihkan..." };
  } catch (error) {
    if (error instanceof AuthError) {
      logSecurityEvent("warn", "LOGIN_FAILED", {
        ip: clientIp,
        email: email.trim().toLowerCase(),
        reason: error.type,
      });
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Email atau password salah. Silakan coba lagi." };
        default:
          return { error: "Gagal masuk. Periksa kembali akun Anda." };
      }
    }
    // Next.js redirect works by throwing NEXT_REDIRECT — must rethrow
    throw error;
  }
}
