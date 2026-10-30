"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { IconBrandMark, IconShieldLock } from "@/components/ui/Icons";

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
      setState({ error: "Kata sandi dan konfirmasi kata sandi tidak cocok." });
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

        setState({ success: "Akun berhasil dibuat! Mengalihkan ke Studio..." });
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
              Mulai praktik kode dari <span className="editorial-serif">baris pertama.</span>
            </h2>
            <p style={{ fontSize: "0.92rem", lineHeight: "1.7" }}>
              Dapatkan akses penuh ke seluruh kurikulum HTML, CSS, dan JavaScript beserta
              workbench live, konsol virtual, dan penilaian latihan otomatis.
            </p>
          </div>

          <ul className="auth-spec-list">
            <li>
              <span className="auth-spec-bullet">[01]</span>
              <span>100% gratis untuk pemula tanpa batas waktu</span>
            </li>
            <li>
              <span className="auth-spec-bullet">[02]</span>
              <span>Tidak perlu instalasi lokal — langsung di browser</span>
            </li>
            <li>
              <span className="auth-spec-bullet">[03]</span>
              <span>Petunjuk bertingkat &amp; pembahasan solusi resmi</span>
            </li>
          </ul>
        </div>

        {/* ── RIGHT: REGISTRATION TERMINAL CARD ──────────────────── */}
        <div className="auth-card">
          <div className="auth-logo">
            <span className="studio-eyebrow">REGISTRASI PELAJAR // BARU</span>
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
              <span>BCRYPT-12</span>
            </span>
          </div>

          <h1 className="auth-title">Buat Akun Studio</h1>
          <p className="auth-subtitle">Isi data berikut untuk menyimpan progres belajarmu.</p>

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
              <label htmlFor="register-name" className="form-label">
                Nama Lengkap
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
                className="form-input"
                placeholder="Nama panggilan atau lengkap"
              />
            </div>

            <div className="form-group">
              <label htmlFor="register-email" className="form-label">
                Alamat Email
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="form-input"
                placeholder="nama@domain.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="register-password" className="form-label">
                Kata Sandi
              </label>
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
              <label htmlFor="register-confirm" className="form-label">
                Konfirmasi Kata Sandi
              </label>
              <input
                id="register-confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                className="form-input"
                placeholder="Ketik ulang kata sandi"
              />
            </div>

            <div style={{ paddingTop: "0.35rem" }}>
              <Button
                id="register-submit-btn"
                type="submit"
                fullWidth
                isLoading={isPending}
                size="lg"
              >
                {isPending ? "Membuat Akun..." : "Aktifkan Akun Studio →"}
              </Button>
            </div>
          </form>

          <p className="auth-footer-text">
            Sudah memiliki akun?{" "}
            <Link href="/login" className="auth-link">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
