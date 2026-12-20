import { ImageResponse } from "next/og";

export const alt = "JCHRIMBA — Platform Belajar HTML, CSS & JavaScript Interaktif";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b0e14 0%, #131823 60%, #1e1612 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#161b26",
                border: "3px solid #f25c2a",
                borderRadius: 12,
                fontSize: 22,
                fontWeight: 800,
                color: "#f8fafc",
              }}
            >
              {"</>"}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: "0.06em" }}>
                JCHRIMBA
              </span>
              <span style={{ fontSize: 15, color: "#94a3b8", letterSpacing: "0.14em" }}>
                ATELIER PEMROGRAMAN WEB
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(52, 211, 153, 0.45)",
              background: "rgba(16, 185, 129, 0.12)",
              color: "#34d399",
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            Gratis · Tanpa Wajib Login
          </div>
        </div>

        {/* Main Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 980 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              color: "#f8fafc",
            }}
          >
            <span>Belajar HTML, CSS &amp; JavaScript</span>
            <span style={{ color: "#f25c2a" }}>Langsung Terasa.</span>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#cbd5e1", lineHeight: 1.45 }}>
            Editor interaktif terisolasi, pratinjau langsung, penilaian otomatis server, kamus sintaks, dan sertifikat terverifikasi.
          </div>
        </div>

        {/* Footer Feature Pills */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {["HTML5 Semantik", "CSS Grid & Flexbox", "JS ES6 & DOM", "Sandbox Aman"].map((item) => (
              <div
                key={item}
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  fontSize: 18,
                  color: "#e2e8f0",
                  fontWeight: 600,
                }}
              >
                {item}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 20, color: "#94a3b8", fontWeight: 600 }}>
            jchrimba.vercel.app
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
