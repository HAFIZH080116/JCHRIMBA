"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { IconMenu, IconClose } from "@/components/ui/Icons";
import { CommandPalette } from "./CommandPalette";
import { ThemeToggle } from "./ThemeToggle";

interface NavbarClientProps {
  userName: string | null;
  isAdmin?: boolean;
}

interface NavLinkItem {
  href: string;
  label: string;
  exactOnly?: boolean;
  hashOnly?: boolean;
  matchPrefixes?: readonly string[];
}

const LEARNER_NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/courses", label: "Materi Pembelajaran", matchPrefixes: ["/courses", "/learn", "/exercise"] },
  { href: "/playground", label: "Lab Playground" },
  { href: "/cheatsheet", label: "Kamus Kode" },
  { href: "/panduan", label: "Panduan" },
  { href: "/ruang-dengar", label: "Ruang Dengar" },
  { href: "/lapor-bug", label: "Lapor Bug" },
];

const ADMIN_NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/admin", label: "Pusat Pantau", exactOnly: true },
  { href: "/admin#laporan-bug", label: "Kotak Masuk Bug & Saran", hashOnly: true },
  { href: "/admin#pantau-pelajar", label: "Pemantauan Pelajar", hashOnly: true },
  { href: "/admin#diagnostik", label: "Diagnostik & Perbaikan", hashOnly: true },
];

function isRouteActive(pathname: string, item: NavLinkItem): boolean {
  const { href, exactOnly, hashOnly, matchPrefixes } = item;
  if (!pathname || hashOnly || href.includes("#")) {
    return false;
  }
  if (exactOnly) {
    return pathname === href;
  }
  if (matchPrefixes) {
    return matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  }
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

function clearSharedBrowserSessionData() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith("jchrimba:") || key === "jchrimba_bug_tickets_v1")
      ) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted modes
  }
}

