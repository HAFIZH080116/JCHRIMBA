import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
};

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        textAlign: "center",
        padding: "4rem 2rem",
      }}
    >
      <div style={{ fontSize: "4rem" }}>🔍</div>
      <h1 style={{ fontSize: "2rem" }}>404 — Halaman Tidak Ditemukan</h1>
      <p style={{ color: "var(--color-text-secondary)" }}>
        Halaman yang kamu cari tidak ada atau telah dipindahkan.
      </p>
      <Link href="/" className="btn btn-primary btn-md">
        Kembali ke Beranda
      </Link>
    </div>
  );
}
