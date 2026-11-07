"use client";

import { useActionState, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { IconBrandMark, IconShieldLock, IconTerminal } from "@/components/ui/Icons";
import { sanitizeCallbackUrl } from "@/lib/safe-redirect";
import { loginAction, type LoginState } from "./actions";

const IS_DEV = process.env.NODE_ENV !== "production";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState<LoginState, FormData>(
    loginAction,
    {}
  );
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [oauthProviders, setOauthProviders] = useState<{ google: boolean; github: boolean }>({
    google: false,
    github: false,
  });

  const [callbackUrl] = useState<string>(() => {
    if (typeof window === "undefined") return "/dashboard";
    const params = new URLSearchParams(window.location.search);
    return sanitizeCallbackUrl(params.get("callbackUrl"), "/dashboard");
  });

  // Bersihkan query param sensitif (password/email) dari address bar jika ada bekas submit GET
  // dan deteksi provider OAuth yang diaktifkan di environment server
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

      fetch("/api/auth/providers")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: Record<string, unknown> | null) => {
          if (data && typeof data === "object") {
            setOauthProviders({
              google: Boolean(data.google),
              github: Boolean(data.github),
            });
          }
        })
        .catch(() => {
          // Biarkan tersembunyi jika offline
        });
    }
  }, []);

  return (
    <div className="auth-page blueprint-surface">
      <div className="auth-studio-shell">
        {/* ── LEFT: ARCHITECTURAL STUDIO MANIFESTO ───────────────── */}
        <div className="auth-manifesto">
          <div>
            <Link href="/" className="navbar-brand">
              <IconBrandMark size={24} />
              <span className="navbar-brand-text">JCHRIMBA</span>
              <span className="navbar-brand-tag">STUDIO</span>
            </Link>

            <h2 className="auth-manifesto-title">
              Kembali ke meja kerja <span className="editorial-serif">rekayasa webmu.</span>
            </h2>
            <p style={{ fontSize: "0.92rem", lineHeight: "1.7" }}>
              Setiap baris kode latihan, skor verifikasi server, dan progres modul tersimpan
              terstruktur agar kamu bisa melanjutkan tepat dari titik terakhir.
            </p>
          </div>

          <ul className="auth-spec-list">
            <li>
              <span className="auth-spec-bullet">[01]</span>
              <span>Otentikasi POST terproteksi rate-limit &amp; bcrypt cost-12</span>
            </li>
            <li>
              <span className="auth-spec-bullet">[02]</span>
              <span>Sandbox eksekusi kode terisolasi opaque-origin</span>
            </li>
            <li>
              <span className="auth-spec-bullet">[03]</span>
              <span>Sinkronisasi riwayat submission &amp; draft latihan</span>
            </li>
          </ul>
        </div>

        {/* ── RIGHT: CREDENTIAL TERMINAL CARD ────────────────────── */}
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

          <form action={formAction} method="POST" className="auth-form" noValidate>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />

            {IS_DEV && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.6rem",
                  flexWrap: "wrap",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "6px",
                  background: "var(--color-surface-950)",
                  border: "1px dashed var(--color-surface-700)",
                  marginBottom: "0.25rem",
                }}
              >
                <div style={{ fontSize: "0.76rem", color: "var(--color-text-secondary)" }}>
                  <strong style={{ color: "var(--color-text-primary)" }}>Mode Dev Lokal:</strong>{" "}
                  <code>lead@jchrimba.dev</code>
                </div>
                <button
                  type="button"
                  className="sandbox-action-btn"
                  style={{ fontSize: "0.72rem", padding: "0.28rem 0.6rem" }}
                  onClick={() => {
                    setEmailInput("lead@jchrimba.dev");
                    setPasswordInput("Password123!");
                  }}
                >
                  <IconTerminal size={12} />
                  <span>Isi Akun Demo</span>
                </button>
              </div>
            )}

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

          {(oauthProviders.google || oauthProviders.github) && (
            <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              <div
                style={{
                  textAlign: "center",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.68rem",
                  color: "var(--color-text-muted)",
                  margin: "0.25rem 0",
                }}
              >
                — ATAU LANJUTKAN DENGAN OAUTH —
              </div>
              {oauthProviders.google && (
                <button
                  type="button"
                  className="btn btn-secondary btn-md btn-full"
                  onClick={() => signIn("google", { callbackUrl })}
                >
                  Masuk dengan Google
                </button>
              )}
              {oauthProviders.github && (
                <button
                  type="button"
                  className="btn btn-secondary btn-md btn-full"
                  onClick={() => signIn("github", { callbackUrl })}
                >
                  Masuk dengan GitHub
                </button>
              )}
            </div>
          )}

          <p className="auth-footer-text">
            Belum memiliki akses?{" "}
            <Link href="/register" className="auth-link">
              Registrasi akun gratis
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
