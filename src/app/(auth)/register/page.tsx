"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

interface FormState {
  error?: string;
  success?: string;
}

export default function RegisterPage() {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<FormState>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = (form.elements.namedItem("name") as HTMLInputElement).value;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    const confirm = (form.elements.namedItem("confirm") as HTMLInputElement).value;

    if (password !== confirm) {
      setState({ error: "Password dan konfirmasi password tidak cocok." });
      return;
    }

    setState({});
    startTransition(async () => {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });

        const data = await res.json();

        if (!res.ok) {
          setState({ error: data.message ?? "Pendaftaran gagal. Silakan coba lagi." });
          return;
        }

        setState({ success: "Pendaftaran berhasil! Sedang masuk..." });
        // Auto-login after registration
        const { signIn } = await import("next-auth/react");
        await signIn("credentials", { email, password, redirect: false });
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/dashboard";
      } catch {
        setState({ error: "Terjadi kesalahan jaringan. Silakan coba lagi." });
      }
    });
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <Link href="/" className="gradient-text" style={{ fontSize: "1.5rem", fontWeight: 700, textDecoration: "none" }}>
            JCHRIMBA
          </Link>
        </div>

        <h1 className="auth-title">Daftar Gratis</h1>
        <p className="auth-subtitle">Mulai perjalanan belajar programmingmu.</p>

        {state.error && (
          <div className="auth-alert auth-alert-error" role="alert">
            {state.error}
          </div>
        )}

        {state.success && (
          <div className="auth-alert auth-alert-success" role="alert">
            {state.success}
          </div>
        )}

        <form onSubmit={handleSubmit} method="POST" className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="register-name" className="form-label">Nama Lengkap</label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              className="form-input"
              placeholder="Nama kamu"
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-email" className="form-label">Email</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="form-input"
              placeholder="kamu@email.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-password" className="form-label">Password</label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              className="form-input"
              placeholder="Minimal 8 karakter"
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-confirm" className="form-label">Konfirmasi Password</label>
            <input
              id="register-confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="form-input"
              placeholder="Ulangi password"
            />
          </div>

          <Button
            id="register-submit-btn"
            type="submit"
            fullWidth
            isLoading={isPending}
            size="lg"
          >
            {isPending ? "Mendaftar..." : "Daftar Sekarang"}
          </Button>
        </form>

        <p className="auth-footer-text">
          Sudah punya akun?{" "}
          <Link href="/login" className="auth-link">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
