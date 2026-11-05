"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type StudioTheme = "dark" | "light";

export const THEME_STORAGE_KEY = "jchrimba:theme:v1";

function subscribeNoop() {
  return () => {};
}

function readStoredTheme(): StudioTheme {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function ThemeToggle() {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const [overrideTheme, setOverrideTheme] = useState<StudioTheme | null>(null);
  const activeTheme: StudioTheme =
    overrideTheme ?? (isHydrated ? readStoredTheme() : "dark");

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = activeTheme;
  }, [activeTheme]);

  const handleToggle = () => {
    const next: StudioTheme = activeTheme === "dark" ? "light" : "dark";
    setOverrideTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = next;
    }
  };

  const isLight = activeTheme === "light";

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="sandbox-action-btn"
      aria-label={
        isLight
          ? "Beralih ke tema gelap (Atelier Kode)"
          : "Beralih ke tema terang (Blueprint Kertas)"
      }
      title={
        isLight
          ? "Mode aktif: Blueprint Kertas (klik untuk Atelier Gelap)"
          : "Mode aktif: Atelier Gelap (klik untuk Blueprint Kertas)"
      }
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.35rem",
        padding: "0.35rem 0.6rem",
        fontSize: "0.72rem",
        fontFamily: "var(--font-mono)",
      }}
    >
      <span aria-hidden="true" style={{ fontSize: "0.82rem", lineHeight: 1 }}>
        {isLight ? "☀" : "☾"}
      </span>
      <span className="theme-toggle-label">{isLight ? "KERTAS" : "ATELIER"}</span>
    </button>
  );
}

