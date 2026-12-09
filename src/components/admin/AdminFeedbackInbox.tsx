"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { showToast } from "@/components/ui/Toast";

export interface FeedbackReportItem {
  id: string;
  senderName: string | null;
  senderEmail: string | null;
  kritik: string;
  saran: string;
  laporanBug: string;
  status: string;
  adminNote: string | null;
  createdAtIso: string;
}

interface AdminFeedbackInboxProps {
  initialReports: FeedbackReportItem[];
}

const CATEGORY_FRIENDLY_LABELS: Record<string, string> = {
  GRADER_RUNNER: "Penilaian Latihan",
  EDITOR_SANDBOX: "Editor & Pratinjau Kode",
  VIDEO_MATERI: "Video & Materi Belajar",
  UI_RESPONSIVE: "Tampilan & Tata Letak",
  AUTH_SERTIFIKAT: "Akun, Login & Sertifikat",
  PERFORMA_SERVER: "Kecepatan & Server",
};

function extractBugMetadata(rawBug: string): {
  severityBadge: string | null;
  categoryBadge: string | null;
  frequencyBadge: string | null;
} {
  const sevMatch = rawBug.match(/\[KEPARAHAN:\s*([^\]]+)\]/i);
  const catMatch = rawBug.match(/\[KATEGORI:\s*([^\]—\n]+)/i);
  const freqMatch = rawBug.match(/\[FREKUENSI:\s*([^\]]+)\]/i);

  let severityBadge: string | null = null;
  if (sevMatch?.[1]) {
    const val = sevMatch[1].trim();
    const upper = val.toUpperCase();
    if (upper.startsWith("SANGAT MENDESAK") || upper.startsWith("KRITIS")) {
      severityBadge = "Sangat Mendesak";
    } else if (upper.startsWith("TINGGI")) {
      severityBadge = "Tinggi";
    } else if (upper.startsWith("SEDANG")) {
      severityBadge = "Sedang";
    } else if (upper.startsWith("RINGAN")) {
      severityBadge = "Ringan";
    } else {
      severityBadge = val.split("—")[0]?.trim().slice(0, 24) ?? val.slice(0, 24);
    }
  }

  const rawCategory = catMatch?.[1]?.trim() ?? null;
  const categoryBadge = rawCategory
    ? (CATEGORY_FRIENDLY_LABELS[rawCategory] ?? rawCategory)
    : null;

  return {
    severityBadge,
    categoryBadge,
    frequencyBadge: freqMatch?.[1]?.split("(")[0]?.trim() ?? null,
  };
}

