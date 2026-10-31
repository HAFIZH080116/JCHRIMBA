import type { Metadata } from "next";
import { CheatsheetBrowser } from "@/components/cheatsheet/CheatsheetBrowser";

export const metadata: Metadata = {
  title: "Kamus Kode & Blueprint Cheat Sheet",
  description:
    "Referensi kilat sintaks HTML5 semantik, tata letak CSS3 Flexbox, dan manipulasi DOM JavaScript aman di Studio JCHRIMBA.",
};

export default function CheatsheetPage() {
  return (
    <div className="catalog blueprint-surface">
      <div className="container">
        <div className="catalog-header">
          <span className="studio-eyebrow">REFERENSI TEKNIS // KAMUS SINTAKS</span>
          <h1>
            Kamus Kilat <span className="editorial-serif">HTML, CSS &amp; JS</span>
          </h1>
          <p style={{ maxWidth: "680px" }}>
            Lembar contekan praktis untuk pola struktur semantik, rumus tata letak responsif, dan
            manipulasi DOM anti-XSS. Salin potongan kode atau buka langsung di Lab Playground.
          </p>
        </div>

        <CheatsheetBrowser />
      </div>
    </div>
  );
}

