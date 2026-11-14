import type { Metadata } from "next";
import Link from "next/link";
import { PlaygroundStudio } from "@/components/playground/PlaygroundStudio";
import { decodePlaygroundSnippet } from "@/lib/playground-codec";

export const metadata: Metadata = {
  title: "Lab Playground Interaktif",
  description:
    "Ruang eksperimen bebas HTML, CSS, dan JavaScript di dalam sandbox terisolasi JCHRIMBA dengan tautan berbagi snippet dan ekspor berkas .html mandiri.",
};

interface PlaygroundPageProps {
  searchParams: Promise<{ s?: string | string[] }>;
}

export default async function PlaygroundPage({ searchParams }: PlaygroundPageProps) {
  const sp = await searchParams;
  const rawToken = Array.isArray(sp.s) ? sp.s[0] : sp.s;
  const sharedSnippet = decodePlaygroundSnippet(rawToken);

  return (
    <div className="catalog blueprint-surface" style={{ paddingTop: "2.5rem" }}>
      <div className="container">
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "1.5rem",
            flexWrap: "wrap",
            marginBottom: "1.75rem",
            paddingBottom: "1.5rem",
            borderBottom: "1px solid var(--color-surface-800)",
          }}
        >
          <div>
            <span className="studio-eyebrow">RUANG EKSPERIMEN BEBAS // WORKBENCH STUDIO</span>
            <h1 style={{ marginTop: "0.4rem", marginBottom: "0.35rem" }}>
              Lab Playground <span className="editorial-serif">HTML · CSS · JS</span>
            </h1>
            <p style={{ maxWidth: "640px", fontSize: "0.95rem" }}>
              Uji ide antarmuka dan skrip JavaScript secara instan di sandbox terisolasi, bagikan
              tautan snippet ke rekan belajar, atau unduh sebagai berkas <code>.html</code> mandiri.
            </p>
          </div>

          <Link href="/courses" className="btn btn-secondary btn-md">
            Lihat Kurikulum Terstruktur →
          </Link>
        </div>

        <PlaygroundStudio initialSharedSnippet={sharedSnippet} />
      </div>
    </div>
  );
}
