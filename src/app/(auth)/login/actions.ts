"use server";

import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";

export interface LoginState {
  error?: string;
  success?: string;
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = formData.get("email");
  const password = formData.get("password");
  const callbackUrl = formData.get("callbackUrl");

  if (!email || !password || typeof email !== "string" || typeof password !== "string") {
    return { error: "Email dan password wajib diisi." };
  }

  const destination =
    typeof callbackUrl === "string" && callbackUrl.startsWith("/")
      ? callbackUrl
      : "/dashboard";

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: destination,
    });
    return { success: "Berhasil masuk! Sedang mengalihkan..." };
  } catch (error) {
    if (error instanceof AuthError) {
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
