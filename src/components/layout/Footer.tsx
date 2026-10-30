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
              ATELIER PEMROGRAMAN WEB INTERAKTIF · © {new Date().getFullYear()}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
                color: "var(--color-jade)",
              }}
            >
              <IconShieldLock size={14} />
              <span>OWASP SANDBOX ISOLATED</span>
            </span>
            <Link href="/courses" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Kurikulum
            </Link>
            <Link href="/login" className="navbar-link" style={{ fontSize: "0.8125rem" }}>
              Akses Studio
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
