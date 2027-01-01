import type { Metadata } from "next";
import { CheatsheetBrowser } from "@/components/cheatsheet/CheatsheetBrowser";
import { buildCanonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Kamus Kode & Blueprint Cheat Sheet",
  description:
    "Referensi kilat sintaks HTML5, CSS3 Grid & Flexbox, JavaScript ES6/DOM, TypeScript & React, Python, Git & GitHub, HTTP/Keamanan Web, serta SQL & PostgreSQL di JCHRIMBA.",
  alternates: { canonical: buildCanonicalUrl("/cheatsheet") },
  openGraph: {
    url: buildCanonicalUrl("/cheatsheet"),
    title: "Kamus Kode & Blueprint Cheat Sheet | JCHRIMBA",
    description:
      "Referensi kilat sintaks HTML5, CSS3 Grid & Flexbox, JavaScript ES6/DOM, TypeScript & React, Python, Git & GitHub, HTTP/Keamanan Web, serta SQL & PostgreSQL di JCHRIMBA.",
  },
};

export default function CheatsheetPage() {
  return (
    <div className="catalog blueprint-surface">
      <div className="container">
        <div className="catalog-header">
          <span className="studio-eyebrow">KAMUS KODE RINGKAS</span>
          <h1>
            Kamus Kilat <span className="editorial-serif">Developer Web</span>
          </h1>
          <p style={{ maxWidth: "700px" }}>
            Ringkasan kode praktis HTML, CSS, JavaScript, Git &amp; GitHub, HTTP &amp; Keamanan Web,
            serta SQL &amp; PostgreSQL. Salin contoh atau buka langsung di Lab Playground.
          </p>
        </div>

        <CheatsheetBrowser />
      </div>
    </div>
  );
}