export function AdminFeedbackInbox({ initialReports }: AdminFeedbackInboxProps) {
  const [reports, setReports] = useState<FeedbackReportItem[]>(initialReports);
  const [filter, setFilter] = useState<"ALL" | "BUG" | "OPEN" | "RESOLVED">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const filtered = reports.filter((r) => {
    if (filter === "BUG") return r.laporanBug.trim().length > 0;
    if (filter === "OPEN") return r.status !== "RESOLVED";
    if (filter === "RESOLVED") return r.status === "RESOLVED";
    return true;
  });

  async function handleUpdateStatus(id: string, status: "OPEN" | "IN_PROGRESS" | "RESOLVED") {
    setBusyId(id);
    try {
      const adminNote = noteDrafts[id];
      const res = await fetch("/api/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          status,
          ...(adminNote !== undefined ? { adminNote } : {}),
        }),
      });
      if (res.ok) {
        setReports((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status,
                  adminNote: adminNote !== undefined ? adminNote : item.adminNote,
                }
              : item
          )
        );
        showToast("Status laporan diperbarui.", "success");
      } else {
        showToast("Gagal memperbarui status laporan.", "error");
      }
    } catch {
      showToast("Koneksi terputus saat memperbarui status laporan.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      const res = await fetch("/api/feedback", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setReports((prev) => prev.filter((item) => item.id !== id));
        showToast("Laporan dihapus dari kotak masuk.", "info");
      } else {
        showToast("Gagal menghapus laporan.", "error");
      }
    } catch {
      showToast("Koneksi terputus saat menghapus laporan.", "error");
    } finally {
      setBusyId(null);
    }
  }

  const openCount = reports.filter((r) => r.status !== "RESOLVED").length;
  const bugCount = reports.filter((r) => r.laporanBug.trim().length > 0).length;

  return (
    <section id="laporan-bug" className="card" style={{ padding: "1.5rem", marginBottom: "2.5rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
          marginBottom: "1.25rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <span className="studio-eyebrow">KOTAK MASUK PENGGUNA &amp; LAPORAN BUG</span>
            <Badge variant={openCount > 0 ? "warning" : "success"}>
              {openCount > 0 ? `${openCount} BELUM SELESAI` : "SEMUA TERTANGANI"}
            </Badge>
            <Badge variant="cyan">{`${bugCount} LAPORAN BUG`}</Badge>
          </div>
          <h2 style={{ fontSize: "1.2rem", marginTop: "0.3rem", marginBottom: "0.2rem" }}>
            Pesan Laporan Bug, Kritik, &amp; Saran Pengguna ({reports.length})
          </h2>
          <p style={{ fontSize: "0.86rem", color: "var(--color-text-secondary)", margin: 0 }}>
            Semua laporan kendala teknis dari halaman Lapor Bug serta kritik dan saran dari Ruang
            Dengar masuk ke sini untuk Anda pantau dan tandai status perbaikannya.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          {(
            [
              { key: "ALL", label: `Semua (${reports.length})` },
              { key: "BUG", label: `Khusus Bug (${bugCount})` },
              { key: "OPEN", label: `Perlu Ditangani (${openCount})` },
              { key: "RESOLVED", label: "Sudah Diperbaiki" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`sandbox-action-btn${filter === tab.key ? " active" : ""}`}
              style={{ fontSize: "0.75rem", padding: "0.35rem 0.75rem" }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          style={{
            padding: "2rem 1.5rem",
            textAlign: "center",
            borderRadius: "var(--radius-md)",
            border: "1px dashed var(--color-surface-700)",
            color: "var(--color-text-muted)",
            fontSize: "0.9rem",
          }}
        >
          Belum ada pesan laporan bug, kritik, atau saran pada filter ini.
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {filtered.map((item) => {
            const isResolved = item.status === "RESOLVED";
            const isInProgress = item.status === "IN_PROGRESS";
            const noteVal = noteDrafts[item.id] ?? item.adminNote ?? "";
            const bugMeta = item.laporanBug.trim()
              ? extractBugMetadata(item.laporanBug)
              : null;

            return (
              <div
                key={item.id}
                style={{
                  padding: "1.15rem 1.25rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-surface-700)",
                  background: "var(--color-surface-900)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                    marginBottom: "0.85rem",
                    paddingBottom: "0.65rem",
                    borderBottom: "1px solid var(--color-surface-800)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        color: "var(--color-accent)",
                      }}
                    >
                      #{item.id.slice(-8).toUpperCase()}
                    </span>
                    <Badge
                      variant={
                        isResolved ? "success" : isInProgress ? "cyan" : "warning"
                      }
                    >
                      {isResolved
                        ? "SUDAH DIPERBAIKI"
                        : isInProgress
                          ? "SEDANG DIPERBAIKI"
                          : "BELUM DITINJAU"}
                    </Badge>
                    {bugMeta?.severityBadge && (
                      <Badge
                        variant={
                          bugMeta.severityBadge === "Sangat Mendesak" ||
                          bugMeta.severityBadge === "Tinggi"
                            ? "error"
                            : "warning"
                        }
                      >
                        {bugMeta.severityBadge}
                      </Badge>
                    )}
                    {bugMeta?.categoryBadge && (
                      <Badge variant="cyan">{bugMeta.categoryBadge}</Badge>
                    )}
                    {bugMeta?.frequencyBadge && (
                      <Badge variant="muted">{bugMeta.frequencyBadge}</Badge>
                    )}
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.75rem",
                        color: "var(--color-text-secondary)",
                      }}
                    >
                      Pengirim:{" "}
                      <strong>
                        {item.senderName || item.senderEmail
                          ? `${item.senderName ?? "Pengguna"} (${item.senderEmail ?? "-"})`
                          : "Pengunjung Anonim"}
                      </strong>
                    </span>
                  </div>

                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.72rem",
                      color: "var(--color-text-muted)",
                    }}
                  >
                    {new Date(item.createdAtIso).toLocaleString("id-ID")}
                  </span>
                </div>

                <div style={{ display: "grid", gap: "0.75rem", marginBottom: "0.95rem" }}>
                  {item.laporanBug.trim().length > 0 && (
                    <div
                      style={{
                        padding: "0.75rem 0.9rem",
                        borderRadius: "var(--radius-sm)",
                        background: "rgba(248, 113, 113, 0.08)",
                        border: "1px solid rgba(248, 113, 113, 0.28)",
                      }}
                    >
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          color: "#f87171",
                          marginBottom: "0.25rem",
                        }}
                      >
                        LAPORAN BUG / KENDALA TEKNIS:
                      </div>
                      <p style={{ margin: 0, fontSize: "0.88rem", whiteSpace: "pre-wrap" }}>
                        {item.laporanBug}
                      </p>
                    </div>
                  )}

                  {item.kritik.trim().length > 0 && (
                    <div
                      style={{
                        padding: "0.75rem 0.9rem",
                        borderRadius: "var(--radius-sm)",
                        background: "rgba(250, 204, 21, 0.07)",
                        border: "1px solid rgba(250, 204, 21, 0.24)",
                      }}
                    >
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          color: "#facc15",
                          marginBottom: "0.25rem",
                        }}
                      >
                        KRITIK:
                      </div>
                      <p style={{ margin: 0, fontSize: "0.88rem", whiteSpace: "pre-wrap" }}>
                        {item.kritik}
                      </p>
                    </div>
                  )}

                  {item.saran.trim().length > 0 && (
                    <div
                      style={{
                        padding: "0.75rem 0.9rem",
                        borderRadius: "var(--radius-sm)",
                        background: "rgba(16, 185, 129, 0.08)",
                        border: "1px solid rgba(16, 185, 129, 0.24)",
                      }}
                    >
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          color: "#34d399",
                          marginBottom: "0.25rem",
                        }}
                      >
                        SARAN PENGEMBANGAN:
                      </div>
                      <p style={{ margin: 0, fontSize: "0.88rem", whiteSpace: "pre-wrap" }}>
                        {item.saran}
                      </p>
                    </div>
                  )}
                </div>

                {/* Catatan Perbaikan Admin & Tombol Tindakan */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                  }}
                >
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Tambahkan catatan perbaikan admin (opsional)..."
                    className="form-input"
                    style={{
                      flex: "1 1 260px",
                      fontSize: "0.8rem",
                      padding: "0.4rem 0.7rem",
                    }}
                  />

                  <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                    {item.status !== "IN_PROGRESS" && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        aria-busy={busyId === item.id}
                        onClick={() => handleUpdateStatus(item.id, "IN_PROGRESS")}
                        className={`btn btn-secondary btn-sm${busyId === item.id ? " btn-loading" : ""}`}
                      >
                        {busyId === item.id && <span className="btn-spinner" aria-hidden="true" />}
                        <span>{busyId === item.id ? "Memproses..." : "Sedang Diperbaiki"}</span>
                      </button>
                    )}
                    {item.status !== "RESOLVED" ? (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        aria-busy={busyId === item.id}
                        onClick={() => handleUpdateStatus(item.id, "RESOLVED")}
                        className={`btn btn-primary btn-sm${busyId === item.id ? " btn-loading" : ""}`}
                      >
                        {busyId === item.id && <span className="btn-spinner" aria-hidden="true" />}
                        <span>{busyId === item.id ? "Menyimpan..." : "✓ Tandai Selesai Diperbaiki"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        aria-busy={busyId === item.id}
                        onClick={() => handleUpdateStatus(item.id, "OPEN")}
                        className={`btn btn-secondary btn-sm${busyId === item.id ? " btn-loading" : ""}`}
                      >
                        {busyId === item.id && <span className="btn-spinner" aria-hidden="true" />}
                        <span>{busyId === item.id ? "Memproses..." : "Buka Kembali"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      aria-busy={busyId === item.id}
                      onClick={() => handleDelete(item.id)}
                      className={`btn btn-danger btn-sm${busyId === item.id ? " btn-loading" : ""}`}
                    >
                      {busyId === item.id && <span className="btn-spinner" aria-hidden="true" />}
                      <span>{busyId === item.id ? "Menghapus..." : "Hapus"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
