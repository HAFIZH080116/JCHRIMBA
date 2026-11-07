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

/* ── Math & Easing Helpers ─────────────────────────────────────────── */

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function easeOutCubic(t: number): number {
  const p = clamp(t, 0, 1);
  return 1 - Math.pow(1 - p, 3);
}

function easeOutBack(t: number): number {
  const p = clamp(t, 0, 1);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/* ── Universal Canvas 2D Helpers ───────────────────────────────────── */

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillStrokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string,
  lineWidth = 1
) {
  drawRoundedRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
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

interface CodeTokenSpan {
  text: string;
  color: string;
}

function tokenizeCodeLine(line: string): CodeTokenSpan[] {
  const trimmed = line.trim();
  if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("<!--")) {
    return [{ text: line, color: "#6e7685" }];
  }

  const regex =
    /(<\/?[a-zA-Z0-9!-]+|\/>|>|"[^"]*"|'[^']*'|`[^`]*`|\b(?:const|let|function|return|if|else|for|while|typeof|true|false|null|document|console)\b|\b\d+(?:px|rem|em|%)?\b)/g;

  const spans: CodeTokenSpan[] = [];
  let lastIdx = 0;

  for (const match of line.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIdx) {
      const mid = line.slice(lastIdx, idx);
      spans.push({
        text: mid,
        color: mid.includes(":") && !mid.includes("<") ? "#6ee7b7" : "#e5e7eb",
      });
    }
    const tok = match[0];
    let color = "#f4f1ea";
    if (tok.startsWith("<") || tok === ">" || tok === "/>") {
      color = "#ff8b66";
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) {
      color = "#fcd34d";
    } else if (/^\d/.test(tok)) {
      color = "#c084fc";
    } else {
      color = "#38bdf8";
    }
    spans.push({ text: tok, color });
    lastIdx = idx + tok.length;
  }

  if (lastIdx < line.length) {
    const rest = line.slice(lastIdx);
    spans.push({
      text: rest,
      color: rest.includes(":") && !line.includes("<") ? "#6ee7b7" : "#e5e7eb",
    });
  }

  return spans.length > 0 ? spans : [{ text: line, color: "#f4f1ea" }];
}

function drawSyntaxColoredLine(
  ctx: CanvasRenderingContext2D,
  visibleSlice: string,
  x: number,
  y: number
) {
  const tokens = tokenizeCodeLine(visibleSlice);
  let cursorX = x;
  for (const tok of tokens) {
    ctx.fillStyle = tok.color;
    ctx.fillText(tok.text, cursorX, y);
    cursorX += ctx.measureText(tok.text).width;
  }
}

/* ── Procedural Web Audio Studio Soundscape ────────────────────────── */

interface StudioAudioRig {
  ctx: AudioContext;
  masterGain: GainNode;
  padGain: GainNode;
  dest: MediaStreamAudioDestinationNode | null;
  oscillators: OscillatorNode[];
}

function createStudioAudioRig(): StudioAudioRig | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;
    masterGain.connect(ctx.destination);

    let dest: MediaStreamAudioDestinationNode | null = null;
    if (typeof ctx.createMediaStreamDestination === "function") {
      dest = ctx.createMediaStreamDestination();
      masterGain.connect(dest);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 540;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.0;
    filter.connect(padGain);
    padGain.connect(masterGain);

    // Warm A-major-9 ambient studio pad (220Hz, 277.18Hz, 329.63Hz)
    const freqs = [220, 277.18, 329.63];
    const oscillators: OscillatorNode[] = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.value = f;
      osc.connect(filter);
      osc.start();
      return osc;
    });

    return { ctx, masterGain, padGain, dest, oscillators };
  } catch {
    return null;
  }
}

function triggerChapterChime(rig: StudioAudioRig | null, enabled: boolean) {
  if (!rig || !enabled) return;
  try {
    const now = rig.ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = rig.ctx.createOscillator();
      const gain = rig.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.0001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.035, now + i * 0.08 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.42);
      osc.connect(gain);
      gain.connect(rig.masterGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.45);
    });
  } catch {
    // ignore audio scheduling errors
  }
}

