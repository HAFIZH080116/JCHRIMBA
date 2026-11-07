"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildLessonVideoStoryboard,
  findSceneAtTime,
  formatVideoTimecode,
  type LessonVideoStoryboard,
} from "@/lib/lesson-video-script";
import { IconDownload, IconMaximize, IconPlay } from "@/components/ui/Icons";

export interface LessonAiVideoPlayerProps {
  lessonSlug: string;
  lessonTitle: string;
  objective: string;
  markdownContent: string;
  codeExample?: string | null;
  courseSlug: string;
  courseTitle: string;
  moduleTitle: string;
  lessonIndex: number;
  youtubeId?: string | null;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawStoryboardFrame(
  ctx: CanvasRenderingContext2D,
  storyboard: LessonVideoStoryboard,
  currentTimeSec: number,
  isPlaying: boolean
) {
  const W = 1280;
  const H = 720;
  const { scene, sceneIndex, sceneProgress } = findSceneAtTime(storyboard, currentTimeSec);

  // 1. Background & Architectural Blueprint Grid
  ctx.fillStyle = "#0b0c0e";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(244, 241, 234, 0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Subtle ambient glow
  const glow = ctx.createRadialGradient(W * 0.82, H * 0.2, 20, W * 0.82, H * 0.2, 420);
  glow.addColorStop(0, "rgba(242, 92, 42, 0.14)");
  glow.addColorStop(1, "rgba(242, 92, 42, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Top Studio Telemetry Header
  ctx.fillStyle = "#111317";
  ctx.fillRect(0, 0, W, 68);
  ctx.strokeStyle = "#232833";
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(W, 68);
  ctx.stroke();

  // Brand Accent Square
  ctx.fillStyle = "#f25c2a";
  ctx.fillRect(48, 24, 14, 14);

  ctx.fillStyle = "#f4f1ea";
  ctx.font = "700 16px monospace";
  ctx.fillText(`JCHRIMBA AI STUDIO // ${storyboard.disciplineTag}`, 74, 37);

  // Right status pill
  ctx.fillStyle = isPlaying ? "#10b981" : "#f59e0b";
  ctx.beginPath();
  ctx.arc(W - 220, 32, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#a8aeb9";
  ctx.font = "600 14px monospace";
  ctx.fillText(
    `${storyboard.lessonNumberLabel} · ${scene.chapterLabel.toUpperCase()}`,
    W - 204,
    37
  );

  // 3. Scene Stage Content
  if (scene.kind === "INTRO") {
    ctx.fillStyle = "#f25c2a";
    ctx.font = "700 16px monospace";
    ctx.fillText(
      `${storyboard.courseTitle.toUpperCase()} — ${storyboard.moduleTitle.toUpperCase()}`,
      72,
      152
    );

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "800 50px sans-serif";
    const titleLines = wrapCanvasText(ctx, scene.headline, W - 160).slice(0, 3);
    titleLines.forEach((line, i) => {
      ctx.fillText(line, 72, 224 + i * 62);
    });

    const boxTop = 230 + titleLines.length * 62;
    ctx.fillStyle = "#15181e";
    ctx.strokeStyle = "#f25c2a";
    ctx.lineWidth = 2;
    ctx.fillRect(72, boxTop, W - 144, 148);
    ctx.strokeRect(72, boxTop, W - 144, 148);

    ctx.fillStyle = "#f25c2a";
    ctx.font = "700 14px monospace";
    ctx.fillText("SASARAN KOMPETENSI MATERI", 98, boxTop + 36);

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "500 24px sans-serif";
    const objLines = wrapCanvasText(ctx, scene.bullets[0] ?? "", W - 200).slice(0, 2);
    objLines.forEach((line, i) => {
      ctx.fillText(line, 98, boxTop + 76 + i * 34);
    });
  } else if (scene.kind === "CONCEPTS") {
    ctx.fillStyle = "#f25c2a";
    ctx.font = "700 15px monospace";
    ctx.fillText("PETA KONSEP UTAMA // RINGKASAN VISUAL", 72, 126);

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "700 36px sans-serif";
    ctx.fillText(scene.headline, 72, 174);

    const count = scene.bullets.length;
    scene.bullets.forEach((point, idx) => {
      const revealThreshold = idx / Math.max(1, count);
      const isHighlighted = sceneProgress >= revealThreshold;
      const cardY = 212 + idx * 124;

      ctx.fillStyle = isHighlighted ? "#15181e" : "#101216";
      ctx.strokeStyle = isHighlighted ? "#10b981" : "#232833";
      ctx.lineWidth = isHighlighted ? 2 : 1;
      ctx.fillRect(72, cardY, W - 144, 102);
      ctx.strokeRect(72, cardY, W - 144, 102);

      ctx.fillStyle = isHighlighted ? "#10b981" : "#6e7685";
      ctx.font = "700 20px monospace";
      ctx.fillText(`[0${idx + 1}]`, 98, cardY + 44);

      ctx.fillStyle = isHighlighted ? "#f4f1ea" : "#6e7685";
      ctx.font = "500 22px sans-serif";
      const wrapped = wrapCanvasText(ctx, point, W - 260).slice(0, 2);
      wrapped.forEach((ln, lIdx) => {
        ctx.fillText(ln, 162, cardY + 42 + lIdx * 30);
      });
    });
  } else if (scene.kind === "CODE_WALKTHROUGH") {
    ctx.fillStyle = "#f25c2a";
    ctx.font = "700 15px monospace";
    ctx.fillText("LIVE CODE WALKTHROUGH // PENGETIKAN OTOMATIS", 72, 118);

    // Code Window Frame
    const winX = 72;
    const winY = 140;
    const winW = W - 144;
    const winH = 420;

    ctx.fillStyle = "#111317";
    ctx.strokeStyle = "#313847";
    ctx.lineWidth = 1.5;
    ctx.fillRect(winX, winY, winW, winH);
    ctx.strokeRect(winX, winY, winW, winH);

    // Window Titlebar
    ctx.fillStyle = "#181c23";
    ctx.fillRect(winX, winY, winW, 42);
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(winX + 24, winY + 21, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(winX + 44, winY + 21, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(winX + 64, winY + 21, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#a8aeb9";
    ctx.font = "600 14px monospace";
    const fileLabel = storyboard.disciplineTag.includes("CSS")
      ? "style.css"
      : storyboard.disciplineTag.includes("JAVASCRIPT")
        ? "script.js"
        : "index.html";
    ctx.fillText(`studio/${fileLabel}`, winX + 92, winY + 26);

    // Typewriter progress across total characters
    const fullCode = scene.codeLines.join("\n");
    const totalChars = Math.max(1, fullCode.length);
    const typedBudget = Math.min(
      totalChars,
      Math.floor(totalChars * Math.min(1, sceneProgress * 1.18))
    );

    let remaining = typedBudget;
    let activeLineIdx = 0;

    ctx.font = "500 20px monospace";
    scene.codeLines.forEach((line, idx) => {
      if (remaining <= 0 && idx > 0) return;
      const visibleSlice = line.slice(0, Math.max(0, remaining));
      const lineY = winY + 78 + idx * 29;
      activeLineIdx = idx;

      if (remaining <= line.length && remaining >= 0) {
        ctx.fillStyle = "rgba(242, 92, 42, 0.14)";
        ctx.fillRect(winX + 2, lineY - 21, winW - 4, 28);
      }

      // Line number
      ctx.fillStyle = "#6e7685";
      ctx.fillText(String(idx + 1).padStart(2, "0"), winX + 22, lineY);

      // Syntax tint heuristic
      if (visibleSlice.trim().startsWith("<") || visibleSlice.includes("</")) {
        ctx.fillStyle = "#ff8b66";
      } else if (visibleSlice.includes("{") || visibleSlice.includes(":")) {
        ctx.fillStyle = "#6ee7b7";
      } else if (
        visibleSlice.includes("const ") ||
        visibleSlice.includes("let ") ||
        visibleSlice.includes("function")
      ) {
        ctx.fillStyle = "#38bdf8";
      } else {
        ctx.fillStyle = "#f4f1ea";
      }

      ctx.fillText(visibleSlice, winX + 70, lineY);

      if (remaining <= line.length && remaining >= 0) {
        const cursorX = winX + 72 + ctx.measureText(visibleSlice).width;
        ctx.fillStyle = "#f25c2a";
        ctx.fillRect(cursorX, lineY - 17, 10, 21);
      }

      remaining -= line.length + 1;
    });
    void activeLineIdx;
  } else {
    // CHALLENGE scene
    ctx.fillStyle = "#10b981";
    ctx.font = "700 16px monospace";
    ctx.fillText("LANGKAH SELANJUTNYA // WORKBENCH INTERAKTIF", 72, 136);

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "800 42px sans-serif";
    ctx.fillText(scene.headline, 72, 190);

    scene.bullets.forEach((step, idx) => {
      const y = 232 + idx * 108;
      ctx.fillStyle = "#15181e";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1.5;
      ctx.fillRect(72, y, W - 144, 88);
      ctx.strokeRect(72, y, W - 144, 88);

      ctx.fillStyle = "#10b981";
      ctx.font = "700 22px monospace";
      ctx.fillText(`✓ 0${idx + 1}`, 98, y + 52);

      ctx.fillStyle = "#f4f1ea";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(step, 174, y + 52);
    });
  }

  // 4. Bottom Scene Step Indicators & Overall Progress Bar
  const footerY = H - 38;
  ctx.fillStyle = "#111317";
  ctx.fillRect(0, footerY, W, 38);

  ctx.fillStyle = "#a8aeb9";
  ctx.font = "600 13px monospace";
  ctx.fillText(
    `BABAK ${sceneIndex + 1}/${storyboard.scenes.length} · ${formatVideoTimecode(currentTimeSec)} / ${formatVideoTimecode(storyboard.totalDurationSec)}`,
    48,
    H - 14
  );

  // Overall progress bar along very bottom edge
  const pct = Math.max(0, Math.min(1, currentTimeSec / storyboard.totalDurationSec));
  ctx.fillStyle = "#232833";
  ctx.fillRect(0, footerY - 5, W, 5);
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#f25c2a");
  grad.addColorStop(1, "#10b981");
  ctx.fillStyle = grad;
  ctx.fillRect(0, footerY - 5, W * pct, 5);
}

export function LessonAiVideoPlayer({
  lessonSlug,
  lessonTitle,
  objective,
  markdownContent,
  codeExample,
  courseSlug,
  courseTitle,
  moduleTitle,
  lessonIndex,
  youtubeId,
}: LessonAiVideoPlayerProps) {
  const storyboard = useMemo(
    () =>
      buildLessonVideoStoryboard({
        lessonTitle,
        objective,
        markdownContent,
        codeExample,
        courseSlug,
        courseTitle,
        moduleTitle,
        lessonIndex,
      }),
    [
      lessonTitle,
      objective,
      markdownContent,
      codeExample,
      courseSlug,
      courseTitle,
      moduleTitle,
      lessonIndex,
    ]
  );

  const [activeTab, setActiveTab] = useState<"ai" | "youtube">("ai");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5>(1);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [isRecordingWebm, setIsRecordingWebm] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSpokenSceneRef = useRef<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const { scene: activeScene, sceneIndex } = useMemo(
    () => findSceneAtTime(storyboard, currentTime),
    [storyboard, currentTime]
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech cancel errors
      }
    }
    lastSpokenSceneRef.current = null;
  }, []);

  const speakSceneNarration = useCallback(
    (narrationText: string, sceneKey: string) => {
      if (
        !voiceEnabled ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        typeof SpeechSynthesisUtterance === "undefined"
      ) {
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(narrationText);
        utterance.lang = "id-ID";
        utterance.rate = Math.min(1.35, playbackRate * 1.02);

        const voices = window.speechSynthesis.getVoices?.() ?? [];
        const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("id"));
        const preferred =
          idVoices.find((v) => /natural|online|google/i.test(v.name)) ?? idVoices[0];
        if (preferred) {
          utterance.voice = preferred;
        }

        lastSpokenSceneRef.current = sceneKey;
        window.speechSynthesis.speak(utterance);
      } catch {
        // ignore speech synthesis unsupported environments
      }
    },
    [voiceEnabled, playbackRate]
  );

  // Draw frame to <canvas> whenever currentTime, storyboard, or isPlaying changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    drawStoryboardFrame(ctx, storyboard, currentTime, isPlaying);
  }, [storyboard, currentTime, isPlaying]);

  // Animation playback loop
  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const deltaSec = ((now - lastTs) / 1000) * playbackRate;
      lastTs = now;

      setCurrentTime((prev) => {
        const next = prev + deltaSec;
        if (next >= storyboard.totalDurationSec) {
          setIsPlaying(false);
          if (
            mediaRecorderRef.current &&
            mediaRecorderRef.current.state === "recording"
          ) {
            mediaRecorderRef.current.stop();
          }
          return storyboard.totalDurationSec;
        }
        return next;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, playbackRate, storyboard.totalDurationSec]);

  // Synchronize Indonesian AI voiceover with active scene
  useEffect(() => {
    if (!isPlaying || !voiceEnabled) {
      stopSpeech();
      return;
    }

    const sceneKey = `${lessonSlug}:${activeScene.id}`;
    if (lastSpokenSceneRef.current !== sceneKey) {
      speakSceneNarration(activeScene.narration, sceneKey);
    }
  }, [
    isPlaying,
    voiceEnabled,
    lessonSlug,
    activeScene.id,
    activeScene.narration,
    speakSceneNarration,
    stopSpeech,
  ]);

  // Cleanup speech & recorder on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    };
  }, [stopSpeech]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
      return;
    }

    if (currentTime >= storyboard.totalDurationSec) {
      setCurrentTime(0);
    }
    lastSpokenSceneRef.current = null;
    setIsPlaying(true);
  };

  const handleSeek = (nextSec: number) => {
    lastSpokenSceneRef.current = null;
    stopSpeech();
    setCurrentTime(Math.max(0, Math.min(storyboard.totalDurationSec, nextSec)));
  };

  const handleCycleSpeed = () => {
    setPlaybackRate((prev) => (prev === 1 ? 1.25 : prev === 1.25 ? 1.5 : 1));
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void el.requestFullscreen?.();
    }
  };

  const handleRecordWebm = () => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      typeof canvas.captureStream !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      return;
    }

    if (isRecordingWebm && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        setIsRecordingWebm(false);
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${lessonSlug}-video-materi.webm`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      };

      mediaRecorderRef.current = recorder;
      setCurrentTime(0);
      lastSpokenSceneRef.current = null;
      setIsRecordingWebm(true);
      recorder.start();
      setIsPlaying(true);
    } catch {
      setIsRecordingWebm(false);
    }
  };

  const isEnded = currentTime >= storyboard.totalDurationSec && !isPlaying;

  return (
    <section
      ref={containerRef}
      aria-label={`Video Penjelasan AI: ${lessonTitle}`}
      className="card"
      style={{
        padding: 0,
        margin: "1.65rem 0 2rem",
        overflow: "hidden",
        border: "1px solid var(--color-surface-700)",
        background: "#0b0c0e",
      }}
    >
      {/* Top Studio Video Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          flexWrap: "wrap",
          padding: "0.7rem 1rem",
          borderBottom: "1px solid #232833",
          background: "#111317",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "999px",
              background: isPlaying ? "#10b981" : "#f25c2a",
              display: "inline-block",
            }}
          />
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "#f4f1ea",
            }}
          >
            VIDEO STUDIO AI // PENJELASAN VISUAL &amp; SUARA BAHASA INDONESIA
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
          {youtubeId && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab("ai")}
                className={`sandbox-action-btn${activeTab === "ai" ? " active" : ""}`}
                style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
              >
                Studio AI
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  stopSpeech();
                  setActiveTab("youtube");
                }}
                className={`sandbox-action-btn${activeTab === "youtube" ? " active" : ""}`}
                style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
              >
                YouTube
              </button>
            </>
          )}

          {activeTab === "ai" && (
            <button
              type="button"
              onClick={handleRecordWebm}
              className="sandbox-action-btn"
              style={{
                fontSize: "0.7rem",
                padding: "0.24rem 0.6rem",
                color: isRecordingWebm ? "#ef4444" : undefined,
              }}
              title="Rekam & unduh video penjelasan ini sebagai berkas .webm"
            >
              <IconDownload size={12} />
              <span>{isRecordingWebm ? "Simpan .webm" : "Unduh .webm"}</span>
            </button>
          )}
        </div>
      </div>

      {activeTab === "youtube" && youtubeId ? (
        <div style={{ aspectRatio: "16/9", width: "100%" }}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
            title={`Video YouTube: ${lessonTitle}`}
            width="100%"
            height="100%"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ border: "none" }}
            sandbox="allow-scripts allow-same-origin allow-presentation"
          />
        </div>
      ) : (
        <>
          {/* 16:9 Canvas Stage + Overlay Play Trigger & Live Captions */}
          <div
            style={{
              position: "relative",
              width: "100%",
              aspectRatio: "16/9",
              background: "#0b0c0e",
              cursor: "pointer",
            }}
            onClick={handleTogglePlay}
          >
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              style={{ width: "100%", height: "100%", display: "block" }}
            />

            {!isPlaying && currentTime === 0 && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(11, 12, 14, 0.36)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    padding: "0.75rem 1.35rem",
                    borderRadius: "999px",
                    background: "rgba(242, 92, 42, 0.95)",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.55)",
                  }}
                >
                  <IconPlay size={15} />
                  <span>Putar Video Materi ({formatVideoTimecode(storyboard.totalDurationSec)})</span>
                </span>
              </div>
            )}

            {captionsEnabled && (
              <div
                aria-live="polite"
                style={{
                  position: "absolute",
                  left: "1rem",
                  right: "1rem",
                  bottom: "1.6rem",
                  display: "flex",
                  justifyContent: "center",
                  pointerEvents: "none",
                }}
              >
                <p
                  style={{
                    maxWidth: "88%",
                    padding: "0.45rem 0.85rem",
                    borderRadius: "6px",
                    background: "rgba(11, 12, 14, 0.86)",
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                    color: "#f4f1ea",
                    fontSize: "0.82rem",
                    lineHeight: 1.45,
                    textAlign: "center",
                    margin: 0,
                  }}
                >
                  {activeScene.narration}
                </p>
              </div>
            )}
          </div>

          {/* Chapter Markers & Transport Controls */}
          <div
            style={{
              padding: "0.75rem 1rem",
              background: "#111317",
              borderTop: "1px solid #232833",
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem",
            }}
          >
            {/* Scrubbable Range Input */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="btn btn-primary btn-sm"
                aria-label={isPlaying ? "Jeda video" : isEnded ? "Putar ulang video" : "Putar video"}
                style={{ minWidth: "86px", padding: "0.35rem 0.75rem" }}
              >
                <span>{isPlaying ? "❚❚ Jeda" : isEnded ? "↺ Ulangi" : "▶ Putar"}</span>
              </button>

              <input
                type="range"
                min={0}
                max={storyboard.totalDurationSec}
                step={0.2}
                value={currentTime}
                aria-label="Garis waktu video materi"
                onChange={(e) => handleSeek(Number(e.target.value))}
                style={{ flex: 1, accentColor: "#f25c2a", cursor: "pointer" }}
              />

              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.74rem",
                  color: "#a8aeb9",
                  whiteSpace: "nowrap",
                }}
              >
                {formatVideoTimecode(currentTime)} /{" "}
                {formatVideoTimecode(storyboard.totalDurationSec)}
              </span>
            </div>

            {/* Bottom Row: Chapter Buttons + Voice / Speed / CC / Fullscreen */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <div
                role="group"
                aria-label="Babak video materi"
                style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}
              >
                {storyboard.scenes.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSeek(sc.startSec)}
                    className={`sandbox-action-btn${sceneIndex === idx ? " active" : ""}`}
                    style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  >
                    {sc.chapterLabel}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceEnabled;
                    setVoiceEnabled(next);
                    if (!next) stopSpeech();
                  }}
                  className={`sandbox-action-btn${voiceEnabled ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Aktifkan atau bisukan narator suara AI Bahasa Indonesia"
                >
                  {voiceEnabled ? "🔊 Suara AI: ON" : "🔇 Suara AI: OFF"}
                </button>

                <button
                  type="button"
                  onClick={() => setCaptionsEnabled((v) => !v)}
                  className={`sandbox-action-btn${captionsEnabled ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Tampilkan atau sembunyikan teks narasi (Subtitle)"
                >
                  CC
                </button>

                <button
                  type="button"
                  onClick={handleCycleSpeed}
                  className="sandbox-action-btn"
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Ubah kecepatan pemutaran video"
                >
                  {`${playbackRate}x`}
                </button>

                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="sandbox-action-btn"
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.5rem" }}
                  aria-label="Layar penuh video"
                  title="Layar penuh"
                >
                  <IconMaximize size={12} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

