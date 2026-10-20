export default function HomePage() {
  return (
    <main>
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          padding: "2rem",
          textAlign: "center",
        }}
      >
        <h1 className="gradient-text">JCHRIMBA</h1>
        <p style={{ color: "var(--color-text-secondary)", fontSize: "1.25rem" }}>
          Belajar kode, langsung terasa.
        </p>
        <span className="badge badge-purple">🚧 Tahap 2 — Sedang Dibangun</span>
      </div>
    </main>
  );
}
