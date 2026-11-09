import type { Metadata } from "next";
import { RuangDengarForm } from "@/components/feedback/RuangDengarForm";
import { IconShieldLock, IconTerminal, IconBookBlueprint } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Ruang Dengar — Kritik, Saran & Laporan Bug",
  description:
    "Saluran aspirasi dan masukan terbuka bagi pengunjung dan pelajar JCHRIMBA. Sampaikan kritik, saran pengembangan materi, serta laporan kendala bug teknis.",
};

export default function RuangDengarPage() {
  return (
    <div className="catalog blueprint-surface" style={{ paddingBottom: "5rem" }}>
      <div className="container" style={{ maxWidth: "1100px" }}>
        {/* ── HEADER RUANG DENGAR ─────────────────────────────────── */}
        <div className="catalog-header" style={{ marginBottom: "2rem" }}>
          <span className="studio-eyebrow">SALURAN TERBUKA // RUANG DENGAR STUDIO</span>
          <h1 style={{ fontSize: "2.25rem", margin: "0.5rem 0 0.85rem" }}>
            Ruang Dengar: <span className="editorial-serif">Kritik, Saran &amp; Laporan Bug</span>
          </h1>
          <p
            style={{
              color: "var(--color-text-secondary)",
              fontSize: "1.05rem",
              lineHeight: 1.6,
              maxWidth: "760px",
            }}
          >
            Suara dan pengalaman Anda membentuk masa depan JCHRIMBA. Terdapat tiga kolom khusus di bawah ini
            untuk menyampaikan evaluasi jujur Anda: kritik yang membangun, saran fitur atau materi baru,
            serta laporan kendala teknis/bug yang Anda temui.
          </p>
        </div>

        {/* ── INFO BOXES / GUIDELINES ─────────────────────────────── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "1rem",
            marginBottom: "1.5rem",
          }}
        >
          <div
            className="card"
            style={{
              padding: "1rem 1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              background: "rgba(242, 92, 42, 0.05)",
              borderColor: "rgba(242, 92, 42, 0.25)",
            }}
          >
            <div style={{ color: "var(--color-accent)" }}>
              <IconBookBlueprint size={20} />
            </div>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700 }}>Kritik Lugas</div>
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                Evaluasi kekurangan atau hal yang membingungkan.
              </div>
            </div>
          </div>

          <div
            className="card"
            style={{
              padding: "1rem 1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              background: "rgba(16, 185, 129, 0.05)",
              borderColor: "rgba(16, 185, 129, 0.25)",
            }}
          >
            <div style={{ color: "var(--color-jade)" }}>
              <IconTerminal size={20} />
            </div>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700 }}>Saran &amp; Ide Baru</div>
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                Usulan kurikulum, game challenge, atau fitur studio.
              </div>
            </div>
          </div>

          <div
            className="card"
            style={{
              padding: "1rem 1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              background: "rgba(250, 204, 21, 0.05)",
              borderColor: "rgba(250, 204, 21, 0.25)",
            }}
          >
            <div style={{ color: "var(--color-amber)" }}>
              <IconShieldLock size={20} />
            </div>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700 }}>Laporan Bug</div>
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                Bantu kami mendeteksi glitch tampilan atau error sistem.
              </div>
            </div>
          </div>
        </div>

        {/* ── FORM 3 KOLOM + BUTTON ENTER & KE DASHBOARD ───────────── */}
        <RuangDengarForm />
      </div>
    </div>
  );
}
