import Link from "next/link";
import { auth } from "@/lib/auth";
import { NavbarClient } from "./NavbarClient";
import { IconBrandMark } from "@/components/ui/Icons";

export async function Navbar() {
  const session = await auth();
  const user = session?.user ?? null;
  const userName = user ? (user.name ?? user.email ?? "Pelajar") : null;

  return (
    <header className="navbar">
      <div className="container">
        <div
          className="navbar-inner"
          style={{
            flexWrap: "wrap",
            height: "auto",
            minHeight: "64px",
            paddingBlock: "0.65rem",
          }}
        >
          <Link href="/" className="navbar-brand" aria-label="JCHRIMBA — ke beranda">
            <IconBrandMark size={22} />
            <span className="navbar-brand-text">JCHRIMBA</span>
            <span className="navbar-brand-tag">STUDIO</span>
          </Link>

          <nav className="navbar-links" aria-label="Navigasi utama">
            <Link href="/courses" className="navbar-link">
              Kurikulum
            </Link>
            <Link href="/playground" className="navbar-link">
              Lab Playground
            </Link>
            {user && (
              <Link href="/dashboard" className="navbar-link">
                Dashboard
              </Link>
            )}
          </nav>

          <NavbarClient userName={userName} />
        </div>
      </div>
    </header>
  );
}
