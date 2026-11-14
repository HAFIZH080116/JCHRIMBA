"use client";

import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { IconShieldLock } from "@/components/ui/Icons";
import { sanitizeCallbackUrl } from "@/lib/safe-redirect";
import { loginAction, type LoginState } from "./actions";

function subscribeLocation() {
  return () => {};
}

function getCallbackSnapshot() {
  const params = new URLSearchParams(window.location.search);
  return sanitizeCallbackUrl(params.get("callbackUrl"), "/dashboard");
}

function getServerCallbackSnapshot() {
  return "/dashboard";
}

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState<LoginState, FormData>(
    loginAction,
    {}
  );
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");

  const callbackUrl = useSyncExternalStore(
    subscribeLocation,
    getCallbackSnapshot,
    getServerCallbackSnapshot
  );

  // Bersihkan query param sensitif (password/email) dari address bar jika ada bekas submit GET
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.has("password") || params.has("email")) {
        const safeCb = sanitizeCallbackUrl(params.get("callbackUrl"), "");
        const cleanUrl =
          window.location.pathname +
          (safeCb ? `?callbackUrl=${encodeURIComponent(safeCb)}` : "");
        window.history.replaceState({}, "", cleanUrl);
      }
    }
  }, []);

  return (
    <div className="auth-page blueprint-surface">
      <div className="auth-card-standalone">
        <div className="auth-card">
          <div className="auth-logo">
            <span className="studio-eyebrow">OTENTIKASI SESI // MASUK</span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                color: "var(--color-jade)",
              }}
            >
              <IconShieldLock size={13} />
              <span>POST SECURED</span>
            </span>
          </div>

          <h1 className="auth-title">Masuk ke Studio</h1>
          <p className="auth-subtitle">
            Gunakan kredensial akun JCHRIMBA untuk mengakses dashboard &amp; latihan.
          </p>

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

          <form action={formAction} className="auth-form" noValidate>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />

            <div className="form-group">
              <label htmlFor="login-email" className="form-label">
                Alamat Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="form-input"
                placeholder="nama@domain.com"
                disabled={isPending}
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password" className="form-label">
                Kata Sandi
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="form-input"
                placeholder="Minimal 8 karakter"
                disabled={isPending}
              />
            </div>

            <div style={{ paddingTop: "0.35rem" }}>
              <Button
                id="login-submit-btn"
                type="submit"
                fullWidth
                isLoading={isPending}
                size="lg"
              >
                {isPending ? "Memverifikasi Sesi..." : "Buka Sesi Studio →"}
              </Button>
            </div>
          </form>

          <p className="auth-footer-text">
            Belum memiliki akun?{" "}
            <Link href="/register" className="auth-link">
              Daftar di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
