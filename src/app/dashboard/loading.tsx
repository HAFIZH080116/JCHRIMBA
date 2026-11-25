import { Navbar } from "@/components/layout/Navbar";

export default function DashboardRouteLoading() {
  return (
    <>
      <Navbar />
      <main className="blueprint-surface" style={{ padding: "2.5rem 0 4rem" }}>
        <div className="route-skeleton-wrap container" role="status" aria-label="Memuat dashboard">
          <div className="route-skeleton-bar" style={{ width: "160px", height: "14px" }} />
          <div className="route-skeleton-bar" style={{ width: "min(360px, 80%)", height: "32px", marginTop: "0.6rem" }} />
          <div className="route-skeleton-grid" style={{ marginTop: "1.5rem" }}>
            <div className="route-skeleton-card" />
            <div className="route-skeleton-card" />
          </div>
        </div>
      </main>
    </>
  );
}
