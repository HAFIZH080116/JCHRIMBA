"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface MarkLessonDoneProps {
  lessonId: string;
  initialCompleted?: boolean;
}

export function MarkLessonDone({ lessonId, initialCompleted = false }: MarkLessonDoneProps) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [isPending, setIsPending] = useState(false);

  async function handleMark() {
    if (completed) return;
    setIsPending(true);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, completed: true }),
      });
      if (res.ok) setCompleted(true);
    } catch {
      // Silently fail
    } finally {
      setIsPending(false);
    }
  }

  if (completed) {
    return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.625rem 1.25rem",
          background: "hsl(160 84% 39% / 0.12)",
          border: "1px solid hsl(160 84% 39% / 0.3)",
          borderRadius: "var(--radius-md)",
          color: "var(--color-success)",
          fontWeight: 600,
          fontSize: "0.9rem",
        }}
      >
        ✅ Pelajaran selesai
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
      {isPending ? "Menyimpan..." : "✓ Tandai Selesai"}
    </Button>
  );
}
