"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

interface FormState {
  error?: string;
  success?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<FormState>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;

    setState({});
    startTransition(async () => {
      try {
        const { signIn } = await import("next-auth/react");
        const result = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (result?.error) {
          setState({ error: "Email atau password salah. Silakan coba lagi." });
        } else {
          router.push("/dashboard");
          router.refresh();
        }
      } catch {
        setState({ error: "Terjadi kesalahan. Silakan coba lagi." });
      }
    });
  }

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

        {state.error && (
          <div className="auth-alert auth-alert-error" role="alert">
            {state.error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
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
            />
          </div>

          <Button
            id="login-submit-btn"
            type="submit"
            fullWidth
            isLoading={isPending}
            size="lg"
          >
            {isPending ? "Masuk..." : "Masuk"}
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
