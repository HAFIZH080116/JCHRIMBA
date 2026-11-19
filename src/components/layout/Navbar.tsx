import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NavbarClient } from "./NavbarClient";
import { IconBrandMark } from "@/components/ui/Icons";

export async function Navbar() {
  const session = await auth();
  const sessionUser = session?.user ?? null;

  let userName: string | null = null;
  let isAdmin = false;

  if (sessionUser?.id) {
    try {
      const dbUser = await db.user.findUnique({
        where: { id: sessionUser.id },
        select: { name: true, email: true, role: true },
      });
      userName = dbUser?.name ?? sessionUser.name ?? dbUser?.email ?? sessionUser.email ?? "Pelajar";
      isAdmin = dbUser?.role === "ADMIN";
    } catch (err) {
      console.warn(
        "[Navbar] Database tidak dapat dijangkau sementara (misal: cold-start Neon), fallback ke data sesi JWT:",
        err instanceof Error ? err.message : String(err)
      );
      userName = sessionUser.name ?? sessionUser.email ?? "Pelajar";
      isAdmin = sessionUser.role === "ADMIN";
    }
  }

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
          <Link
            href={isAdmin ? "/admin" : "/"}
            className="navbar-brand"
            aria-label="JCHRIMBA — ke beranda"
          >
            <IconBrandMark size={22} />
            <span className="navbar-brand-text">JCHRIMBA</span>
            <span className="navbar-brand-tag">{isAdmin ? "PANEL ADMIN" : "BELAJAR WEB"}</span>
          </Link>

          <nav className="navbar-links" aria-label="Navigasi utama">
            {isAdmin ? (
              <>
                <Link href="/admin" className="navbar-link">
                  Pusat Pantau
                </Link>
                <Link href="/admin#laporan-bug" className="navbar-link">
                  Kotak Masuk Bug &amp; Saran
                </Link>
                <Link href="/admin#pantau-pelajar" className="navbar-link">
                  Pemantauan Pelajar
                </Link>
                <Link href="/admin#diagnostik" className="navbar-link">
                  Diagnostik &amp; Perbaikan
                </Link>
              </>
            ) : (
              <>
                <Link href="/dashboard" className="navbar-link">
                  Dashboard
                </Link>
                <Link href="/courses" className="navbar-link">
                  Materi Pembelajaran
                </Link>
                <Link href="/playground" className="navbar-link">
                  Lab Playground
                </Link>
                <Link href="/cheatsheet" className="navbar-link">
                  Kamus Kode
                </Link>
                <Link href="/panduan" className="navbar-link">
                  Panduan
                </Link>
                <Link href="/ruang-dengar" className="navbar-link">
                  Ruang Dengar
                </Link>
                <Link href="/lapor-bug" className="navbar-link">
                  Lapor Bug
                </Link>
              </>
            )}
          </nav>

          <NavbarClient userName={userName} isAdmin={isAdmin} />
        </div>
      </div>
    </header>
  );
}
