"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Lightweight top route progress bar (replaces jarring full-screen loading overlays).
 * Starts on internal link navigation clicks and completes smoothly when pathname/searchParams update.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"idle" | "loading" | "completing">("idle");

  // Complete bar whenever route finishes changing
  useEffect(() => {
    if (status !== "loading") return;
    const finishTimer = window.setTimeout(() => {
      setStatus("completing");
    }, 40);
    const hideTimer = window.setTimeout(() => {
      setStatus("idle");
    }, 320);

    return () => {
      window.clearTimeout(finishTimer);
      window.clearTimeout(hideTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  // Safety timeout so the bar never stays stuck if navigation is aborted
  useEffect(() => {
    if (status !== "loading") return;
    const fallback = window.setTimeout(() => setStatus("idle"), 5000);
    return () => window.clearTimeout(fallback);
  }, [status]);

  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      ) {
        return;
      }

      try {
        const nextUrl = new URL(href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        const isSamePage =
          nextUrl.pathname === window.location.pathname &&
          nextUrl.search === window.location.search;
        if (isSamePage) return;

        setStatus("loading");
      } catch {
        // Ignore malformed URLs
      }
    }

    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, []);

  if (status === "idle") return null;

  return (
    <div
      className={`route-progress-bar route-progress-${status}`}
      role="progressbar"
      aria-label="Memuat halaman"
    />
  );
}
