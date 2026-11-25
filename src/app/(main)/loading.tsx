export default function MainRouteLoading() {
  return (
    <div className="route-skeleton-wrap container" role="status" aria-label="Memuat halaman">
      <div className="route-skeleton-bar" style={{ width: "180px", height: "14px" }} />
      <div className="route-skeleton-bar" style={{ width: "min(420px, 85%)", height: "34px", marginTop: "0.65rem" }} />
      <div className="route-skeleton-bar" style={{ width: "min(580px, 95%)", height: "16px", marginTop: "0.65rem" }} />
      <div className="route-skeleton-grid">
        <div className="route-skeleton-card" />
        <div className="route-skeleton-card" />
      </div>
    </div>
  );
}
