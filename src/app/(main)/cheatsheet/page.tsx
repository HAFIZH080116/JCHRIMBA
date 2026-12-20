import type { Metadata } from "next";
import { CheatsheetBrowser } from "@/components/cheatsheet/CheatsheetBrowser";
import { buildCanonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Kamus Kode & Blueprint Cheat Sheet",
  description:
    "Referensi kilat sintaks HTML5 semantik, tata letak CSS3 Flexbox, dan manipulasi DOM JavaScript aman di Studio JCHRIMBA.",
  alternates: { canonical: buildCanonicalUrl("/cheatsheet") },
  openGraph: {
    url: buildCanonicalUrl("/cheatsheet"),
    title: "Kamus Kode & Blueprint Cheat Sheet | JCHRIMBA",
    description:
      "Referensi kilat sintaks HTML5 semantik, tata letak CSS3 Flexbox, dan manipulasi DOM JavaScript aman di Studio JCHRIMBA.",
  },
};

export default function CheatsheetPage() {
  return (
    <div className="catalog blueprint-surface">
      <div className="container">
        <div className="catalog-header">
          <span className="studio-eyebrow">KAMUS KODE RINGKAS</span>
          <h1>
            Kamus Kilat <span className="editorial-serif">HTML, CSS &amp; JS</span>
          </h1>
          <p style={{ maxWidth: "680px" }}>
            Ringkasan kode praktis untuk membuat struktur halaman HTML, mengatur tata letak CSS,
            hingga memanipulasi halaman dengan JavaScript yang aman. Salin contoh atau buka langsung
            di Lab Playground.
          </p>
        </div>

        <CheatsheetBrowser />
      </div>
    </div>
  );
}

