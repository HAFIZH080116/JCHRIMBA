"use client";

import { useState, useId } from "react";

export interface ConsoleMessage {
  id: string;
  level: "log" | "warn" | "error" | "info";
  args: string[];
  timestamp: Date;
}

interface ConsolePanelProps {
  messages: ConsoleMessage[];
  onClear: () => void;
}

export function ConsolePanel({ messages, onClear }: ConsolePanelProps) {
  const [filter, setFilter] = useState<"all" | "log" | "warn" | "error">("all");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const panelId = useId();

  const filtered = messages.filter((m) => {
    if (filter === "all") return true;
    return m.level === filter;
  });

  const errorCount = messages.filter((m) => m.level === "error").length;
  const warnCount = messages.filter((m) => m.level === "warn").length;

  return (
    <div className={`console-panel${isCollapsed ? " collapsed" : ""}`}>
      {/* ── Console Header ────────────────────────────────────── */}
      <div className="console-header">
        <div className="console-header-left">
          <button
            type="button"
            className="console-toggle-btn"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-expanded={!isCollapsed}
            aria-controls={panelId}
            title={isCollapsed ? "Buka panel konsol" : "Tutup panel konsol"}
          >
            <span className="console-toggle-icon">{isCollapsed ? "▲" : "▼"}</span>
            <strong>Konsol</strong>
          </button>
          <span className="console-badge">{messages.length}</span>

          {errorCount > 0 && (
            <span className="console-badge-error">{errorCount} error</span>
          )}
          {warnCount > 0 && (
            <span className="console-badge-warn">{warnCount} warn</span>
          )}
        </div>

        <div className="console-header-right">
          {!isCollapsed && (
            <>
              <div className="console-filter-group">
                {(["all", "log", "warn", "error"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`console-filter-btn${filter === lvl ? " active" : ""}`}
                    onClick={() => setFilter(lvl)}
                  >
                    {lvl === "all" ? "Semua" : lvl}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="console-clear-btn"
                onClick={onClear}
                title="Bersihkan konsol"
              >
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Console Output ────────────────────────────────────── */}
      {!isCollapsed && (
        <div className="console-body" id={panelId} role="log" aria-live="polite">
          {filtered.length === 0 ? (
            <div className="console-empty">Tidak ada pesan konsol.</div>
          ) : (
            filtered.map((msg) => (
              <div
                key={msg.id}
                className={`console-line console-line-${msg.level}`}
              >
                <span className="console-timestamp">
                  {msg.timestamp.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
                <span className="console-level">[{msg.level.toUpperCase()}]</span>
                <span className="console-content">
                  {msg.args.join(" ")}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
