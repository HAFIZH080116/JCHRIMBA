"use client";

import React from "react";
import Link from "next/link";
import { IconPlay, IconTerminal, IconExternal } from "@/components/ui/Icons";

export interface LessonAiVideoPlayerProps {
  lessonSlug: string;
  lessonTitle: string;
  objective: string;
  markdownContent?: string;
  codeExample?: string | null;
  courseSlug?: string;
  courseTitle?: string;
  moduleTitle?: string;
  lessonIndex?: number;
  youtubeId?: string | null;
  quizQuestion?: {
    id?: string;
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
  } | null;
  nextLessonHref?: string | null;
  nextLessonTitle?: string | null;
  exerciseHref?: string | null;
}

interface CoursePalette {
  primary: string;
  surfaceTint: string;
  themeBadge: string;
}

function getCoursePalette(courseSlug?: string): CoursePalette {
  switch (courseSlug) {
    case "css-dasar":
      return {
        primary: "#06b6d4",
        surfaceTint: "rgba(6, 182, 212, 0.14)",
        themeBadge: "DESAIN & TATA LETAK CSS",
      };
    case "javascript-dasar":
      return {
        primary: "#eab308",
        surfaceTint: "rgba(234, 179, 8, 0.14)",
        themeBadge: "LOGIKA JAVASCRIPT",
      };
    case "proyek-akhir-web":
      return {
        primary: "#10b981",
        surfaceTint: "rgba(16, 185, 129, 0.14)",
        themeBadge: "PROYEK TERPADU WEB",
      };
    case "git-dan-github-dasar":
      return {
        primary: "#f43f5e",
        surfaceTint: "rgba(244, 63, 94, 0.14)",
        themeBadge: "GIT & GITHUB",
      };
    case "keamanan-web-dan-http":
      return {
        primary: "#8b5cf6",
        surfaceTint: "rgba(139, 92, 246, 0.14)",
        themeBadge: "HTTP & KEAMANAN WEB",
      };
    case "sql-dan-postgresql-dasar":
      return {
        primary: "#0ea5e9",
        surfaceTint: "rgba(14, 165, 233, 0.14)",
        themeBadge: "SQL & POSTGRESQL",
      };
    case "typescript-dan-react-dasar":
      return {
        primary: "#38bdf8",
        surfaceTint: "rgba(56, 189, 248, 0.14)",
        themeBadge: "TYPESCRIPT & REACT",
      };
    case "python-dan-algoritma-dasar":
      return {
        primary: "#facc15",
        surfaceTint: "rgba(250, 204, 21, 0.14)",
        themeBadge: "PYTHON & ALGORITMA",
      };
    case "html-dasar":
    default:
      return {
        primary: "#f97316",
        surfaceTint: "rgba(249, 115, 22, 0.14)",
        themeBadge: "STRUKTUR DASAR HTML",
      };
  }
}

export function LessonAiVideoPlayer({
  lessonTitle,
  objective,
  courseSlug,
  moduleTitle,
  lessonIndex = 0,
  youtubeId,
  nextLessonHref,
  nextLessonTitle,
  exerciseHref,
}: LessonAiVideoPlayerProps) {
  const palette = getCoursePalette(courseSlug);
  const episodeNumber = String(lessonIndex + 1).padStart(2, "0");
  const sourceLabel = !youtubeId
    ? "Ringkasan Materi & Lab Interaktif JCHRIMBA"
    : courseSlug === "python-dan-algoritma-dasar"
      ? "Kelas Terbuka (@KelasTerbuka)"
      : courseSlug === "sql-dan-postgresql-dasar" || courseSlug === "keamanan-web-dan-http"
        ? "Programmer Zaman Now (@ProgrammerZamanNow)"
        : "Web Programming UNPAS (Sandhika Galih · @sandhikagalihWPU)";

  return (
    <section
      aria-label={`Video Pembelajaran WPU: ${lessonTitle}`}
      style={{
        marginBottom: "2.25rem",
        borderRadius: "var(--r-lg)",
        border: "1px solid var(--border-strong)",
        background: "#0d1017",
        overflow: "hidden",
        boxShadow: "0 20px 44px rgba(0, 0, 0, 0.36)",
      }}
    >
      {/* Top Cinema Ribbon */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          flexWrap: "wrap",
          padding: "0.65rem 1rem",
          background: "#121620",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: palette.primary,
              boxShadow: `0 0 10px ${palette.primary}`,
            }}
          />
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.72rem",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#f4f1ea",
            }}
          >
            {youtubeId
              ? `VIDEO YOUTUBE WPU (@sandhikagalihWPU) // EPISODE ${episodeNumber}`
              : `RINGKASAN MATERI & LAB // EPISODE ${episodeNumber}`}
          </span>
          <span
            style={{
              padding: "0.16rem 0.52rem",
              borderRadius: "999px",
              background: palette.surfaceTint,
              border: `1px solid ${palette.primary}66`,
              color: "#f8fafc",
              fontFamily: "var(--font-mono)",
              fontSize: "0.66rem",
              fontWeight: 700,
              letterSpacing: "0.06em",
            }}
          >
            {palette.themeBadge}
          </span>
        </div>

        {moduleTitle && (
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              color: "#94a3b8",
            }}
          >
            {moduleTitle}
          </span>
        )}
      </div>

      {/* Main YouTube Embed Player */}
      {youtubeId ? (
        <div style={{ aspectRatio: "16/9", width: "100%", background: "#000" }}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
            title={`Video YouTube: ${lessonTitle}`}
            width="100%"
            height="100%"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ border: "none", display: "block" }}
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          />
        </div>
      ) : (
        <div
          style={{
            aspectRatio: "16/9",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.75rem",
            padding: "2rem",
            textAlign: "center",
            background: "radial-gradient(circle at center, #161f33 0%, #0b0f19 100%)",
            color: "#e2e8f0",
          }}
        >
          <IconPlay size={32} />
          <p style={{ fontWeight: 700, fontSize: "1rem", margin: 0 }}>{lessonTitle}</p>
          <p style={{ fontSize: "0.85rem", color: "#94a3b8", maxWidth: "48ch", margin: 0 }}>
            {objective}
          </p>
        </div>
      )}

      {/* Footer Attribution & Quick Actions */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          flexWrap: "wrap",
          padding: "0.7rem 1rem",
          background: "#0b1120",
          borderTop: `1px solid ${palette.primary}33`,
          fontSize: "0.76rem",
          color: "#cbd5e1",
        }}
      >
        <span>
          Sumber video:{" "}
          <strong style={{ color: "#f8fafc" }}>
            Web Programming UNPAS (Sandhika Galih · @sandhikagalihWPU)
          </strong>
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          {youtubeId && (
            <a
              href={`https://www.youtube.com/watch?v=${youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="sandbox-action-btn"
              style={{
                fontSize: "0.72rem",
                padding: "0.28rem 0.65rem",
                textDecoration: "none",
              }}
            >
              Buka di YouTube ↗
            </a>
          )}
          {exerciseHref && (
            <Link
              href={exerciseHref}
              className="sandbox-action-btn"
              style={{
                fontSize: "0.72rem",
                padding: "0.28rem 0.65rem",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <IconTerminal size={12} />
              <span>Tantangan Praktik</span>
            </Link>
          )}
          {nextLessonHref && nextLessonTitle && (
            <Link
              href={nextLessonHref}
              className="sandbox-action-btn"
              style={{
                fontSize: "0.72rem",
                padding: "0.28rem 0.65rem",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <span>Lanjut: {nextLessonTitle}</span>
              <IconExternal size={12} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
