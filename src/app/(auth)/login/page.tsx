"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { loginAction, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState<LoginState, FormData>(loginAction, {});

  // Bersihkan query param sensitif (password/email) dari address bar jika ada bekas form submit GET
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.has("password") || params.has("email")) {
        const urlCb = params.get("callbackUrl");
        const cleanUrl = window.location.pathname + (urlCb ? `?callbackUrl=${encodeURIComponent(urlCb)}` : "");
        window.history.replaceState({}, "", cleanUrl);
      }
    }
  }, []);

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Logo */}
        <div className="auth-logo">
          <Link href="/" className="gradient-text" style={{ fontSize: "1.5rem", fontWeight: 700, textDecoration: "none" }}>
            JCHRIMBA
          </Link>
        </div>

        <h1 className="auth-title">Masuk ke Akunmu</h1>
        <p className="auth-subtitle">Lanjutkan perjalanan belajarmu.</p>

        {state?.error && (
          <div className="auth-alert auth-alert-error" role="alert">
            {state.error}
          </div>
        )}

        {state?.success && (
          <div className="auth-alert auth-alert-success" role="alert">
            {state.success}
          </div>
        )}

        <form action={formAction} method="POST" className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="form-input"
              placeholder="kamu@email.com"
              disabled={isPending}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              minLength={8}
              className="form-input"
              placeholder="••••••••"
              disabled={isPending}
            />
          </div>

          <Button
            id="login-submit-btn"
            type="submit"
            fullWidth
            isLoading={isPending}
            size="lg"
          >
            {isPending ? "Sedang Masuk..." : "Masuk"}
          </Button>
        </form>

        <p className="auth-footer-text">
          Belum punya akun?{" "}
          <Link href="/register" className="auth-link">
            Daftar gratis
          </Link>
        </p>
      </div>
    </div>
  );
}
