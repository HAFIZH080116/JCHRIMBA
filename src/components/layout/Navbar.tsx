import Link from "next/link";
import { auth } from "@/lib/auth";
import { NavbarClient } from "./NavbarClient";

export async function Navbar() {
  const session = await auth();
  const user = session?.user ?? null;

  return (
    <header className="navbar">
      <div className="container">
        <div className="navbar-inner">
          <Link href="/" className="navbar-brand" aria-label="JCHRIMBA — ke beranda">
            <span className="gradient-text">JCHRIMBA</span>
          </Link>

          <nav className="navbar-links" aria-label="Navigasi utama">
            <Link href="/courses" className="navbar-link">Kursus</Link>
            {user && (
              <Link href="/dashboard" className="navbar-link">Dashboard</Link>
            )}
          </nav>

          <div className="navbar-auth">
            {user ? (
              <NavbarClient userName={user.name ?? user.email ?? "Pengguna"} />
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm">Masuk</Link>
                <Link href="/register" className="btn btn-primary btn-sm">Daftar Gratis</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
