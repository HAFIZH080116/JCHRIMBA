import Link from "next/link";
import { IconBrandMark, IconShieldLock } from "@/components/ui/Icons";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
            <span className="footer-brand">
              <IconBrandMark size={18} />
              <span>JCHRIMBA</span>
            </span>
            <span className="footer-copy">
              PLATFORM BELAJAR PEMROGRAMAN WEB · © {new Date().getFullYear()}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
                color: "var(--color-jade)",
                marginRight: "0.35rem",
              }}
            >
              <IconShieldLock size={14} />
              <span>Ruang Praktik Kode Aman</span>
            </span>
            <Link href="/courses" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Materi Pembelajaran
            </Link>
            <Link href="/roadmap" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Peta Belajar
            </Link>
            <Link href="/playground" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Lab Playground
            </Link>
            <Link href="/cheatsheet" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Kamus Kode
            </Link>
            <Link href="/panduan" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Panduan Studio
            </Link>
            <Link href="/ruang-dengar" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Ruang Dengar
            </Link>
            <Link href="/lapor-bug" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Lapor Bug
            </Link>
            <Link href="/verify" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Verifikasi Sertifikat
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