function triggerKeyTick(rig: StudioAudioRig | null, enabled: boolean) {
  if (!rig || !enabled) return;
  try {
    const now = rig.ctx.currentTime;
    const osc = rig.ctx.createOscillator();
    const gain = rig.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(780 + Math.random() * 180, now);
    gain.gain.setValueAtTime(0.014, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(gain);
    gain.connect(rig.masterGain);
    osc.start(now);
    osc.stop(now + 0.025);
  } catch {
    // ignore audio errors
  }
}

/* ── AI Presenter ("Alya") & Waveform Renderer ─────────────────────── */

function drawAiPresenterPod(
  ctx: CanvasRenderingContext2D,
  wallSec: number,
  isPlaying: boolean,
  isNarrating: boolean
) {
  const podX = 932;
  const podY = 74;
  const podW = 296;
  const podH = 66;

  fillStrokeRoundRect(
    ctx,
    podX,
    podY,
    podW,
    podH,
    33,
    "rgba(21, 24, 30, 0.94)",
    isNarrating ? "#f25c2a" : "#2b3240",
    1.5
  );

  // Avatar Circle
  const avX = podX + 35;
  const avY = podY + 33 + Math.sin(wallSec * 2.8) * (isPlaying ? 1.8 : 0.5);

  ctx.beginPath();
  ctx.arc(avX, podY + 33, 24, 0, Math.PI * 2);
  ctx.fillStyle = "#1f2430";
  ctx.fill();
  ctx.strokeStyle = isNarrating ? "#10b981" : "#f25c2a";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Headphone arc
  ctx.beginPath();
  ctx.arc(avX, avY - 1, 15, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = "#f25c2a";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Stylised Hair & Face
  ctx.beginPath();
  ctx.arc(avX, avY + 1, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#f4cbb2";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(avX, avY - 4, 13.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fillStyle = "#181b22";
  ctx.fill();

  // Natural Blink every ~3.6 seconds
  const blinkPhase = wallSec % 3.6;
  const isBlinking = blinkPhase > 3.44;
  ctx.fillStyle = "#181b22";
  if (isBlinking) {
    ctx.fillRect(avX - 6, avY - 1, 4, 1.4);
    ctx.fillRect(avX + 2, avY - 1, 4, 1.4);
  } else {
    ctx.beginPath();
    ctx.arc(avX - 4.5, avY - 1, 1.7, 0, Math.PI * 2);
    ctx.arc(avX + 4.5, avY - 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated Lip-Sync Mouth Viseme
  const mouthOpen =
    isPlaying && isNarrating
      ? 1.5 + Math.abs(Math.sin(wallSec * 13.5)) * 4.2
      : 1.2;
  fillStrokeRoundRect(
    ctx,
    avX - 3.8,
    avY + 4,
    7.6,
    mouthOpen,
    2,
    isPlaying && isNarrating ? "#e0523c" : "#8b4c39"
  );

  // Presenter Label & Reactive Audio Equalizer
  ctx.fillStyle = "#f4f1ea";
  ctx.font = "700 12px monospace";
  ctx.fillText("ALYA · INSTRUKTUR AI", podX + 70, podY + 26);

  const barBaseY = podY + 50;
  for (let i = 0; i < 14; i++) {
    const wave =
      isPlaying && isNarrating
        ? 4 +
          Math.abs(Math.sin(wallSec * 10 + i * 0.7)) * 12 +
          Math.abs(Math.cos(wallSec * 6.5 - i * 0.4)) * 5
        : 3;
    const h = clamp(wave, 3, 18);
    fillStrokeRoundRect(
      ctx,
      podX + 70 + i * 13,
      barBaseY - h,
      7,
      h,
      2,
      i % 3 === 0 ? "#f25c2a" : "#10b981"
    );
  }
}

/* ── Main 60fps Canvas Motion-Graphics Renderer ────────────────────── */

function drawStoryboardFrame(
  ctx: CanvasRenderingContext2D,
  storyboard: LessonVideoStoryboard,
  currentTimeSec: number,
  wallSec: number,
  isPlaying: boolean,
  isNarrating: boolean
) {
  const W = 1280;
  const H = 720;
  const { scene, sceneIndex, sceneProgress } = findSceneAtTime(storyboard, currentTimeSec);
  const elapsedInScene = currentTimeSec - scene.startSec;
  const remainingInScene = scene.endSec - currentTimeSec;

  // 1. Deep Studio Canvas & Drifting Parallax Blueprint Grid
  ctx.fillStyle = "#0b0c0e";
  ctx.fillRect(0, 0, W, H);

  const driftX = (wallSec * 14) % 44;
  const driftY = (wallSec * 8) % 44;
  ctx.strokeStyle = "rgba(244, 241, 234, 0.038)";
  ctx.lineWidth = 1;
  for (let x = -44 + driftX; x <= W; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = -44 + driftY; y <= H; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Orbiting Ambient Spotlight Glows
  const spotX = W * (0.72 + Math.sin(wallSec * 0.45) * 0.12);
  const spotY = H * (0.28 + Math.cos(wallSec * 0.35) * 0.08);
  const glow = ctx.createRadialGradient(spotX, spotY, 20, spotX, spotY, 460);
  glow.addColorStop(0, "rgba(242, 92, 42, 0.15)");
  glow.addColorStop(1, "rgba(242, 92, 42, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const glowJade = ctx.createRadialGradient(W * 0.18, H * 0.78, 10, W * 0.18, H * 0.78, 360);
  glowJade.addColorStop(0, "rgba(16, 185, 129, 0.09)");
  glowJade.addColorStop(1, "rgba(16, 185, 129, 0)");
  ctx.fillStyle = glowJade;
  ctx.fillRect(0, 0, W, H);

  // 2. Top Studio Telemetry Header
  ctx.fillStyle = "#111317";
  ctx.fillRect(0, 0, W, 58);
  ctx.strokeStyle = "#232833";
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.lineTo(W, 58);
  ctx.stroke();

  fillStrokeRoundRect(ctx, 48, 20, 16, 16, 4, "#f25c2a");
  ctx.fillStyle = "#f4f1ea";
  ctx.font = "700 15px monospace";
  ctx.fillText(`JCHRIMBA MOTION STUDIO // ${storyboard.disciplineTag}`, 74, 34);

  // Chapter Step Pills in Header
  storyboard.scenes.forEach((sc, idx) => {
    const pillX = W - 455 + idx * 82;
    const isAct = idx === sceneIndex;
    const isPast = idx < sceneIndex;
    fillStrokeRoundRect(
      ctx,
      pillX,
      17,
      74,
      24,
      12,
      isAct ? "rgba(242, 92, 42, 0.2)" : isPast ? "rgba(16, 185, 129, 0.14)" : "#171a21",
      isAct ? "#f25c2a" : isPast ? "#10b981" : "#29303d",
      1
    );
    ctx.fillStyle = isAct ? "#ffb088" : isPast ? "#6ee7b7" : "#7c8596";
    ctx.font = "700 11px monospace";
    ctx.fillText(`BAB 0${idx + 1}`, pillX + 16, 33);
  });

  // 3. AI Presenter Pod (Docked cleanly at top-right)
  drawAiPresenterPod(ctx, wallSec, isPlaying, isNarrating);

  // 4. Smooth Camera Entrance & Exit Transition Envelope
  const enterEase = easeOutCubic(elapsedInScene / 0.55);
  const isFinalScene = sceneIndex === storyboard.scenes.length - 1;
  const exitAlpha = isFinalScene ? 1 : smoothstep(0, 0.28, remainingInScene);
  const stageAlpha = clamp(enterEase * exitAlpha, 0, 1);
  const stageSlideY = (1 - enterEase) * 24;

  ctx.save();
  ctx.globalAlpha = stageAlpha;
  ctx.translate(0, stageSlideY);

  // 5. Scene-Specific Motion-Graphics Layouts
  if (scene.kind === "INTRO") {
    // Floating Syntax Token Pills in Background
    storyboard.floatingTokens.forEach((tok, idx) => {
      const fx = 760 + (idx % 2) * 215 + Math.sin(wallSec * 1.1 + idx) * 14;
      const fy = 185 + idx * 54 + Math.cos(wallSec * 1.3 + idx * 0.8) * 8;
      fillStrokeRoundRect(
        ctx,
        fx,
        fy,
        Math.max(110, tok.length * 11 + 28),
        34,
        17,
        "rgba(24, 28, 36, 0.78)",
        idx % 2 === 0 ? "rgba(242, 92, 42, 0.45)" : "rgba(56, 189, 248, 0.4)",
        1
      );
      ctx.fillStyle = idx % 2 === 0 ? "#ffb088" : "#7dd3fc";
      ctx.font = "600 15px monospace";
      ctx.fillText(tok, fx + 16, fy + 22);
    });

    // Course & Module Ribbon
    fillStrokeRoundRect(
      ctx,
      64,
      96,
      540,
      32,
      8,
      "rgba(242, 92, 42, 0.14)",
      "rgba(242, 92, 42, 0.45)",
      1
    );
    ctx.fillStyle = "#ff9b73";
    ctx.font = "700 13px monospace";
    const ribbonText = `${storyboard.lessonNumberLabel} · ${storyboard.courseTitle.toUpperCase()} — ${storyboard.moduleTitle.toUpperCase()}`;
    ctx.fillText(ribbonText.slice(0, 62), 80, 117);

    // Kinetic Title Reveal
    ctx.fillStyle = "#f4f1ea";
    ctx.font = "800 52px sans-serif";
    const titleLines = wrapCanvasText(ctx, scene.headline, 720).slice(0, 3);
    titleLines.forEach((line, i) => {
      const lineReveal = easeOutBack((elapsedInScene - i * 0.12) / 0.55);
      const offsetX = (1 - clamp(lineReveal, 0, 1)) * -32;
      ctx.fillText(line, 64 + offsetX, 198 + i * 62);
    });

    // Competency Target Glass Card
    const cardY = 222 + titleLines.length * 62;
    const cardScale = easeOutBack((elapsedInScene - 0.22) / 0.6);
    const cardW = (W - 128) * clamp(cardScale, 0.85, 1);
    fillStrokeRoundRect(
      ctx,
      64,
      cardY,
      cardW,
      154,
      16,
      "rgba(21, 24, 31, 0.95)",
      "#f25c2a",
      2
    );

    fillStrokeRoundRect(ctx, 88, cardY + 22, 224, 26, 6, "rgba(242, 92, 42, 0.18)");
    ctx.fillStyle = "#f25c2a";
    ctx.font = "700 13px monospace";
    ctx.fillText("🎯 SASARAN KOMPETENSI", 100, cardY + 40);

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "500 24px sans-serif";
    const objLines = wrapCanvasText(ctx, scene.bullets[0] ?? "", W - 200).slice(0, 2);
    objLines.forEach((line, i) => {
      ctx.fillText(line, 88, cardY + 84 + i * 34);
    });
  } else if (scene.kind === "CONCEPTS") {
    ctx.fillStyle = "#f25c2a";
    ctx.font = "700 14px monospace";
    ctx.fillText("PETA KONSEP VISUAL // TAHAPAN PEMAHAMAN INTI", 64, 106);

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "800 36px sans-serif";
    ctx.fillText(scene.headline, 64, 148);

    // Vertical Timeline Spine Connecting Cards
    const cards = scene.conceptCards;
    const spineX = 94;
    ctx.strokeStyle = "#262c38";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(spineX, 195);
    ctx.lineTo(spineX, 195 + Math.max(0, cards.length - 1) * 134 + 60);
    ctx.stroke();

    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(spineX, 195);
    ctx.lineTo(spineX, 195 + (Math.max(0, cards.length - 1) * 134 + 60) * sceneProgress);
    ctx.stroke();

    cards.forEach((card, idx) => {
      const threshold = idx / Math.max(1, cards.length);
      const localT = clamp((sceneProgress - threshold * 0.78) / 0.32, 0, 1);
      const pop = easeOutBack(localT);
      const isFocused =
        sceneProgress >= threshold * 0.85 &&
        (idx === cards.length - 1 || sceneProgress < ((idx + 1) / cards.length) * 0.85);

      const cardY = 178 + idx * 132 + (1 - clamp(pop, 0, 1)) * 22;
      const cardX = 132;
      const cardW = W - 196;

      // Timeline Node Circle
      ctx.beginPath();
      ctx.arc(spineX, cardY + 54, isFocused ? 13 : 9, 0, Math.PI * 2);
      ctx.fillStyle = localT > 0.1 ? "#10b981" : "#262c38";
      ctx.fill();

      fillStrokeRoundRect(
        ctx,
        cardX,
        cardY,
        cardW,
        112,
        14,
        isFocused ? "#171c24" : "#12151b",
        isFocused ? "#10b981" : localT > 0.2 ? "#334155" : "#222732",
        isFocused ? 2 : 1
      );

      fillStrokeRoundRect(
        ctx,
        cardX + 22,
        cardY + 18,
        112,
        24,
        6,
        isFocused ? "rgba(16, 185, 129, 0.2)" : "rgba(242, 92, 42, 0.14)"
      );
      ctx.fillStyle = isFocused ? "#6ee7b7" : "#ff9b73";
      ctx.font = "700 12px monospace";
      ctx.fillText(card.badge, cardX + 34, cardY + 35);

      ctx.fillStyle = "#f4f1ea";
      ctx.font = "700 22px sans-serif";
      ctx.fillText(card.title, cardX + 148, cardY + 37);

      ctx.fillStyle = isFocused ? "#d8dde6" : "#9aa3b2";
      ctx.font = "500 20px sans-serif";
      const lines = wrapCanvasText(ctx, card.detail, cardW - 56).slice(0, 2);
      lines.forEach((ln, lIdx) => {
        ctx.fillText(ln, cardX + 22, cardY + 72 + lIdx * 26);
      });
    });
  } else if (scene.kind === "ANATOMY") {
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 14px monospace";
    ctx.fillText("BEDAH ANATOMI SINTAKS // DIAGRAM KOMPONEN KODE", 64, 106);

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "800 35px sans-serif";
    ctx.fillText(scene.headline, 64, 148);

    // Centerpiece Glowing Code Specimen Box
    const specX = 110;
    const specY = 178;
    const specW = W - 220;
    const specH = 152;
    fillStrokeRoundRect(ctx, specX, specY, specW, specH, 16, "#131720", "#38bdf8", 2);

    // Subtle animated scanline inside specimen box
    const scanX = specX + 24 + ((wallSec * 180) % (specW - 48));
    ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
    ctx.fillRect(scanX, specY + 8, 60, specH - 16);

    const snippetLines = scene.featuredSnippet.split("\n").slice(0, 3);
    ctx.font = "700 28px monospace";
    snippetLines.forEach((ln, i) => {
      const startY =
        specY +
        (snippetLines.length === 1 ? 86 : snippetLines.length === 2 ? 68 : 52) +
        i * 38;
      drawSyntaxColoredLine(ctx, ln, specX + 48, startY);
    });

    // 3 Animated Callout Cards + Bezier Connector Curves
    const callouts = scene.anatomyCallouts;
    const colW = 348;
    const gap = 34;
    const startX = 64;
    const cardTop = 392;

    callouts.forEach((cal, idx) => {
      const reveal = easeOutBack((sceneProgress - idx * 0.2) / 0.35);
      const cx = startX + idx * (colW + gap);
      const cy = cardTop + (1 - clamp(reveal, 0, 1)) * 28;
      const anchorX = specX + (specW / 4) * (idx + 1);
      const cardCenterX = cx + colW / 2;

      // Connector Curve from Code Box to Callout Card
      ctx.strokeStyle = cal.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(anchorX, specY + specH);
      ctx.quadraticCurveTo(anchorX, specY + specH + 34, cardCenterX, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(anchorX, specY + specH, 5, 0, Math.PI * 2);
      ctx.fillStyle = cal.accent;
      ctx.fill();

      fillStrokeRoundRect(ctx, cx, cy, colW, 186, 14, "#151922", cal.accent, 1.8);

      fillStrokeRoundRect(ctx, cx + 20, cy + 18, 170, 26, 6, "rgba(255,255,255,0.06)");
      ctx.fillStyle = cal.accent;
      ctx.font = "700 12px monospace";
      ctx.fillText(cal.role, cx + 30, cy + 36);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 22px monospace";
      ctx.fillText(cal.token.slice(0, 22), cx + 20, cy + 78);

      ctx.fillStyle = "#b8c0cc";
      ctx.font = "500 18px sans-serif";
      const descLines = wrapCanvasText(ctx, cal.desc, colW - 40).slice(0, 3);
      descLines.forEach((ln, lIdx) => {
        ctx.fillText(ln, cx + 20, cy + 114 + lIdx * 25);
      });
    });
  } else if (scene.kind === "CODE_WALKTHROUGH") {
    ctx.fillStyle = "#f25c2a";
    ctx.font = "700 14px monospace";
    ctx.fillText("SPLIT-SCREEN STUDIO // PENGETIKAN KODE & PRATINJAU REAL-TIME", 52, 104);

    // LEFT PANE: Studio Code Editor
    const edX = 52;
    const edY = 148;
    const edW = 644;
    const edH = 448;
    fillStrokeRoundRect(ctx, edX, edY, edW, edH, 14, "#111318", "#2e3646", 1.5);
    fillStrokeRoundRect(ctx, edX, edY, edW, 38, 14, "#181c24");

    // Traffic Lights
    ["#ef4444", "#f59e0b", "#10b981"].forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(edX + 22 + i * 18, edY + 19, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    const fileLabel = storyboard.disciplineTag.includes("CSS")
      ? "style.css"
      : storyboard.disciplineTag.includes("JAVASCRIPT")
        ? "script.js"
        : "index.html";
    ctx.fillStyle = "#a8aeb9";
    ctx.font = "600 13px monospace";
    ctx.fillText(`studio/${fileLabel}`, edX + 84, edY + 24);

    const fullCode = scene.codeLines.join("\n");
    const totalChars = Math.max(1, fullCode.length);
    const typingProgress = clamp(sceneProgress * 1.18, 0, 1);
    const typedBudget = Math.min(totalChars, Math.floor(totalChars * typingProgress));

    let remaining = typedBudget;
    let activeExplanation = scene.annotatedLines[0]?.explanation ?? "Menulis struktur kode...";

    ctx.font = "500 17px monospace";
    scene.annotatedLines.forEach((item, idx) => {
      if (remaining <= 0 && idx > 0) return;
      const line = item.text;
      const visibleSlice = line.slice(0, Math.max(0, remaining));
      const lineY = edY + 68 + idx * 27;

      const isCurrentTypingLine = remaining >= 0 && remaining <= line.length;
      if (isCurrentTypingLine) {
        activeExplanation = item.explanation;
        fillStrokeRoundRect(
          ctx,
          edX + 8,
          lineY - 18,
          edW - 16,
          24,
          5,
          "rgba(242, 92, 42, 0.15)"
        );
      } else if (remaining > line.length) {
        activeExplanation = item.explanation;
      }

      ctx.fillStyle = "#5c6474";
      ctx.fillText(String(idx + 1).padStart(2, "0"), edX + 18, lineY);

      drawSyntaxColoredLine(ctx, visibleSlice, edX + 54, lineY);

      if (isCurrentTypingLine && Math.floor(wallSec * 4) % 2 === 0) {
        const caretX = edX + 56 + ctx.measureText(visibleSlice).width;
        ctx.fillStyle = "#f25c2a";
        ctx.fillRect(caretX, lineY - 15, 9, 19);
      }

      remaining -= line.length + 1;
    });

    // Live Contextual Line Explanation Pill inside Editor Footer
    fillStrokeRoundRect(
      ctx,
      edX + 14,
      edY + edH - 48,
      edW - 28,
      36,
      8,
      "rgba(16, 185, 129, 0.13)",
      "rgba(16, 185, 129, 0.4)",
      1
    );
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "600 14px sans-serif";
    ctx.fillText(`💡 ${activeExplanation}`, edX + 26, edY + edH - 25);

    // Animated Data Pulse Dots Between Editor & Live Preview
    for (let p = 0; p < 3; p++) {
      const pulsePhase = (wallSec * 1.6 + p * 0.33) % 1;
      const px = edX + edW + 6 + pulsePhase * 18;
      ctx.beginPath();
      ctx.arc(px, edY + edH / 2, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#f25c2a";
      ctx.fill();
    }

    // RIGHT PANE: Simulated Live Browser / Console Output
    const pvX = 722;
    const pvY = 148;
    const pvW = 506;
    const pvH = 448;
    const mock = storyboard.previewMockup;

    if (mock.mode === "CONSOLE") {
      fillStrokeRoundRect(ctx, pvX, pvY, pvW, pvH, 14, "#0d1117", "#10b981", 1.5);
      fillStrokeRoundRect(ctx, pvX, pvY, pvW, 38, 14, "#161b22");
      ctx.fillStyle = "#10b981";
      ctx.font = "700 13px monospace";
      ctx.fillText("▶ TERMINAL // CONSOLE OUTPUT", pvX + 20, pvY + 24);

      const revealCount = Math.max(
        1,
        Math.ceil(mock.consoleOutputs.length * clamp((sceneProgress - 0.12) / 0.72, 0, 1))
      );
      mock.consoleOutputs.slice(0, revealCount).forEach((outLine, idx) => {
        const rowY = pvY + 76 + idx * 54;
        fillStrokeRoundRect(
          ctx,
          pvX + 18,
          rowY - 24,
          pvW - 36,
          42,
          8,
          "rgba(16, 185, 129, 0.1)",
          "rgba(16, 185, 129, 0.3)",
          1
        );
        ctx.fillStyle = "#10b981";
        ctx.font = "700 16px monospace";
        ctx.fillText("›", pvX + 32, rowY + 3);
        ctx.fillStyle = "#f4f1ea";
        ctx.fillText(outLine.slice(0, 42), pvX + 52, rowY + 3);
      });
    } else {
      // Simulated Live Browser Window
      fillStrokeRoundRect(ctx, pvX, pvY, pvW, pvH, 14, "#f8fafc", "#334155", 1.5);
      fillStrokeRoundRect(ctx, pvX, pvY, pvW, 42, 14, "#1e293b");
      fillStrokeRoundRect(ctx, pvX + 16, pvY + 9, pvW - 32, 24, 12, "#0f172a");
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 12px monospace";
      ctx.fillText(`🌐 preview://localhost/${mock.pageTitle.slice(0, 26)}`, pvX + 30, pvY + 25);

      // Progressive DOM Materialization synced to code typing
      const domStep1 = easeOutBack((typingProgress - 0.15) / 0.3);
      const domStep2 = easeOutBack((typingProgress - 0.42) / 0.3);
      const domStep3 = easeOutBack((typingProgress - 0.65) / 0.3);

      let curY = pvY + 84;

      if (typingProgress > 0.12) {
        ctx.fillStyle = mock.accentColor.startsWith("#") ? mock.accentColor : "#1e293b";
        ctx.font = "800 28px sans-serif";
        const hLines = wrapCanvasText(ctx, mock.headingText, pvW - 56).slice(0, 2);
        hLines.forEach((hl, i) => {
          ctx.fillText(hl, pvX + 28, curY + i * 34 + (1 - clamp(domStep1, 0, 1)) * 14);
        });
        curY += hLines.length * 36 + 14;
      }

      if (typingProgress > 0.38) {
        ctx.fillStyle = "#334155";
        ctx.font = "500 18px sans-serif";
        const pLines = wrapCanvasText(ctx, mock.paragraphText, pvW - 56).slice(0, 2);
        pLines.forEach((pl, i) => {
          ctx.fillText(pl, pvX + 28, curY + i * 26 + (1 - clamp(domStep2, 0, 1)) * 12);
        });
        curY += pLines.length * 28 + 18;
      }

      if (typingProgress > 0.58) {
        if (mock.hasFlexLayout) {
          ["Kartu 01", "Kartu 02", "Kartu 03"].forEach((lbl, idx) => {
            fillStrokeRoundRect(
              ctx,
              pvX + 28 + idx * 152,
              curY,
              140,
              68,
              10,
              "#e2e8f0",
              "#f25c2a",
              1.5
            );
            ctx.fillStyle = "#0f172a";
            ctx.font = "700 14px sans-serif";
            ctx.fillText(lbl, pvX + 56 + idx * 152, curY + 40);
          });
          curY += 84;
        } else if (mock.listItems.length > 0) {
          mock.listItems.forEach((li, idx) => {
            ctx.fillStyle = "#0f172a";
            ctx.font = "600 16px sans-serif";
            ctx.fillText(`• ${li.slice(0, 36)}`, pvX + 32, curY + 18 + idx * 28);
          });
          curY += mock.listItems.length * 28 + 16;
        } else if (mock.hasFormInput) {
          fillStrokeRoundRect(ctx, pvX + 28, curY, 280, 38, 8, "#ffffff", "#94a3b8", 1.5);
          ctx.fillStyle = "#64748b";
          ctx.font = "500 14px sans-serif";
          ctx.fillText("Ketik masukan di sini...", pvX + 42, curY + 24);
          curY += 52;
        } else if (mock.hasTable) {
          fillStrokeRoundRect(ctx, pvX + 28, curY, pvW - 56, 72, 8, "#e2e8f0", "#94a3b8", 1);
          ctx.fillStyle = "#0f172a";
          ctx.font = "700 14px monospace";
          ctx.fillText("KOLOM A        | KOLOM B        | STATUS", pvX + 44, curY + 28);
          ctx.font = "500 14px monospace";
          ctx.fillText("Data Baris 01  | Aktif          | ✓ Valid", pvX + 44, curY + 54);
          curY += 86;
        }

        if (mock.buttonText && curY < pvY + pvH - 52) {
          const btnScale = clamp(domStep3, 0.8, 1);
          fillStrokeRoundRect(
            ctx,
            pvX + 28,
            curY,
            180 * btnScale,
            40,
            8,
            "#f25c2a"
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 15px sans-serif";
          ctx.fillText(mock.buttonText.slice(0, 18), pvX + 46, curY + 25);
        }
      }
    }
  } else {
    // 05 MISSION / CHALLENGE
    ctx.fillStyle = "#10b981";
    ctx.font = "700 14px monospace";
    ctx.fillText("MISI PRAKTIK // LANGKAH SELANJUTNYA DI WORKBENCH", 64, 108);

    ctx.fillStyle = "#f4f1ea";
    ctx.font = "800 40px sans-serif";
    ctx.fillText(scene.headline, 64, 156);

    scene.bullets.forEach((step, idx) => {
      const pop = easeOutBack((sceneProgress - idx * 0.16) / 0.38);
      const y = 196 + idx * 116 + (1 - clamp(pop, 0, 1)) * 24;
      fillStrokeRoundRect(
        ctx,
        64,
        y,
        W - 128,
        94,
        14,
        "#141820",
        idx === 2 ? "#f25c2a" : "#10b981",
        1.8
      );

      ctx.beginPath();
      ctx.arc(108, y + 47, 20, 0, Math.PI * 2);
      ctx.fillStyle = idx === 2 ? "rgba(242, 92, 42, 0.2)" : "rgba(16, 185, 129, 0.2)";
      ctx.fill();

      ctx.fillStyle = idx === 2 ? "#ff9b73" : "#6ee7b7";
      ctx.font = "700 18px monospace";
      ctx.fillText(`0${idx + 1}`, 97, y + 53);

      ctx.fillStyle = "#f4f1ea";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(step, 148, y + 54);
    });
  }

  ctx.restore();

  // 6. Bottom Studio Progress Footer
  const footerY = H - 36;
  ctx.fillStyle = "#111317";
  ctx.fillRect(0, footerY, W, 36);

  ctx.fillStyle = "#a8aeb9";
  ctx.font = "600 12px monospace";
  ctx.fillText(
    `${scene.chapterLabel.toUpperCase()} (${sceneIndex + 1}/${storyboard.scenes.length}) · ${formatVideoTimecode(currentTimeSec)} / ${formatVideoTimecode(storyboard.totalDurationSec)}`,
    48,
    H - 13
  );

  const pct = clamp(currentTimeSec / storyboard.totalDurationSec, 0, 1);
  ctx.fillStyle = "#232833";
  ctx.fillRect(0, footerY - 5, W, 5);
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#f25c2a");
  grad.addColorStop(0.5, "#38bdf8");
  grad.addColorStop(1, "#10b981");
  ctx.fillStyle = grad;
  ctx.fillRect(0, footerY - 5, W * pct, 5);
}

/* ── Main Interactive Component ────────────────────────────────────── */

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
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [spokenCharIdx, setSpokenCharIdx] = useState<number | null>(null);
  const [isRecordingWebm, setIsRecordingWebm] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef(0);
  const speechActiveRef = useRef(false);
  const speechStartedAtMsRef = useRef(0);
  const lastSpokenSceneRef = useRef<string | null>(null);
  const lastChimeSceneIdxRef = useRef<number>(-1);
  const lastKeyTickMsRef = useRef(0);
  const audioRigRef = useRef<StudioAudioRig | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const { scene: activeScene, sceneIndex, sceneProgress } = useMemo(
    () => findSceneAtTime(storyboard, currentTime),
    [storyboard, currentTime]
  );

  const ensureAudioRig = useCallback(() => {
    if (!audioRigRef.current) {
      audioRigRef.current = createStudioAudioRig();
    }
    if (audioRigRef.current?.ctx.state === "suspended") {
      void audioRigRef.current.ctx.resume().catch(() => {});
    }
    return audioRigRef.current;
  }, []);

  const cancelBrowserSpeech = useCallback(() => {
    speechActiveRef.current = false;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech cancel errors
      }
    }
    lastSpokenSceneRef.current = null;
  }, []);

  const stopSpeech = useCallback(() => {
    cancelBrowserSpeech();
    setSpokenCharIdx(null);
  }, [cancelBrowserSpeech]);

  const speakSceneNarration = useCallback(
    (narrationText: string, sceneKey: string) => {
      if (
        !voiceEnabled ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        typeof SpeechSynthesisUtterance === "undefined"
      ) {
        speechActiveRef.current = false;
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(narrationText);
        utterance.lang = "id-ID";
        utterance.rate = Math.min(1.38, playbackRate * 1.03);
        utterance.pitch = 1.04;

        const voices = window.speechSynthesis.getVoices?.() ?? [];
        const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("id"));
        const preferred =
          idVoices.find((v) => /gadis|natural|online|google/i.test(v.name)) ?? idVoices[0];
        if (preferred) {
          utterance.voice = preferred;
        }

        utterance.onstart = () => {
          speechActiveRef.current = true;
          speechStartedAtMsRef.current = performance.now();
          setSpokenCharIdx(0);
        };
        utterance.onboundary = (ev) => {
          if (typeof ev.charIndex === "number") {
            setSpokenCharIdx(ev.charIndex);
          }
        };
        utterance.onend = () => {
          speechActiveRef.current = false;
          setSpokenCharIdx(narrationText.length);
        };
        utterance.onerror = () => {
          speechActiveRef.current = false;
        };

        lastSpokenSceneRef.current = sceneKey;
        speechActiveRef.current = true;
        speechStartedAtMsRef.current = performance.now();
        window.speechSynthesis.speak(utterance);
      } catch {
        speechActiveRef.current = false;
      }
    },
    [voiceEnabled, playbackRate]
  );

  // Sync ambient studio pad gain when play/music state changes
  useEffect(() => {
    const rig = audioRigRef.current;
    if (!rig) return;
    try {
      const now = rig.ctx.currentTime;
      const targetGain = isPlaying && musicEnabled && activeTab === "ai" ? 0.022 : 0.0;
      rig.padGain.gain.setTargetAtTime(targetGain, now, 0.18);
    } catch {
      // ignore gain automation errors
    }
  }, [isPlaying, musicEnabled, activeTab]);

  // Draw static/seeked frame whenever paused or scrubbed
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    drawStoryboardFrame(ctx, storyboard, currentTime, currentTime, false, false);
  }, [storyboard, currentTime, isPlaying]);

  // High-FPS 60Hz Motion-Graphics Playback Loop (decoupled from React DOM re-renders)
  useEffect(() => {
    if (!isPlaying || activeTab !== "ai") return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastUiSyncTs = lastTs;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000) * playbackRate;
      lastTs = now;
      const wallSec = now / 1000;

      const curInfo = findSceneAtTime(storyboard, timeRef.current);
      const speechElapsedSec = (now - speechStartedAtMsRef.current) / 1000;
      const shouldHoldForVoice =
        voiceEnabled &&
        speechActiveRef.current &&
        speechElapsedSec < 18 &&
        timeRef.current + dt >= curInfo.scene.endSec - 0.12;

      const nextTime = shouldHoldForVoice
        ? Math.max(timeRef.current, curInfo.scene.endSec - 0.12)
        : timeRef.current + dt;

      if (nextTime >= storyboard.totalDurationSec) {
        timeRef.current = storyboard.totalDurationSec;
        setCurrentTime(storyboard.totalDurationSec);
        setIsPlaying(false);
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        }
        return;
      }

      timeRef.current = nextTime;
      const nextInfo = findSceneAtTime(storyboard, nextTime);

      // Chapter chime on transition
      if (nextInfo.sceneIndex !== lastChimeSceneIdxRef.current) {
        lastChimeSceneIdxRef.current = nextInfo.sceneIndex;
        triggerChapterChime(audioRigRef.current, musicEnabled);
      }

      // Soft keystroke tick during active code walkthrough typing
      if (
        nextInfo.scene.kind === "CODE_WALKTHROUGH" &&
        nextInfo.sceneProgress < 0.86 &&
        now - lastKeyTickMsRef.current > 92
      ) {
        lastKeyTickMsRef.current = now;
        triggerKeyTick(audioRigRef.current, musicEnabled);
      }

      // Render 60fps canvas frame directly
      const canvas = canvasRef.current;
      if (canvas) {
        try {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            drawStoryboardFrame(
              ctx,
              storyboard,
              nextTime,
              wallSec,
              true,
              voiceEnabled ? speechActiveRef.current || nextInfo.sceneProgress < 0.85 : true
            );
          }
        } catch {
          // ignore canvas context errors
        }
      }

      // Throttle React UI state updates (~12Hz or immediately on chapter change)
      if (now - lastUiSyncTs >= 80 || nextInfo.sceneIndex !== curInfo.sceneIndex) {
        lastUiSyncTs = now;
        setCurrentTime(nextTime);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, activeTab, playbackRate, storyboard, voiceEnabled, musicEnabled]);

  // Synchronize Indonesian AI voiceover with active scene
  useEffect(() => {
    if (!isPlaying || !voiceEnabled || activeTab !== "ai") {
      cancelBrowserSpeech();
      return;
    }

    const sceneKey = `${lessonSlug}:${activeScene.id}`;
    if (lastSpokenSceneRef.current !== sceneKey) {
      speakSceneNarration(activeScene.narration, sceneKey);
    }
  }, [
    isPlaying,
    voiceEnabled,
    activeTab,
    lessonSlug,
    activeScene.id,
    activeScene.narration,
    speakSceneNarration,
    cancelBrowserSpeech,
  ]);

  // Cleanup speech, Web Audio, & MediaRecorder on unmount
  useEffect(() => {
    return () => {
      cancelBrowserSpeech();
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      if (audioRigRef.current) {
        audioRigRef.current.oscillators.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
        void audioRigRef.current.ctx.close().catch(() => {});
        audioRigRef.current = null;
      }
    };
  }, [cancelBrowserSpeech]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
      return;
    }

    ensureAudioRig();
    if (timeRef.current >= storyboard.totalDurationSec) {
      timeRef.current = 0;
      setCurrentTime(0);
      lastChimeSceneIdxRef.current = -1;
    }
    lastSpokenSceneRef.current = null;
    setIsPlaying(true);
  };

  const handleSeek = (nextSec: number) => {
    const clamped = clamp(nextSec, 0, storyboard.totalDurationSec);
    lastSpokenSceneRef.current = null;
    stopSpeech();
    timeRef.current = clamped;
    setCurrentTime(clamped);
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
      const rig = ensureAudioRig();
      const videoStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
      if (rig?.dest) {
        tracks.push(...rig.dest.stream.getAudioTracks());
      }
      const combinedStream = new MediaStream(tracks);

      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(combinedStream, { mimeType });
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
      timeRef.current = 0;
      setCurrentTime(0);
      lastSpokenSceneRef.current = null;
      lastChimeSceneIdxRef.current = -1;
      setIsRecordingWebm(true);
      recorder.start();
      setIsPlaying(true);
    } catch {
      setIsRecordingWebm(false);
    }
  };

  // Compute karaoke word highlight index (boundary event or smooth progress fallback)
  const captionWords = useMemo(() => {
    const words = activeScene.narration.split(/\s+/).filter(Boolean);
    const items: Array<{ word: string; start: number }> = [];
    let offset = 0;
    for (const word of words) {
      items.push({ word, start: offset });
      offset += word.length + 1;
    }
    return items;
  }, [activeScene.narration]);

  const highlightedWordIdx = useMemo(() => {
    if (!isPlaying) return -1;
    if (spokenCharIdx !== null && spokenCharIdx > 0) {
      let idx = 0;
      for (let i = 0; i < captionWords.length; i++) {
        if ((captionWords[i]?.start ?? 0) <= spokenCharIdx) {
          idx = i;
        } else {
          break;
        }
      }
      return idx;
    }
    return Math.min(
      captionWords.length - 1,
      Math.floor(clamp(sceneProgress * 1.08, 0, 0.999) * captionWords.length)
    );
  }, [isPlaying, spokenCharIdx, captionWords, sceneProgress]);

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
              boxShadow: isPlaying ? "0 0 10px #10b981" : "none",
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
            MOTION STUDIO AI // INSTRUKTUR ALYA &amp; LIVE SPLIT-SCREEN PREVIEW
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
              title="Rekam & unduh video animasi beserta musik studio sebagai berkas .webm"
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
          {/* 16:9 Motion Canvas Stage + Karaoke Captions */}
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
                  background: "rgba(11, 12, 14, 0.34)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.65rem",
                    padding: "0.8rem 1.45rem",
                    borderRadius: "999px",
                    background: "linear-gradient(135deg, #f25c2a 0%, #e04619 100%)",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: "0.92rem",
                    boxShadow: "0 14px 34px rgba(242, 92, 42, 0.38)",
                  }}
                >
                  <IconPlay size={15} />
                  <span>
                    Putar Video Materi ({formatVideoTimecode(storyboard.totalDurationSec)})
                  </span>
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
                  bottom: "1.65rem",
                  display: "flex",
                  justifyContent: "center",
                  pointerEvents: "none",
                }}
              >
                <p
                  style={{
                    maxWidth: "88%",
                    padding: "0.48rem 0.9rem",
                    borderRadius: "8px",
                    background: "rgba(11, 12, 14, 0.88)",
                    border: "1px solid rgba(255, 255, 255, 0.14)",
                    color: "#d6dbe4",
                    fontSize: "0.83rem",
                    lineHeight: 1.48,
                    textAlign: "center",
                    margin: 0,
                  }}
                >
                  {isPlaying
                    ? captionWords.map((item, idx) => {
                        const isCurrent = idx === highlightedWordIdx;
                        const isSpoken = idx < highlightedWordIdx;
                        return (
                          <span
                            key={`${item.start}-${idx}`}
                            style={{
                              color: isCurrent
                                ? "#ffb088"
                                : isSpoken
                                  ? "#ffffff"
                                  : "#b8c0cc",
                              fontWeight: isCurrent ? 700 : 500,
                              transition: "color 120ms ease",
                            }}
                          >
                            {idx > 0 ? ` ${item.word}` : item.word}
                          </span>
                        );
                      })
                    : activeScene.narration}
                </p>
              </div>
            )}
          </div>

          {/* Chapter Markers & Studio Transport Controls */}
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
                aria-label={
                  isPlaying ? "Jeda video" : isEnded ? "Putar ulang video" : "Putar video"
                }
                style={{ minWidth: "88px", padding: "0.35rem 0.75rem" }}
              >
                <span>{isPlaying ? "❚❚ Jeda" : isEnded ? "↺ Ulangi" : "▶ Putar"}</span>
              </button>

              <input
                type="range"
                min={0}
                max={storyboard.totalDurationSec}
                step={0.1}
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

            {/* Bottom Row: 5 Chapter Buttons + Voice / Music / CC / Speed / Fullscreen */}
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
                  onClick={() => setMusicEnabled((v) => !v)}
                  className={`sandbox-action-btn${musicEnabled ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Aktifkan atau bisukan musik latar ambient & efek ketikan studio"
                >
                  {musicEnabled ? "🎵 Musik: ON" : "🎵 Musik: OFF"}
                </button>

                <button
                  type="button"
                  onClick={() => setCaptionsEnabled((v) => !v)}
                  className={`sandbox-action-btn${captionsEnabled ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Tampilkan atau sembunyikan teks narasi karaoke (Subtitle)"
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
