"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { IconSearch } from "@/components/ui/Icons";
import type { SearchCatalogItem } from "@/app/api/search/route";

const QUICK_ACTIONS: SearchCatalogItem[] = [
  {
    id: "action:playground",
    kind: "exercise",
    title: "Buka Lab Playground Interaktif",
    subtitle: "Eksperimen bebas HTML, CSS, & JS + ekspor berkas .html",
    href: "/playground",
    badge: "STUDIO",
  },
  {
    id: "action:cheatsheet",
    kind: "lesson",
    title: "Kamus Kode HTML, CSS, & JavaScript",
    subtitle: "Ringkasan kode HTML, CSS, & JavaScript beserta contoh siap pakai",
    href: "/cheatsheet",
    badge: "KAMUS",
  },
  {
    id: "action:courses",
    kind: "course",
    title: "Materi Pembelajaran & Kursus",
    subtitle: "Jelajahi seluruh modul HTML, CSS, JS, Git, Keamanan Web & Proyek Akhir",
    href: "/courses",
    badge: "MATERI",
  },
  {
    id: "action:roadmap",
    kind: "course",
    title: "Peta Belajar & Roadmap Web",
    subtitle: "Urutan belajar dari nol hingga proyek aplikasi dan kolaborasi GitHub",
    href: "/roadmap",
    badge: "ROADMAP",
  },
  {
    id: "action:ruang-dengar",
    kind: "lesson",
    title: "Ruang Dengar — Kritik & Saran",
    subtitle: "Sampaikan kritik membangun dan usulan fitur atau materi baru",
    href: "/ruang-dengar",
    badge: "MASUKAN",
  },
  {
    id: "action:lapor-bug",
    kind: "lesson",
    title: "Lapor Bug & Kendala Teknis",
    subtitle: "Kirim laporan error atau masalah teknis lengkap ke developer",
    href: "/lapor-bug",
    badge: "BUG",
  },
  {
    id: "action:verify",
    kind: "course",
    title: "Portal Verifikasi Sertifikat Publik",
    subtitle: "Cek keaslian nomor seri sertifikat kelulusan JCH-...",
    href: "/verify",
    badge: "VERIFIKASI",
  },
  {
    id: "action:panduan",
    kind: "lesson",
    title: "Panduan Belajar & Pintasan Keyboard",
    subtitle: "Cara belajar 4 tahap, pintasan tombol, dan tanya jawab keamanan",
    href: "/panduan",
    badge: "PANDUAN",
  },
  {
    id: "action:dashboard",
    kind: "course",
    title: "Dashboard & Progres Belajar",
    subtitle: "Pantau perkembangan materi, catatan belajar, dan sertifikat",
    href: "/dashboard",
    badge: "AKUN",
  },
  {
    id: "action:submissions",
    kind: "exercise",
    title: "Riwayat Jawaban Latihan",
    subtitle: "Tinjau seluruh riwayat jawaban latihan dan cuplikan kode Anda",
    href: "/dashboard/submissions",
    badge: "RIWAYAT",
  },
];

export function CommandPalette() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<SearchCatalogItem[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Lazy-fetch catalog once on first open
  useEffect(() => {
    if (!isOpen) return;
    setTimeout(() => inputRef.current?.focus(), 20);

    if (hasLoaded) return;
    let cancelled = false;
    fetch("/api/search")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (!cancelled && Array.isArray(data.items)) {
          setCatalog(data.items);
          setHasLoaded(true);
        }
      })
      .catch(() => {
        // Ignore network error
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, hasLoaded]);

  const results = useMemo(() => {
    const all = [...QUICK_ACTIONS, ...catalog];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 14);
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [query, catalog]);

  const clampedIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  function navigateTo(href: string) {
    setIsOpen(false);
    setQuery("");
    router.push(href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (results.length > 0 ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        results.length > 0 ? (i - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter" && results[clampedIndex]) {
      e.preventDefault();
      navigateTo(results[clampedIndex].href);
    }
  }

  return (
    <>
      <button
        type="button"
        className="cmd-trigger-btn"
        onClick={() => setIsOpen(true)}
        aria-label="Cari materi atau latihan (Ctrl+K)"
      >
        <IconSearch size={14} />
        <span className="cmd-trigger-label">Cari materi...</span>
        <kbd className="cmd-trigger-kbd">Ctrl K</kbd>
      </button>

      {isOpen && (
        <div
          className="cmd-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Palet Pencarian Studio"
          onClick={() => setIsOpen(false)}
        >
          <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cmd-input-row">
              <IconSearch size={16} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Ketik topik, materi, atau latihan (mis. Flexbox, Tabel, Fungsi)..."
                className="cmd-input"
              />
              <button
                type="button"
                className="cmd-esc-btn"
                onClick={() => setIsOpen(false)}
              >
                ESC
              </button>
            </div>

            <div className="cmd-results" role="listbox">
              {results.length === 0 ? (
                <div className="cmd-empty">
                  Tidak ditemukan materi untuk &ldquo;{query}&rdquo;.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={idx === clampedIndex}
                    className={`cmd-item${idx === clampedIndex ? " active" : ""}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => navigateTo(item.href)}
                  >
                    <div className="cmd-item-text">
                      <span className="cmd-item-title">{item.title}</span>
                      <span className="cmd-item-sub">{item.subtitle}</span>
                    </div>
                    <span className="cmd-item-badge">{item.badge}</span>
                  </button>
                ))
              )}
            </div>

            <div className="cmd-footer">
              <span>↑↓ Navigasi</span>
              <span>↵ Buka</span>
              <span>Esc Tutup</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
