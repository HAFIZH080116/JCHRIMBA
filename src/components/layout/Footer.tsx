import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <span className="footer-brand gradient-text">JCHRIMBA</span>
          <p className="footer-copy">
            Belajar kode, langsung terasa. © {new Date().getFullYear()} JCHRIMBA
          </p>
          <div style={{ display: "flex", gap: "1rem" }}>
            <Link href="/courses" className="navbar-link" style={{ fontSize: "0.875rem" }}>
              Kursus
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
