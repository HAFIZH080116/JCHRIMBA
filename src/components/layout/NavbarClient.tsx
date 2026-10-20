"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";

interface NavbarClientProps {
  userName: string;
}

export function NavbarClient({ userName }: NavbarClientProps) {
  const [isOpen, setIsOpen] = useState(false);
  const initial = userName.charAt(0).toUpperCase();

  return (
    <div style={{ position: "relative" }}>
      <button
        id="navbar-user-btn"
        onClick={() => setIsOpen((v) => !v)}
        className="btn btn-ghost btn-sm"
        style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, var(--color-purple-500), var(--color-cyan-500))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "0.75rem",
            fontWeight: 700,
            color: "#fff",
            flexShrink: 0,
          }}
        >
          {initial}
        </span>
        <span style={{ maxWidth: "120px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {userName.split(" ")[0]}
        </span>
        <span style={{ fontSize: "0.625rem", color: "var(--color-text-muted)" }}>▼</span>
      </button>

      {isOpen && (
        <>
          {/* Overlay to close on click outside */}
          <div
            style={{ position: "fixed", inset: 0, zIndex: 40 }}
            onClick={() => setIsOpen(false)}
            aria-hidden
          />
          <div
            role="menu"
            style={{
              position: "absolute",
              right: 0,
              top: "calc(100% + 8px)",
              minWidth: "180px",
              background: "var(--color-surface-800)",
              border: "1px solid var(--color-surface-600)",
              borderRadius: "var(--radius-md)",
              boxShadow: "var(--shadow-card)",
              zIndex: 50,
              overflow: "hidden",
            }}
          >
            <Link
              href="/dashboard"
              className="navbar-link"
              style={{ display: "block", padding: "0.75rem 1rem", fontSize: "0.9rem" }}
              onClick={() => setIsOpen(false)}
              role="menuitem"
            >
              📊 Dashboard
            </Link>
            <div style={{ height: "1px", background: "var(--color-surface-700)" }} />
            <button
              id="navbar-logout-btn"
              role="menuitem"
              onClick={() => { setIsOpen(false); signOut({ callbackUrl: "/" }); }}
              style={{
                display: "block",
                width: "100%",
                padding: "0.75rem 1rem",
                textAlign: "left",
                background: "transparent",
                border: "none",
                color: "hsl(0 80% 70%)",
                fontSize: "0.9rem",
                cursor: "pointer",
              }}
            >
              🚪 Keluar
            </button>
          </div>
        </>
      )}
    </div>
  );
}
