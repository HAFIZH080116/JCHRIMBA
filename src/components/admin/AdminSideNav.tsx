"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBookBlueprint,
  IconCompass,
  IconSettings,
  IconShieldLock,
  IconTerminal,
} from "@/components/ui/Icons";

interface AdminSideNavProps {
  unresolvedFeedbackCount: number;
  totalStudents: number;
}

export function AdminSideNav({
  unresolvedFeedbackCount,
  totalStudents,
}: AdminSideNavProps) {
  const pathname = usePathname() ?? "";
  const [activeHash, setActiveHash] = useState<string>("#ringkasan");

  useEffect(() => {
    const syncHash = () => {
      setActiveHash(window.location.hash || "#ringkasan");
    };
    const rafId = window.requestAnimationFrame(syncHash);
    window.addEventListener("hashchange", syncHash);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("hashchange", syncHash);
    };
  }, []);

  const sections = [
    {
      hash: "#ringkasan",
      label: "Ringkasan Utama",
      icon: <IconCompass size={16} />,
      badge: null,
    },
    {
      hash: "#laporan-bug",
      label: "Kotak Masuk Bug & Saran",
      icon: <IconTerminal size={16} />,
      badge: unresolvedFeedbackCount > 0 ? String(unresolvedFeedbackCount) : null,
    },
    {
      hash: "#pantau-pelajar",
      label: "Pantau Pelajar",
      icon: <IconShieldLock size={16} />,
      badge: String(totalStudents),
    },
    {
      hash: "#diagnostik",
      label: "Kesesuaian Materi & Tes",
      icon: <IconBookBlueprint size={16} />,
      badge: null,
    },
  ] as const;

  return (
    <aside className="side-nav-panel" aria-label="Menu samping admin">
      <div className="side-nav-heading">MENU PENGELOLA</div>
      <nav className="side-nav-list">
        {sections.map((sec) => {
          const isActive = pathname === "/admin" && activeHash === sec.hash;
          return (
            <a
              key={sec.hash}
              href={sec.hash}
              onClick={() => setActiveHash(sec.hash)}
              aria-current={isActive ? "location" : undefined}
              className={`side-nav-link${isActive ? " active" : ""}`}
            >
              <span className="side-nav-icon" aria-hidden="true">
                {sec.icon}
              </span>
              <span style={{ flex: 1 }}>{sec.label}</span>
              {sec.badge && <span className="side-nav-pill">{sec.badge}</span>}
            </a>
          );
        })}

        <Link
          href="/dashboard/profile"
          aria-current={pathname === "/dashboard/profile" ? "page" : undefined}
          className={`side-nav-link${pathname === "/dashboard/profile" ? " active" : ""}`}
        >
          <span className="side-nav-icon" aria-hidden="true">
            <IconSettings size={16} />
          </span>
          <span>Pengaturan Akun</span>
        </Link>
      </nav>
    </aside>
  );
}
