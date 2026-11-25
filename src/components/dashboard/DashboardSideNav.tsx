"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconAward,
  IconBookBlueprint,
  IconCompass,
  IconSettings,
  IconTerminal,
} from "@/components/ui/Icons";

const DASHBOARD_MENU_ITEMS = [
  {
    href: "/dashboard",
    label: "Ringkasan Belajar",
    exact: true,
    icon: <IconCompass size={16} />,
  },
  {
    href: "/dashboard/submissions",
    label: "Riwayat Jawaban",
    exact: false,
    icon: <IconTerminal size={16} />,
  },
  {
    href: "/dashboard/profile",
    label: "Profil & Sertifikat",
    exact: false,
    icon: <IconSettings size={16} />,
  },
  {
    href: "/courses",
    label: "Katalog Materi",
    exact: false,
    icon: <IconBookBlueprint size={16} />,
  },
  {
    href: "/verify",
    label: "Cek Sertifikat",
    exact: false,
    icon: <IconAward size={16} />,
  },
] as const;

export function DashboardSideNav() {
  const pathname = usePathname() ?? "";

  return (
    <aside className="side-nav-panel" aria-label="Menu samping dashboard">
      <div className="side-nav-heading">MENU PELAJAR</div>
      <nav className="side-nav-list">
        {DASHBOARD_MENU_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`side-nav-link${isActive ? " active" : ""}`}
            >
              <span className="side-nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