export function NavbarClient({ userName, isAdmin = false }: NavbarClientProps) {
  const pathname = usePathname() ?? "";
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const initial = userName ? userName.charAt(0).toUpperCase() : "";

  return (
    <>
      <nav className="navbar-links" aria-label="Navigasi utama">
        {isAdmin
          ? ADMIN_NAV_LINKS.map((item) => {
              const active = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`navbar-link${active ? " active" : ""}`}
                >
                  {item.label}
                </Link>
              );
            })
          : LEARNER_NAV_LINKS.map((item) => {
              const active = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`navbar-link${active ? " active" : ""}`}
                >
                  {item.label}
                </Link>
              );
            })}
      </nav>

      <div className="navbar-auth">
        <CommandPalette />
        <ThemeToggle />

        {userName ? (
          <div style={{ position: "relative" }}>
            <button
              id="navbar-user-btn"
              type="button"
              onClick={() => setIsUserMenuOpen((v) => !v)}
              className="btn btn-secondary btn-sm"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
              aria-expanded={isUserMenuOpen}
              aria-haspopup="true"
            >
              <span className="navbar-user-chip">{initial}</span>
              <span
                style={{
                  maxWidth: "120px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {userName.split(" ")[0]}
              </span>
              <span style={{ fontSize: "0.6rem", color: "var(--color-text-muted)" }}>▾</span>
            </button>

            {isUserMenuOpen && (
              <>
                <div
                  style={{ position: "fixed", inset: 0, zIndex: 40 }}
                  onClick={() => setIsUserMenuOpen(false)}
                  aria-hidden
                />
                <div role="menu" className="navbar-dropdown">
                  <div
                    style={{
                      padding: "0.65rem 1rem",
                      borderBottom: "1px solid var(--color-surface-700)",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.7rem",
                      color: "var(--color-text-muted)",
                    }}
                  >
                    {isAdmin ? `PANEL PENGELOLA · ADMIN` : `AKUN PELAJAR`}
                  </div>

                  {isAdmin ? (
                    <>
                      <Link
                        href="/admin"
                        className="navbar-link"
                        style={{
                          display: "block",
                          padding: "0.7rem 1rem",
                          borderRadius: 0,
                          color: "var(--color-accent)",
                          fontWeight: 700,
                        }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Pusat Pantau Admin
                      </Link>
                      <Link
                        href="/admin#laporan-bug"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Kotak Masuk Laporan Bug &amp; Saran
                      </Link>
                      <Link
                        href="/admin#pantau-pelajar"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Pantau Pelajar &amp; Latihan
                      </Link>
                      <Link
                        href="/admin#diagnostik"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Pemeriksaan &amp; Perbaikan Materi
                      </Link>
                      <Link
                        href="/dashboard/profile"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Pengaturan Akun Admin
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/dashboard"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Dashboard &amp; Progres
                      </Link>
                      <Link
                        href="/dashboard/submissions"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Riwayat Jawaban Latihan
                      </Link>
                      <Link
                        href="/dashboard/profile"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Profil &amp; Sertifikat
                      </Link>
                      <Link
                        href="/playground"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Lab Playground
                      </Link>
                      <Link
                        href="/cheatsheet"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Kamus Kode Kilat
                      </Link>
                      <Link
                        href="/verify"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Verifikasi Sertifikat
                      </Link>
                      <Link
                        href="/courses"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Materi Pembelajaran
                      </Link>
                      <Link
                        href="/ruang-dengar"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Ruang Dengar (Kritik &amp; Saran)
                      </Link>
                      <Link
                        href="/lapor-bug"
                        className="navbar-link"
                        style={{ display: "block", padding: "0.7rem 1rem", borderRadius: 0 }}
                        onClick={() => setIsUserMenuOpen(false)}
                        role="menuitem"
                      >
                        Lapor Bug ke Developer
                      </Link>
                    </>
                  )}

                  <div style={{ height: "1px", background: "var(--color-surface-700)" }} />
                  <button
                    id="navbar-logout-btn"
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      clearSharedBrowserSessionData();
                      signOut({ callbackUrl: "/" });
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      padding: "0.7rem 1rem",
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      color: "#f87171",
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Keluar Akun
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="navbar-desktop-guest" style={{ display: "flex", gap: "0.5rem" }}>
            <Link href="/login" className="btn btn-ghost btn-sm">
              Masuk
            </Link>
            <Link href="/register" className="btn btn-primary btn-sm">
              Daftar Gratis
            </Link>
          </div>
        )}

        <button
          type="button"
          className="navbar-mobile-toggle"
          onClick={() => setIsMobileOpen((v) => !v)}
          aria-expanded={isMobileOpen}
          aria-label={isMobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        >
          {isMobileOpen ? <IconClose size={18} /> : <IconMenu size={18} />}
        </button>
      </div>

      {isMobileOpen && (
        <nav
          className="navbar-mobile-drawer"
          aria-label="Navigasi seluler"
          style={{ width: "100%" }}
        >
          {isAdmin ? (
            <>
              <Link
                href="/admin"
                aria-current={pathname === "/admin" ? "page" : undefined}
                className={`navbar-link${pathname === "/admin" ? " active" : ""}`}
                onClick={() => setIsMobileOpen(false)}
              >
                Pusat Pantau Admin
              </Link>
              <Link
                href="/admin#laporan-bug"
                className="navbar-link"
                onClick={() => setIsMobileOpen(false)}
              >
                Kotak Masuk Bug &amp; Saran
              </Link>
              <Link
                href="/admin#pantau-pelajar"
                className="navbar-link"
                onClick={() => setIsMobileOpen(false)}
              >
                Pemantauan Pelajar
              </Link>
              <Link
                href="/admin#diagnostik"
                className="navbar-link"
                onClick={() => setIsMobileOpen(false)}
              >
                Diagnostik &amp; Perbaikan Materi
              </Link>
              <Link
                href="/dashboard/profile"
                aria-current={pathname === "/dashboard/profile" ? "page" : undefined}
                className={`navbar-link${pathname === "/dashboard/profile" ? " active" : ""}`}
                onClick={() => setIsMobileOpen(false)}
              >
                Pengaturan Akun Admin
              </Link>
              {userName && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ marginTop: "0.35rem" }}
                  onClick={() => {
                    setIsMobileOpen(false);
                    clearSharedBrowserSessionData();
                    signOut({ callbackUrl: "/" });
                  }}
                >
                  Keluar ({userName.split(" ")[0]})
                </button>
              )}
            </>
          ) : (
            <>
              {LEARNER_NAV_LINKS.map((item) => {
                const active = isRouteActive(pathname, item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`navbar-link${active ? " active" : ""}`}
                    onClick={() => setIsMobileOpen(false)}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/verify"
                aria-current={pathname === "/verify" ? "page" : undefined}
                className={`navbar-link${pathname === "/verify" ? " active" : ""}`}
                onClick={() => setIsMobileOpen(false)}
              >
                Verifikasi Sertifikat
              </Link>
              {userName ? (
                <>
                  <Link
                    href="/dashboard/submissions"
                    aria-current={pathname === "/dashboard/submissions" ? "page" : undefined}
                    className={`navbar-link${pathname === "/dashboard/submissions" ? " active" : ""}`}
                    onClick={() => setIsMobileOpen(false)}
                  >
                    Riwayat Jawaban Latihan
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    aria-current={pathname === "/dashboard/profile" ? "page" : undefined}
                    className={`navbar-link${pathname === "/dashboard/profile" ? " active" : ""}`}
                    onClick={() => setIsMobileOpen(false)}
                  >
                    Profil &amp; Sertifikat
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    style={{ marginTop: "0.35rem" }}
                    onClick={() => {
                      setIsMobileOpen(false);
                      clearSharedBrowserSessionData();
                      signOut({ callbackUrl: "/" });
                    }}
                  >
                    Keluar ({userName.split(" ")[0]})
                  </button>
                </>
              ) : (
                <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.35rem" }}>
                  <Link
                    href="/login"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => setIsMobileOpen(false)}
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/register"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => setIsMobileOpen(false)}
                  >
                    Daftar Gratis
                  </Link>
                </div>
              )}
            </>
          )}
        </nav>
      )}
    </>
  );
}
