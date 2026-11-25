"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { IconCheckCircle } from "@/components/ui/Icons";
import { showToast } from "@/components/ui/Toast";

interface MarkLessonDoneProps {
  lessonId: string;
  initialCompleted?: boolean;
  trackView?: boolean;
}

export function MarkLessonDone({
  lessonId,
  initialCompleted = false,
  trackView = false,
}: MarkLessonDoneProps) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [certificateId, setCertificateId] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  // Record lastViewedAt & auto-enrollment for authenticated learners
  useEffect(() => {
    if (!trackView) return;
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, completed: false }),
    }).catch(() => {
      // Ignore background telemetry error
    });
  }, [lessonId, trackView]);

  async function handleMark() {
    if (completed) return;
    setIsPending(true);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, completed: true }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          courseCompleted?: boolean;
          certificateId?: string | null;
        };
        setCompleted(true);
        if (data.courseCompleted && data.certificateId) {
          setCertificateId(data.certificateId);
          showToast("Selamat! Seluruh kursus selesai & sertifikat terbit!", "success");
        } else {
          showToast("Progres materi berhasil disimpan!", "success");
        }
      } else {
        showToast("Gagal menyimpan progres. Pastikan Anda sudah masuk.", "error");
      }
    } catch {
      showToast("Tidak dapat terhubung ke server.", "error");
    } finally {
      setIsPending(false);
    }
  }

  if (completed) {
    return (
      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.55rem 1.1rem",
            background: "rgba(16, 185, 129, 0.12)",
            border: "1px solid rgba(16, 185, 129, 0.35)",
            borderRadius: "var(--radius-md)",
            color: "#34d399",
            fontFamily: "var(--font-mono)",
            fontWeight: 600,
            fontSize: "0.8rem",
          }}
        >
          <IconCheckCircle size={16} />
          <span>MATERI TERCATAT SELESAI</span>
        </div>

        {certificateId && (
          <Link href={`/certificates/${certificateId}`} className="btn btn-primary btn-sm">
            Lihat Sertifikat Kelulusan →
          </Link>
        )}
      </div>
    );
  }

  return (
    <Button
      id="mark-lesson-done-btn"
      variant="secondary"
      size="md"
      isLoading={isPending}
      onClick={handleMark}
    >
      {isPending ? "Menyimpan..." : "✓ Tandai Materi Selesai"}
    </Button>
  );
}
