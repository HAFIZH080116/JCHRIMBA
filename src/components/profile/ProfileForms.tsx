"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { IconCheckCircle, IconShieldLock } from "@/components/ui/Icons";
import { showToast } from "@/components/ui/Toast";

interface ProfileFormsProps {
  initialName: string;
  email: string;
}

export function ProfileForms({ initialName, email }: ProfileFormsProps) {
  const router = useRouter();

  // Display Name Form State
  const [name, setName] = useState(initialName);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Password Change Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileNotice(null);
    setIsSavingProfile(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "profile", name }),
      });
      const data = (await res.json()) as { message?: string; name?: string };
      if (!res.ok) {
        const errText = data.message ?? "Gagal memperbarui profil.";
        setProfileNotice({ type: "err", text: errText });
        showToast(errText, "error");
      } else {
        if (data.name) setName(data.name);
        const okText = data.message ?? "Nama tampilan diperbarui.";
        setProfileNotice({ type: "ok", text: okText });
        showToast(okText, "success");
        router.refresh();
      }
    } catch {
      setProfileNotice({
        type: "err",
        text: "Koneksi terputus. Coba lagi.",
      });
      showToast("Koneksi terputus. Coba lagi.", "error");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPasswordNotice(null);

    if (newPassword !== confirmPassword) {
      setPasswordNotice({
        type: "err",
        text: "Konfirmasi password baru belum cocok.",
      });
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "password",
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        const errText = data.message ?? "Gagal memperbarui password.";
        setPasswordNotice({ type: "err", text: errText });
        showToast(errText, "error");
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        const okText = data.message ?? "Password berhasil diperbarui.";
        setPasswordNotice({ type: "ok", text: okText });
        showToast(okText, "success");
      }
    } catch {
      setPasswordNotice({
        type: "err",
        text: "Koneksi terputus. Coba lagi.",
      });
      showToast("Koneksi terputus. Coba lagi.", "error");
    } finally {
      setIsSavingPassword(false);
    }
  }

  return (
    <div className="profile-forms-grid">
      {/* ── IDENTITY & CERTIFICATE NAME CARD ─────────────────────── */}
      <form onSubmit={handleProfileSubmit} className="card profile-form-card">
        <div>
          <span className="studio-eyebrow">BAGIAN 1 · IDENTITAS</span>
          <h2 style={{ fontSize: "1.15rem", marginTop: "0.35rem" }}>
            Nama Tampilan &amp; Sertifikat
          </h2>
          <p style={{ fontSize: "0.86rem", marginTop: "0.25rem" }}>
            Nama lengkap ini dicetak langsung pada sertifikat penyelesaian kurikulum resmi
            JCHRIMBA.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="profile-email" className="form-label">
            Email Terdaftar (Permanen)
          </label>
          <input
            id="profile-email"
            type="email"
            value={email}
            disabled
            className="form-input"
            style={{ opacity: 0.65, cursor: "not-allowed" }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="profile-name" className="form-label">
            Nama Lengkap Tampilan
          </label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            maxLength={100}
            required
            placeholder="Contoh: Rimba Pratama"
            className="form-input"
          />
        </div>

        {profileNotice && (
          <div
            role="status"
            className={`profile-notice ${
              profileNotice.type === "ok" ? "profile-notice-ok" : "profile-notice-err"
            }`}
          >
            {profileNotice.type === "ok" && <IconCheckCircle size={15} />}
            <span>{profileNotice.text}</span>
          </div>
        )}

        <div>
          <Button type="submit" variant="primary" size="md" isLoading={isSavingProfile}>
            {isSavingProfile ? "Menyimpan..." : "Simpan Nama Tampilan"}
          </Button>
        </div>
      </form>

      {/* ── PASSWORD ROTATION CARD ───────────────────────────────── */}
      <form onSubmit={handlePasswordSubmit} className="card profile-form-card">
        <div>
          <span className="studio-eyebrow">BAGIAN 2 · KEAMANAN</span>
          <h2 style={{ fontSize: "1.15rem", marginTop: "0.35rem" }}>
            Ubah Kata Sandi
          </h2>
          <p style={{ fontSize: "0.86rem", marginTop: "0.25rem" }}>
            Kata sandi Anda disimpan dengan enkripsi aman. Gunakan minimal 8 karakter.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="current-password" className="form-label">
            Password Saat Ini
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            maxLength={72}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="new-password" className="form-label">
            Password Baru (Min. 8 Karakter)
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            maxLength={72}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="confirm-password" className="form-label">
            Ulangi Password Baru
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            maxLength={72}
            className="form-input"
          />
        </div>

        {passwordNotice && (
          <div
            role="status"
            className={`profile-notice ${
              passwordNotice.type === "ok" ? "profile-notice-ok" : "profile-notice-err"
            }`}
          >
            <IconShieldLock size={15} />
            <span>{passwordNotice.text}</span>
          </div>
        )}

        <div>
          <Button type="submit" variant="secondary" size="md" isLoading={isSavingPassword}>
            {isSavingPassword ? "Memverifikasi..." : "Perbarui Password"}
          </Button>
        </div>
      </form>
    </div>
  );
}
