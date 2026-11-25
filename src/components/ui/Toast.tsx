"use client";

import { useEffect, useState } from "react";

export type ToastKind = "success" | "error" | "info";

export interface ToastPayload {
  message: string;
  kind?: ToastKind;
}

interface ToastItem extends Required<ToastPayload> {
  id: string;
}

const TOAST_EVENT = "jchrimba:toast";

export function showToast(message: string, kind: ToastKind = "success") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ToastPayload>(TOAST_EVENT, {
      detail: { message, kind },
    })
  );
}

export function ToastViewport() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    function handleToast(ev: Event) {
      const custom = ev as CustomEvent<ToastPayload>;
      const msg = custom.detail?.message?.trim();
      if (!msg) return;
      const kind: ToastKind = custom.detail?.kind ?? "success";
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setItems((prev) => [...prev.slice(-2), { id, message: msg, kind }]);

      window.setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    }

    window.addEventListener(TOAST_EVENT, handleToast);
    return () => window.removeEventListener(TOAST_EVENT, handleToast);
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={`toast-item toast-${item.kind}`}
        >
          <span className="toast-icon" aria-hidden="true">
            {item.kind === "success" ? "✓" : item.kind === "error" ? "!" : "•"}
          </span>
          <span>{item.message}</span>
        </div>
      ))}
    </div>
  );
}
