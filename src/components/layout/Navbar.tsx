import Link from "next/link";

interface NavbarProps {
  /** If true, show auth links (Login/Daftar) — used on public pages */
  showAuth?: boolean;
}

export function Navbar({ showAuth = true }: NavbarProps) {
  return (
    <header className="navbar">
      <nav className="container" aria-label="Navigasi utama">
        <div className="navbar-inner">
          {/* Logo */}
          <Link href="/" className="navbar-logo" aria-label="JCHRIMBA — Halaman utama">
            <span className="navbar-logo-text gradient-text">JCHRIMBA</span>
          </Link>

          {/* Nav links */}
          <ul className="navbar-links" role="list">
            <li>
              <Link href="/courses" className="navbar-link">
                Kursus
              </Link>
            </li>
          </ul>

          {/* Auth buttons */}
          {showAuth && (
            <div className="navbar-auth">
              <Link href="/login" className="btn btn-ghost btn-sm">
                Masuk
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Daftar Gratis
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
