import Link from "next/link";
import type { Metadata } from "next";
import { IconCompass } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "404 — Rute Tidak Ditemukan",
};

export default function NotFound() {
  return (
    <div
      className="blueprint-surface"
      style={{
        minHeight: "75vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "3rem 1.5rem",
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: "480px",
          width: "100%",
          padding: "2.5rem",
          borderLeft: "3px solid var(--color-accent)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1rem",
          }}
        >
          <span className="studio-eyebrow">STATUS HTTP // 404</span>
          <span style={{ color: "var(--color-accent)" }}>
            <IconCompass size={22} />
          </span>
        </div>
        <h1 style={{ fontSize: "1.85rem", marginBottom: "0.5rem" }}>
          Koordinat Halaman Tidak Ditemukan
        </h1>
        <p style={{ fontSize: "0.925rem", marginBottom: "1.5rem", lineHeight: "1.65" }}>
          Rute atau dokumen yang kamu tuju tidak tersedia di indeks Studio JCHRIMBA atau telah
          dipindahkan ke alamat baru.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link href="/" className="btn btn-primary btn-md">
            Kembali ke Studio Utama →
          </Link>
          <Link href="/courses" className="btn btn-secondary btn-md">
            Buka Kurikulum
          </Link>
        </div>
      </div>
    </div>
  );
}
