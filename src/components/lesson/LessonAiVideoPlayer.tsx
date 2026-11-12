"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  buildLessonVideoStoryboard,
  extractPreviewMockup,
  findSceneAndCueAtTime,
  formatVideoTimecode,
  type AnimeEpisodeMeta,
  type LessonVideoStoryboard,
  type VideoNarrationCue,
} from "@/lib/lesson-video-script";
import { splitCodeIntoTabs } from "@/lib/playground-codec";
import { IconDownload, IconMaximize, IconPlay } from "@/components/ui/Icons";
import {
  AnimatedHeroAvatarBust,
  drawProceduralMotionOnCanvas,
  LivingAnimeIntroMonitor,
  MovingPerumpamaanStage,
} from "./LessonAnimeMotionStage";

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
  quizQuestion?: {
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
  } | null;
  nextLessonHref?: string | null;
  nextLessonTitle?: string | null;
  exerciseHref?: string | null;
}

type MentorPersona = "alya" | "raka";
type VisualStyleMode = "anime" | "studio";

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/* ── Sandboxed In-Video Live Preview Builder (OWASP & CSP Hardened) ── */

const FALLBACK_SVG_DATA_URI =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="220" viewBox="0 0 400 220"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="400" height="220" rx="14" fill="url(#g)"/><circle cx="88" cy="78" r="24" fill="#38bdf8" opacity="0.85"/><path d="M36 188 L138 104 L216 164 L278 120 L364 188 Z" fill="#10b981" opacity="0.75"/><text x="200" y="206" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-size="13" font-weight="600">Ilustrasi Gambar HTML5 (alt aktif)</text></svg>`
  );

function extractDocumentParts(
  rawCode: string,
  courseSlug: string
): { html: string; css: string; js: string } {
  const sanitizedUrls = rawCode.replace(
    /https?:\/\/placekitten\.com\/[^\s"'<>]+/gi,
    FALLBACK_SVG_DATA_URI
  );
  const trimmed = sanitizedUrls.trim();
  const isFullDoc = /<!doctype\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);

  if (isFullDoc) {
    const cssChunks: string[] = [];
    const jsChunks: string[] = [];

    let working = trimmed.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_, cssBody: string) => {
      if (cssBody.trim()) cssChunks.push(cssBody.trim());
      return "";
    });

    working = working.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, (_, jsBody: string) => {
      if (jsBody.trim()) jsChunks.push(jsBody.trim());
      return "";
    });

    const bodyMatch = working.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const htmlBody = bodyMatch?.[1]
      ? bodyMatch[1].trim()
      : working
          .replace(/<!doctype[^>]*>/gi, "")
          .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "")
          .replace(/<\/?(?:html|body)[^>]*>/gi, "")
          .trim();

    return {
      html: htmlBody,
      css: cssChunks.join("\n\n"),
      js: jsChunks.join("\n\n"),
    };
  }

  return splitCodeIntoTabs(sanitizedUrls, courseSlug);
}

/**
 * Builds a strict CSP-isolated HTML document for Act 5's live `<iframe sandbox="allow-scripts">`.
 * - No `allow-same-origin` on iframe -> opaque origin, zero access to parent DOM/cookies.
 * - `connect-src 'none'; form-action 'none'` -> zero network exfiltration.
 * - Escapes `</style>` and `</script>` breakouts.
 */
export function buildVideoPreviewSrcDoc(
  rawCode: string,
  courseSlug: string,
  channelId: string
): string {
  const parts = extractDocumentParts(rawCode, courseSlug);
  const safeCss = parts.css.replace(/<\/style>/gi, "<\\/style>");
  const safeJs = parts.js.replace(/<\/script>/gi, "<\\/script>");
  const safeChannel = JSON.stringify(channelId);
  const safeFallbackUri = JSON.stringify(FALLBACK_SVG_DATA_URI);

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https: blob:; media-src data: https: blob:; connect-src 'none'; font-src data: https:; script-src 'unsafe-inline'; form-action 'none'; frame-src 'none'; object-src 'none'; base-uri 'none';"/>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 18px 20px;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: #ffffff;
    color: #0f172a;
    line-height: 1.55;
  }
  img { max-width: 100%; height: auto; border-radius: 10px; display: block; }
  figure { margin: 0; }
  figcaption { margin-top: 8px; font-size: 0.9rem; color: #475569; }
  table { border-collapse: collapse; width: 100%; font-size: 0.92rem; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; }
  input, button, select, textarea { font: inherit; }
  input:not([type="checkbox"]):not([type="radio"]) {
    padding: 7px 11px;
    border: 1.5px solid #cbd5e1;
    border-radius: 8px;
    margin-right: 6px;
  }
  button {
    padding: 8px 14px;
    border-radius: 8px;
    border: none;
    background: #0f172a;
    color: #ffffff;
    font-weight: 600;
    cursor: pointer;
  }
${safeCss}
</style>
</head>
<body>
${parts.html}
<script>
(function() {
  var CHANNEL = ${safeChannel};
  var FALLBACK_IMG = ${safeFallbackUri};
  var collected = [];

  document.querySelectorAll("img").forEach(function(img) {
    img.addEventListener("error", function() {
      if (img.src !== FALLBACK_IMG) {
        img.src = FALLBACK_IMG;
      }
    });
  });

  function fmt(v) {
    if (v === null) return "null";
    if (v === undefined) return "undefined";
    if (typeof v === "object") {
      try { return JSON.stringify(v); } catch (_) { return String(v); }
    }
    return String(v);
  }

  function emit() {
    try {
      window.parent.postMessage({
        type: "jchrimba:video-console",
        channelId: CHANNEL,
        lines: collected.slice(0, 12)
      }, "*");
    } catch (_) {}
  }

  var origLog = console.log;
  console.log = function() {
    origLog.apply(console, arguments);
    var line = Array.prototype.slice.call(arguments).map(fmt).join(" ").slice(0, 300);
    collected.push(line);
    emit();
  };

  window.onerror = function(msg) {
    collected.push("Error: " + String(msg).slice(0, 200));
    emit();
    return true;
  };
})();

try {
${safeJs}
} catch (err) {
  console.log("Error:", err && err.message ? err.message : String(err));
}
</script>
</body>
</html>`;
}

/* ── Syntax Highlighting Tokenizer for JSX & Canvas ────────────────── */

interface CodeTokenSpan {
  text: string;
  color: string;
}

function tokenizeCodeLine(line: string): CodeTokenSpan[] {
  const trimmed = line.trim();
  if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("<!--")) {
    return [{ text: line, color: "#7c8596" }];
  }

  const regex =
    /(<\/?[a-zA-Z0-9!-]+|\/>|>|"[^"]*"|'[^']*'|`[^`]*`|\b(?:const|let|function|return|if|else|for|while|typeof|true|false|null|document|console|addEventListener|querySelector|filter|forEach|map)\b|\b\d+(?:px|rem|em|vh|vw|%)?\b)/g;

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

/* ── Rhythmic Lo-Fi Chillhop & SFX Web Audio Engine ────────────────── */

interface StudioAudioRig {
  ctx: AudioContext;
  masterGain: GainNode;
  padGain: GainNode;
  dest: MediaStreamAudioDestinationNode | null;
  oscillators: OscillatorNode[];
}

const LOFI_CHORDS: Array<[number, number, number]> = [
  [220.0, 261.63, 329.63], // Am7
  [174.61, 220.0, 261.63], // Fmaj7
  [261.63, 329.63, 392.0], // Cmaj7
  [196.0, 246.94, 293.66], // G6
];

function createStudioAudioRig(): StudioAudioRig | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.9;
    masterGain.connect(ctx.destination);

    let dest: MediaStreamAudioDestinationNode | null = null;
    if (typeof ctx.createMediaStreamDestination === "function") {
      dest = ctx.createMediaStreamDestination();
      masterGain.connect(dest);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 580;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.0;
    filter.connect(padGain);
    padGain.connect(masterGain);

    const baseChord = LOFI_CHORDS[0]!;
    const oscillators: OscillatorNode[] = baseChord.map((f, idx) => {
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

function updateLoFiBeatAndChord(rig: StudioAudioRig | null, enabled: boolean, beatIdx: number) {
  if (!rig || !enabled) return;
  try {
    const now = rig.ctx.currentTime;
    const chord = LOFI_CHORDS[Math.floor(beatIdx / 4) % LOFI_CHORDS.length]!;
    rig.oscillators.forEach((osc, idx) => {
      const targetFreq = chord[idx] ?? 220;
      osc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    });

    if (beatIdx % 2 === 0) {
      const kick = rig.ctx.createOscillator();
      const kGain = rig.ctx.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(110, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      kGain.gain.setValueAtTime(0.022, now);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      kick.connect(kGain);
      kGain.connect(rig.masterGain);
      kick.start(now);
      kick.stop(now + 0.14);
    }
  } catch {
    // ignore audio scheduling errors
  }
}

function triggerWhooshChime(rig: StudioAudioRig | null, enabled: boolean) {
  if (!rig || !enabled) return;
  try {
    const now = rig.ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const osc = rig.ctx.createOscillator();
      const gain = rig.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.0001, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.026, now + i * 0.055 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.34);
      osc.connect(gain);
      gain.connect(rig.masterGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.36);
    });
  } catch {
    // ignore
  }
}

function triggerKeyTick(rig: StudioAudioRig | null, enabled: boolean) {
  if (!rig || !enabled) return;
  try {
    const now = rig.ctx.currentTime;
    const osc = rig.ctx.createOscillator();
    const gain = rig.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(820 + Math.random() * 180, now);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    osc.connect(gain);
    gain.connect(rig.masterGain);
    osc.start(now);
    osc.stop(now + 0.024);
  } catch {
    // ignore
  }
}

function triggerCelebrationArpeggio(rig: StudioAudioRig | null, enabled: boolean) {
  if (!rig || !enabled) return;
  try {
    const now = rig.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = rig.ctx.createOscillator();
      const gain = rig.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.45);
      osc.connect(gain);
      gain.connect(rig.masterGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.48);
    });
  } catch {
    // ignore
  }
}

function triggerHeroSignatureSfx(
  rig: StudioAudioRig | null,
  enabled: boolean,
  heroId: AnimeEpisodeMeta["heroId"]
) {
  if (!rig || !enabled) return;
  try {
    const now = rig.ctx.currentTime;
    if (heroId === "html-architect") {
      // Anvil Foundation Impact + Blueprint Harmonic Ping
      const punch = rig.ctx.createOscillator();
      const punchGain = rig.ctx.createGain();
      punch.type = "triangle";
      punch.frequency.setValueAtTime(140, now);
      punch.frequency.exponentialRampToValueAtTime(52, now + 0.16);
      punchGain.gain.setValueAtTime(0.038, now);
      punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      punch.connect(punchGain);
      punchGain.connect(rig.masterGain);
      punch.start(now);
      punch.stop(now + 0.22);
    } else if (heroId === "css-stylist") {
      // Crystal Prism Brush Shimmer
      [587.33, 783.99, 987.77].forEach((freq, idx) => {
        const osc = rig.ctx.createOscillator();
        const gain = rig.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.022, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.22);
        osc.connect(gain);
        gain.connect(rig.masterGain);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.24);
      });
    } else if (heroId === "js-spark") {
      // Kinetic Lightning Zap Chirp
      const zap = rig.ctx.createOscillator();
      const zapGain = rig.ctx.createGain();
      zap.type = "sawtooth";
      zap.frequency.setValueAtTime(660, now);
      zap.frequency.exponentialRampToValueAtTime(1480, now + 0.09);
      zapGain.gain.setValueAtTime(0.016, now);
      zapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      zap.connect(zapGain);
      zapGain.connect(rig.masterGain);
      zap.start(now);
      zap.stop(now + 0.14);
    } else {
      // Web Trio Tri-Force Harmonic Chord
      [392.0, 493.88, 587.33].forEach((freq) => {
        const osc = rig.ctx.createOscillator();
        const gain = rig.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.02, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        osc.connect(gain);
        gain.connect(rig.masterGain);
        osc.start(now);
        osc.stop(now + 0.28);
      });
    }
  } catch {
    // ignore
  }
}

/* ── Background WebM Export Canvas Mirror Renderer ─────────────────── */

function renderExportCanvasFrame(
  ctx: CanvasRenderingContext2D,
  storyboard: LessonVideoStoryboard,
  currentTimeSec: number,
  wallSec: number,
  isPlaying: boolean,
  visualStyle: VisualStyleMode,
  animeImg: HTMLImageElement | null
) {
  const W = 1280;
  const H = 720;
  const { scene, cue } = findSceneAndCueAtTime(storyboard, currentTimeSec);
  const { palette, animeMeta } = storyboard;

  ctx.fillStyle = "#090b10";
  ctx.fillRect(0, 0, W, H);

  const hasReadyAnimeImg =
    visualStyle === "anime" &&
    Boolean(animeImg && animeImg.complete && animeImg.naturalWidth > 0) &&
    typeof ctx.drawImage === "function";

  if (hasReadyAnimeImg && animeImg) {
    const zoom = 1.04 + Math.sin(wallSec * 0.35) * 0.03;
    const drawW = W * zoom;
    const drawH = H * zoom;
    const offsetX = -(drawW - W) * 0.5;
    const offsetY = -(drawH - H) * 0.5;
    if (typeof ctx.save === "function") ctx.save();
    ctx.globalAlpha = scene.kind === "CODE_WALKTHROUGH" ? 0.14 : 0.24;
    ctx.drawImage(animeImg, offsetX, offsetY, drawW, drawH);
    if (typeof ctx.restore === "function") ctx.restore();
    else ctx.globalAlpha = 1;
  }

  const spot = ctx.createRadialGradient(W * 0.75, H * 0.25, 20, W * 0.75, H * 0.25, 500);
  spot.addColorStop(0, palette.glowPrimary);
  spot.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#121620";
  ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = palette.primary;
  ctx.fillRect(48, 22, 16, 16);
  ctx.fillStyle = "#f4f1ea";
  ctx.font = "700 15px monospace";
  const modeTag = visualStyle === "anime" ? animeMeta.heroBadge : palette.themeBadge;
  ctx.fillText(
    `JCHRIMBA // ${modeTag} // ${storyboard.lessonNumberLabel} (${formatVideoTimecode(currentTimeSec)} / 03:00)`,
    76,
    36
  );

  ctx.fillStyle = palette.primary;
  ctx.font = "700 15px monospace";
  ctx.fillText(
    visualStyle === "anime"
      ? `⚔️ ${animeMeta.sagaArcTitle} // ${scene.chapterLabel.toUpperCase()}`
      : `${scene.emotionEmoji} ${scene.chapterLabel.toUpperCase()}`,
    68,
    114
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 38px sans-serif";
  ctx.fillText(scene.headline.slice(0, 44), 68, 164);

  if (scene.kind === "INTRO" && hasReadyAnimeImg && animeImg) {
    // Left: Signature Move & Story Beat Card
    ctx.fillStyle = "#151c2c";
    ctx.fillRect(68, 204, 590, 178);
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 204, 590, 178);
    ctx.fillStyle = palette.secondary;
    ctx.font = "700 15px monospace";
    ctx.fillText(`⚡ ${animeMeta.signatureMove.slice(0, 46)}`, 90, 240);
    ctx.fillStyle = "#f4f1ea";
    ctx.font = "600 19px sans-serif";
    ctx.fillText(animeMeta.sceneActionBeat.slice(0, 56), 90, 282);
    ctx.fillText(animeMeta.sceneActionBeat.slice(56, 112), 90, 312);

    // Right: Crisp 16:9 Anime Keyframe Monitor
    ctx.drawImage(animeImg, 684, 196, 528, 297);
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(684, 196, 528, 297);
  } else if (scene.kind === "CODE_WALKTHROUGH") {
    ctx.fillStyle = "#11151e";
    ctx.fillRect(68, 206, 1144, 398);
    ctx.font = "500 19px monospace";
    const typingProgress = clamp((currentTimeSec - scene.startSec) / 29, 0.08, 1);
    const visibleCount = Math.max(1, Math.ceil(scene.codeLines.length * typingProgress));
    scene.codeLines.slice(0, Math.min(11, visibleCount)).forEach((ln, idx) => {
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText(ln.slice(0, 82), 96, 248 + idx * 30);
    });
  } else {
    scene.bullets.slice(0, 3).forEach((b, idx) => {
      const isFocused =
        cue.visualFocus === idx || (scene.kind === "ANALOGY" && cue.visualFocus === idx + 1);
      ctx.fillStyle = isFocused ? "#1b2334" : "#151a26";
      ctx.fillRect(68, 212 + idx * 116, 1144, 92);
      ctx.strokeStyle = isFocused || isPlaying ? palette.primary : "#2d3648";
      ctx.lineWidth = isFocused ? 3 : 1.5;
      ctx.strokeRect(68, 212 + idx * 116, 1144, 92);
      ctx.fillStyle = "#f4f1ea";
      ctx.font = "600 21px sans-serif";
      ctx.fillText(b.slice(0, 76), 96, 266 + idx * 116);
    });
  }

  if (visualStyle === "anime") {
    drawProceduralMotionOnCanvas(
      ctx,
      wallSec,
      scene.kind,
      cue.visualFocus,
      palette.primary,
      palette.secondary
    );
  }

  // Synchronized Subtitle Bar on Exported WebM Frame
  ctx.fillStyle = "#0d111a";
  ctx.fillRect(68, 628, 1144, 58);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 19px sans-serif";
  ctx.fillText(cue.captionText.slice(0, 96), 92, 664);

  const pct = clamp(currentTimeSec / storyboard.totalDurationSec, 0, 1);
  ctx.fillStyle = palette.primary;
  ctx.fillRect(0, H - 8, W * pct, 8);
}

/* ── Expressive Anime Protagonist & SVG Mentor Presenter HUD ───────── */

function AiPresenterAvatar({
  persona,
  visualStyle,
  animeMeta,
  isSpeaking,
  emotionEmoji,
  pulsePhase,
  accentPrimary,
  accentSecondary,
}: {
  persona: MentorPersona;
  visualStyle: VisualStyleMode;
  animeMeta: AnimeEpisodeMeta;
  isSpeaking: boolean;
  emotionEmoji: string;
  pulsePhase: number;
  accentPrimary: string;
  accentSecondary: string;
}) {
  const gradId = useId();
  const isAlya = persona === "alya";
  const mouthHeight = isSpeaking ? 3 + Math.abs(Math.sin(pulsePhase * 5.2)) * 7 : 2;
  const headTilt = isSpeaking ? Math.sin(pulsePhase * 1.7) * 2.5 : 0;
  const isBlinking = pulsePhase % 14 > 13.2;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "14px",
        padding: "8px 18px 8px 10px",
        borderRadius: "999px",
        background: "rgba(14, 18, 27, 0.9)",
        backdropFilter: "blur(16px)",
        border: isSpeaking
          ? `1.5px solid ${accentPrimary}`
          : "1.5px solid rgba(255, 255, 255, 0.16)",
        boxShadow: isSpeaking
          ? `0 12px 32px ${accentPrimary}44`
          : "0 8px 24px rgba(0, 0, 0, 0.45)",
        transition: "border-color 280ms ease, box-shadow 280ms ease",
      }}
    >
      <div style={{ position: "relative", width: "58px", height: "58px", flexShrink: 0 }}>
        {visualStyle === "anime" ? (
          <div
            aria-hidden="true"
            style={{
              width: "58px",
              height: "58px",
              borderRadius: "999px",
              padding: "1px",
              background: `linear-gradient(135deg, ${accentPrimary} 0%, ${accentSecondary} 100%)`,
              boxShadow: isSpeaking ? `0 0 18px ${accentPrimary}88` : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <AnimatedHeroAvatarBust
              heroId={animeMeta.heroId}
              isSpeaking={isSpeaking}
              currentTime={pulsePhase}
              primaryColor={accentPrimary}
              secondaryColor={accentSecondary}
            />
          </div>
        ) : (
          <svg width="58" height="58" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={accentPrimary} />
                <stop offset="100%" stopColor={accentSecondary} />
              </linearGradient>
            </defs>
            <circle
              cx="32"
              cy="32"
              r="30"
              fill="#181d29"
              stroke={`url(#${gradId})`}
              strokeWidth="2.5"
            />
            <path d="M12 58 C14 45, 50 45, 52 58" fill={isAlya ? accentPrimary : "#2563eb"} />
            <g transform={`rotate(${headTilt} 32 30)`}>
              <path
                d="M15 30 A17 17 0 0 1 49 30"
                fill="none"
                stroke={isAlya ? "#ffb088" : "#38bdf8"}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <rect x="12" y="26" width="5" height="10" rx="2.5" fill={accentSecondary} />
              <rect x="47" y="26" width="5" height="10" rx="2.5" fill={accentSecondary} />

              {isAlya ? (
                <path
                  d="M16 32 C15 16, 49 16, 48 32 C49 42, 45 45, 43 42 L21 42 C19 45, 15 42, 16 32 Z"
                  fill="#1e1b2e"
                />
              ) : (
                <path d="M17 27 C18 14, 46 14, 47 27 Z" fill="#18181b" />
              )}

              <circle cx="32" cy="31" r="13.5" fill={isAlya ? "#fbd3bd" : "#f1c2a5"} />

              {isAlya ? (
                <path
                  d="M18 27 Q26 18 35 23 Q42 19 46 27 Q39 21 31 23 Q23 21 18 27 Z"
                  fill="#1e1b2e"
                />
              ) : (
                <path d="M19 25 Q32 17 45 25 Q38 20 20 23 Z" fill="#18181b" />
              )}

              <path
                d={isSpeaking ? "M24 25.5 Q26.5 24 29 25.5" : "M24 26.5 L29 26.5"}
                stroke="#1e1b2e"
                strokeWidth="1.6"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={isSpeaking ? "M35 25.5 Q37.5 24 40 25.5" : "M35 26.5 L40 26.5"}
                stroke="#1e1b2e"
                strokeWidth="1.6"
                fill="none"
                strokeLinecap="round"
              />

              {isBlinking ? (
                <>
                  <line
                    x1="24.5"
                    y1="29.5"
                    x2="28.5"
                    y2="29.5"
                    stroke="#18181b"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <line
                    x1="35.5"
                    y1="29.5"
                    x2="39.5"
                    y2="29.5"
                    stroke="#18181b"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  <circle cx="26.5" cy="29.5" r="2.1" fill="#18181b" />
                  <circle cx="27.2" cy="28.8" r="0.7" fill="#ffffff" />
                  <circle cx="37.5" cy="29.5" r="2.1" fill="#18181b" />
                  <circle cx="38.2" cy="28.8" r="0.7" fill="#ffffff" />
                </>
              )}

              <rect
                x="28.5"
                y="35"
                width="7"
                height={mouthHeight}
                rx="3"
                fill={isSpeaking ? "#e11d48" : "#9f4236"}
              />
            </g>
          </svg>
        )}

        <span
          style={{
            position: "absolute",
            right: "-4px",
            bottom: "-2px",
            width: "23px",
            height: "23px",
            borderRadius: "999px",
            background: "#11141c",
            border: "1px solid rgba(255,255,255,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "12px",
          }}
        >
          {emotionEmoji}
        </span>
      </div>

      <div>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            fontWeight: 800,
            letterSpacing: "0.08em",
            color: "#f4f1ea",
            marginBottom: "2px",
          }}
        >
          {visualStyle === "anime"
            ? animeMeta.heroBadge
            : isAlya
              ? "ALYA · MENTOR KREATIF"
              : "RAKA · LEAD ENGINEER"}
        </div>
        {visualStyle === "anime" && (
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9.5px",
              fontWeight: 700,
              color: "#94a3b8",
              letterSpacing: "0.06em",
              marginBottom: "3px",
            }}
          >
            {isAlya ? "SUARA: ALYA" : "SUARA: RAKA"}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "flex-end", gap: "3px", height: "14px" }}>
          {Array.from({ length: 12 }).map((_, idx) => {
            const h = isSpeaking
              ? 4 + Math.abs(Math.sin(pulsePhase * 3.8 + idx * 0.65)) * 10
              : 3;
            return (
              <span
                key={idx}
                style={{
                  width: "4px",
                  height: `${Math.round(h)}px`,
                  borderRadius: "2px",
                  background: idx % 2 === 0 ? accentPrimary : accentSecondary,
                  display: "inline-block",
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── Main Interactive Cinema Component ─────────────────────────────── */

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
  quizQuestion,
  nextLessonHref,
  nextLessonTitle,
  exerciseHref,
}: LessonAiVideoPlayerProps) {
  const videoChannelId = useId();

  const storyboard = useMemo(
    () =>
      buildLessonVideoStoryboard({
        lessonSlug,
        lessonTitle,
        objective,
        markdownContent,
        codeExample,
        courseSlug,
        courseTitle,
        moduleTitle,
        lessonIndex,
        quizQuestion,
      }),
    [
      lessonSlug,
      lessonTitle,
      objective,
      markdownContent,
      codeExample,
      courseSlug,
      courseTitle,
      moduleTitle,
      lessonIndex,
      quizQuestion,
    ]
  );

  const { palette, animeMeta } = storyboard;

  const [activeTab, setActiveTab] = useState<"ai" | "youtube">(youtubeId ? "youtube" : "ai");
  const [visualStyle, setVisualStyle] = useState<VisualStyleMode>("anime");
  const [persona, setPersona] = useState<MentorPersona>("alya");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekRevision, setSeekRevision] = useState(0);
  const [pulseTick, setPulseTick] = useState(0);
  const [ambientSec, setAmbientSec] = useState(0);
  const [stageScale, setStageScale] = useState(1);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1 | 1.25 | 1.5>(1);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [clarityBoost, setClarityBoost] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);
  const [spokenFraction, setSpokenFraction] = useState<number | null>(null);
  const [isRecordingWebm, setIsRecordingWebm] = useState(false);

  // Scrimba-style Interactive In-Video Code Editing & In-Video Quiz States
  const [isInteractiveCodeMode, setIsInteractiveCodeMode] = useState(false);
  const [customVideoCode, setCustomVideoCode] = useState(storyboard.defaultEditableCode);
  const [runtimeConsoleLines, setRuntimeConsoleLines] = useState<string[] | null>(null);
  const [focusedAnatomyIdx, setFocusedAnatomyIdx] = useState<number | null>(null);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animeImgRef = useRef<HTMLImageElement | null>(null);
  const timeRef = useRef(0);
  const speechActiveRef = useRef(false);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechStartedAtMsRef = useRef(0);
  const lastSpokenCueKeyRef = useRef<string | null>(null);
  const lastChimeSceneIdxRef = useRef<number>(-1);
  const lastBeatIdxRef = useRef<number>(-1);
  const lastKeyTickMsRef = useRef(0);
  const audioRigRef = useRef<StudioAudioRig | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const {
    scene: activeScene,
    sceneIndex,
    cue: activeCue,
    cueProgress,
  } = useMemo(
    () => findSceneAndCueAtTime(storyboard, currentTime),
    [storyboard, currentTime]
  );

  const sceneCueOrdinal = useMemo(() => {
    const idx = activeScene.cues.findIndex((c) => c.id === activeCue.id);
    return `${Math.max(1, idx + 1)}/${activeScene.cues.length}`;
  }, [activeScene.cues, activeCue.id]);

  const livePreviewMockup = useMemo(
    () =>
      isInteractiveCodeMode
        ? extractPreviewMockup(customVideoCode, courseSlug, lessonTitle)
        : storyboard.previewMockup,
    [isInteractiveCodeMode, customVideoCode, courseSlug, lessonTitle, storyboard.previewMockup]
  );

  const activePreviewCode = isInteractiveCodeMode
    ? customVideoCode
    : storyboard.defaultEditableCode;

  const previewSrcDoc = useMemo(
    () => buildVideoPreviewSrcDoc(activePreviewCode, courseSlug, videoChannelId),
    [activePreviewCode, courseSlug, videoChannelId]
  );

  // Warm up browser Indonesian TTS voice catalog & preload anime keyframe art for .webm canvas export
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.getVoices?.();
        // Silent primer: unlocks audio context, prevents first-cue silence on Chrome/Edge
        try {
          const primer = new SpeechSynthesisUtterance("\u200b");
          primer.volume = 0;
          primer.rate = 1;
          window.speechSynthesis.speak(primer);
        } catch { /* ignore primer error */ }
      } catch {
        // ignore
      }
    }
    try {
      const img = new window.Image();
      img.decoding = "async";
      img.src = animeMeta.heroArtworkUrl;
      animeImgRef.current = img;
    } catch {
      // ignore in headless test environments
    }
  }, [animeMeta.heroArtworkUrl]);

  // Listen for sandboxed iframe console outputs during Live Coding
  useEffect(() => {
    if (activeScene.kind !== "CODE_WALKTHROUGH") return;

    const handleMessage = (ev: MessageEvent) => {
      const payload = ev.data as unknown;
      if (!payload || typeof payload !== "object") return;
      const rec = payload as Record<string, unknown>;
      if (rec.type !== "jchrimba:video-console" || rec.channelId !== videoChannelId) {
        return;
      }
      if (!Array.isArray(rec.lines)) return;
      const safeLines = rec.lines
        .filter((item): item is string => typeof item === "string")
        .slice(0, 10)
        .map((s) => s.slice(0, 260));
      if (safeLines.length > 0) {
        setRuntimeConsoleLines(safeLines);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [activeScene.kind, videoChannelId]);

  // Responsive 1280x720 Cinema Scaling via ResizeObserver
  useEffect(() => {
    const el = stageViewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setStageScale(w / 1280);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab]);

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
    activeUtteranceRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech cancel errors
      }
    }
    lastSpokenCueKeyRef.current = null;
  }, []);

  const stopSpeech = useCallback(() => {
    cancelBrowserSpeech();
    setIsVoiceSpeaking(false);
    setSpokenFraction(null);
  }, [cancelBrowserSpeech]);

  /**
   * Cue-locked Indonesian TTS speaker (Vocal Clarity Boost & Natural Articulation):
   * - Slices to the exact word offset if resumed/scrubbed mid-cue (zero audio lag or repetition!)
   * - Calibrates speech rate naturally (0.94x - 1.05x) so syllables are crisp, distinct, and easy to understand
   * - Prioritizes Natural / Neural Indonesian AI voices with dynamic background music ducking
   */
  const speakCueNarration = useCallback(
    (cue: VideoNarrationCue, speechKey: string, atTimeSec: number) => {
      if (
        !voiceEnabled ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        typeof SpeechSynthesisUtterance === "undefined"
      ) {
        speechActiveRef.current = false;
        activeUtteranceRef.current = null;
        return;
      }

      try {
        window.speechSynthesis.cancel();
        lastSpokenCueKeyRef.current = speechKey;

        const elapsedInCue = clamp(atTimeSec - cue.startSec, 0, cue.durationSec);
        const cueFrac = elapsedInCue / Math.max(0.1, cue.durationSec);

        // If scrubbed right to the tail breathing pause of a cue, wait cleanly for the next cue
        if (cueFrac >= 0.84) {
          speechActiveRef.current = false;
          activeUtteranceRef.current = null;
          return;
        }

        const allWords = cue.spokenText.split(/\s+/).filter(Boolean);
        if (allWords.length === 0) {
          speechActiveRef.current = false;
          activeUtteranceRef.current = null;
          return;
        }

        const startWordIdx =
          cueFrac >= 0.16
            ? Math.min(allWords.length - 1, Math.floor(cueFrac * allWords.length))
            : 0;
        const startFrac = startWordIdx / allWords.length;
        const textToSpeak =
          startWordIdx > 0 ? allWords.slice(startWordIdx).join(" ") : cue.spokenText;
        const wordsRemaining = Math.max(1, allWords.length - startWordIdx);

        const remainingSlotSec = Math.max(1.2, (cue.endSec - atTimeSec) / playbackRate);
        const targetSpeakWindow = Math.max(0.95, remainingSlotSec - 0.45);
        const estNaturalSec = Math.max(wordsRemaining / 2.1, textToSpeak.length / 13.8);

        // Calibrate rate in the golden educational comprehension window (0.94 - 1.05x)
        const calibratedBaseRate = clamp(estNaturalSec / Math.max(1.5, targetSpeakWindow), 0.94, 1.05);
        const finalRate = clamp(calibratedBaseRate * playbackRate, 0.90, 1.22);

        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = "id-ID";
        utterance.rate = finalRate;
        try {
          utterance.volume = 1.0;
        } catch {
          // ignore volume assignment in test stubs
        }
        utterance.pitch =
          persona === "alya"
            ? clarityBoost ? 1.03 : 1.0
            : clarityBoost ? 0.97 : 0.94;

        const voices = window.speechSynthesis.getVoices?.() ?? [];
        const idVoices = voices.filter((v) => {
          const l = (v.lang || "").toLowerCase();
          const n = (v.name || "").toLowerCase();
          return l.startsWith("id") || l.includes("indonesia") || n.includes("indonesia");
        });

        // Prioritize Azure / Microsoft Natural Neural voices or Google Natural voices
        const naturalVoices = idVoices.filter((v) =>
          /natural|neural|online|google/i.test(v.name)
        );

        let preferred: SpeechSynthesisVoice | undefined;
        if (persona === "alya") {
          preferred =
            naturalVoices.find((v) => /gadis|female|wanita/i.test(v.name)) ??
            naturalVoices.find((v) => /natural|google/i.test(v.name)) ??
            idVoices.find((v) => /gadis|female|wanita/i.test(v.name)) ??
            naturalVoices[0] ??
            idVoices[0];
        } else {
          preferred =
            naturalVoices.find((v) => /ardi|male|pria/i.test(v.name)) ??
            naturalVoices.find((v) => /natural|google/i.test(v.name)) ??
            idVoices.find((v) => /ardi|male|pria/i.test(v.name)) ??
            naturalVoices[0] ??
            idVoices[0];
        }

        // Fallback: If no Indonesian voice is installed on OS, use Malay (ms-MY) with identical phonetics
        if (!preferred) {
          const msVoices = voices.filter((v) => (v.lang || "").toLowerCase().startsWith("ms"));
          preferred = msVoices[0];
        }

        if (preferred) {
          utterance.voice = preferred;
        }

        // Pin utterance reference to prevent Chromium garbage-collector voice cutoffs
        activeUtteranceRef.current = utterance;

        utterance.onstart = () => {
          speechActiveRef.current = true;
          speechStartedAtMsRef.current = performance.now();
          setIsVoiceSpeaking(true);
          setSpokenFraction(startFrac);
        };
        utterance.onboundary = (ev) => {
          if (typeof ev.charIndex === "number") {
            const subFrac = clamp(ev.charIndex / Math.max(1, textToSpeak.length), 0, 1);
            setSpokenFraction(startFrac + subFrac * (1 - startFrac));
          }
        };
        utterance.onend = () => {
          activeUtteranceRef.current = null;
          speechActiveRef.current = false;
          setIsVoiceSpeaking(false);
          setSpokenFraction(1);
        };
        utterance.onerror = () => {
          activeUtteranceRef.current = null;
          speechActiveRef.current = false;
          setIsVoiceSpeaking(false);
        };

        speechActiveRef.current = true;
        speechStartedAtMsRef.current = performance.now();
        window.speechSynthesis.speak(utterance);
      } catch {
        speechActiveRef.current = false;
        activeUtteranceRef.current = null;
      }
    },
    [voiceEnabled, playbackRate, persona, clarityBoost]
  );

  // SpeechSynthesis 15-second Chromium stall guard
  // Some browsers silently pause SpeechSynthesis after ~14s mid-utterance
  useEffect(() => {
    if (!isPlaying || !voiceEnabled || activeTab !== "ai") return;
    const id = setInterval(() => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          if (window.speechSynthesis.speaking || window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch { /* ignore */ }
      }
    }, 10_000);
    return () => clearInterval(id);
  }, [isPlaying, voiceEnabled, activeTab]);

  // Dynamic Audio Ducking: lowers background Lo-Fi chord pad when AI voice is active so speech is loud & crystal-clear
  useEffect(() => {
    const rig = audioRigRef.current;
    if (!rig) return;
    try {
      const now = rig.ctx.currentTime;
      // When voice is speaking: duck to 0.004 (~80% reduction) so narration has zero acoustic competition
      // When voice pauses: smoothly return to 0.022 for a rich, warm lo-fi ambience
      const activeGain = isVoiceSpeaking
        ? clarityBoost ? 0.003 : 0.005
        : voiceEnabled ? 0.014 : 0.024;
      const targetGain = isPlaying && musicEnabled && activeTab === "ai" ? activeGain : 0.0;
      rig.padGain.gain.setTargetAtTime(targetGain, now, 0.12);
    } catch {
      // ignore
    }
  }, [isPlaying, musicEnabled, voiceEnabled, isVoiceSpeaking, clarityBoost, activeTab]);

  // Keep export <canvas> synced when paused/scrubbed
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        renderExportCanvasFrame(
          ctx,
          storyboard,
          currentTime,
          currentTime,
          false,
          visualStyle,
          animeImgRef.current
        );
      }
    } catch {
      // ignore
    }
  }, [storyboard, currentTime, isPlaying, visualStyle]);

  // Smooth 180-Second Cue-Locked Cinema Playback Loop + Lo-Fi Beat Scheduler
  useEffect(() => {
    if (!isPlaying || activeTab !== "ai") return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastUiSyncTs = lastTs;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000) * playbackRate;
      lastTs = now;
      const wallSec = now / 1000;

      const curInfo = findSceneAndCueAtTime(storyboard, timeRef.current);
      const cueSpeechElapsedSec = (now - speechStartedAtMsRef.current) / 1000;

      // Micro-hold at cue boundary (max +1.2s) if OS TTS is finishing its final syllable
      const shouldHoldAtCueEnd =
        voiceEnabled &&
        speechActiveRef.current &&
        cueSpeechElapsedSec < curInfo.cue.durationSec + 1.2 &&
        timeRef.current + dt >= curInfo.cue.endSec - 0.04;

      const nextTime = shouldHoldAtCueEnd
        ? Math.max(timeRef.current, curInfo.cue.endSec - 0.04)
        : timeRef.current + dt;

      if (nextTime >= storyboard.totalDurationSec) {
        timeRef.current = storyboard.totalDurationSec;
        setCurrentTime(storyboard.totalDurationSec);
        setIsPlaying(false);
        setIsVoiceSpeaking(false);
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        }
        return;
      }

      timeRef.current = nextTime;
      const nextInfo = findSceneAndCueAtTime(storyboard, nextTime);

      const beatIdx = Math.floor(wallSec / 0.73);
      if (beatIdx !== lastBeatIdxRef.current) {
        lastBeatIdxRef.current = beatIdx;
        updateLoFiBeatAndChord(audioRigRef.current, musicEnabled, beatIdx);
      }

      if (nextInfo.sceneIndex !== lastChimeSceneIdxRef.current) {
        lastChimeSceneIdxRef.current = nextInfo.sceneIndex;
        triggerWhooshChime(audioRigRef.current, musicEnabled);
        if (visualStyle === "anime") {
          triggerHeroSignatureSfx(audioRigRef.current, musicEnabled, storyboard.animeMeta.heroId);
        }
      }

      // Play subtle keyboard ticks ONLY while code characters are actively typing (cues 0..2 of Act 5)
      if (
        nextInfo.scene.kind === "CODE_WALKTHROUGH" &&
        nextInfo.cue.visualFocus < 3 &&
        now - lastKeyTickMsRef.current > 105
      ) {
        lastKeyTickMsRef.current = now;
        triggerKeyTick(audioRigRef.current, musicEnabled);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        try {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            renderExportCanvasFrame(
              ctx,
              storyboard,
              nextTime,
              wallSec,
              true,
              visualStyle,
              animeImgRef.current
            );
          }
        } catch {
          // ignore
        }
      }

      if (
        now - lastUiSyncTs >= 50 ||
        nextInfo.sceneIndex !== curInfo.sceneIndex ||
        nextInfo.cue.id !== curInfo.cue.id
      ) {
        lastUiSyncTs = now;
        setCurrentTime(nextTime);
        setPulseTick(wallSec);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, activeTab, playbackRate, storyboard, voiceEnabled, musicEnabled, visualStyle]);

  // Ambient idle motion clock when paused so Anime Hero & Rumah Perumpamaan stay alive (never frozen!)
  useEffect(() => {
    if (isPlaying || activeTab !== "ai" || typeof window === "undefined") return;

    let idleRaf = 0;
    const startTs = performance.now();
    let lastTs = startTs;

    const idleTick = (now: number) => {
      if (now - lastTs >= 65) {
        lastTs = now;
        setAmbientSec((now - startTs) / 1000);
      }
      idleRaf = window.requestAnimationFrame(idleTick);
    };

    idleRaf = window.requestAnimationFrame(idleTick);
    return () => window.cancelAnimationFrame(idleRaf);
  }, [isPlaying, activeTab]);

  const motionClock = isPlaying ? currentTime + pulseTick * 0.18 : ambientSec;

  // Synchronize Indonesian AI voiceover tightly with active cue, seek offset, speed & persona
  useEffect(() => {
    if (!isPlaying || !voiceEnabled || activeTab !== "ai") {
      cancelBrowserSpeech();
      return;
    }

    const speechKey = `${lessonSlug}:${persona}:${playbackRate}:${seekRevision}:${activeCue.id}`;
    if (lastSpokenCueKeyRef.current !== speechKey) {
      speakCueNarration(activeCue, speechKey, timeRef.current);
    }
  }, [
    isPlaying,
    voiceEnabled,
    activeTab,
    lessonSlug,
    persona,
    playbackRate,
    seekRevision,
    activeCue,
    speakCueNarration,
    cancelBrowserSpeech,
  ]);

  // Cleanup on unmount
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

    setIsInteractiveCodeMode(false);
    ensureAudioRig();
    if (timeRef.current >= storyboard.totalDurationSec) {
      timeRef.current = 0;
      setCurrentTime(0);
      lastChimeSceneIdxRef.current = -1;
    }
    setSpokenFraction(null);
    setSeekRevision((n) => n + 1);
    setIsPlaying(true);
  };

  const handleSeek = (nextSec: number) => {
    const clamped = clamp(nextSec, 0, storyboard.totalDurationSec);
    setIsInteractiveCodeMode(false);
    setFocusedAnatomyIdx(null);
    stopSpeech();
    timeRef.current = clamped;
    setCurrentTime(clamped);
    setSeekRevision((n) => n + 1);
  };

  const handleCycleSpeed = () => {
    stopSpeech();
    setPlaybackRate((prev) => (prev === 0.75 ? 1 : prev === 1 ? 1.25 : prev === 1.25 ? 1.5 : 0.75));
    setSeekRevision((n) => n + 1);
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
      stopSpeech();
      timeRef.current = 0;
      setCurrentTime(0);
      lastChimeSceneIdxRef.current = -1;
      setSeekRevision((n) => n + 1);
      setIsRecordingWebm(true);
      recorder.start();
      setIsPlaying(true);
    } catch {
      setIsRecordingWebm(false);
    }
  };

  // Karaoke word highlight locked to activeCue.captionText
  const captionWords = useMemo(
    () => activeCue.captionText.split(/\s+/).filter(Boolean),
    [activeCue.captionText]
  );

  const highlightedWordIdx = useMemo(() => {
    if (!isPlaying || captionWords.length === 0) return -1;
    const effectiveFrac =
      spokenFraction !== null ? spokenFraction : clamp(cueProgress * 1.12, 0, 0.999);
    return Math.min(captionWords.length - 1, Math.floor(effectiveFrac * captionWords.length));
  }, [isPlaying, captionWords, spokenFraction, cueProgress]);

  // Typewriter budget locked to Cues 0..2 (first 29s of Act 5) -> 100% complete during Cue 3!
  const codeWalkthroughTyping = useMemo(() => {
    if (activeScene.kind !== "CODE_WALKTHROUGH") {
      return { visibleLines: [], activeLineIdx: 0, activeExplain: "", scrollOffsetPx: 0 };
    }
    const fullText = activeScene.codeLines.join("\n");
    const totalChars = Math.max(1, fullText.length);
    const typingWindowProgress = clamp((currentTime - activeScene.startSec) / 29, 0.08, 1);
    const budget = isInteractiveCodeMode
      ? totalChars
      : Math.min(totalChars, Math.floor(totalChars * typingWindowProgress));

    let rem = budget;
    let activeIdx = 0;
    const visibleLines: Array<{ text: string; visible: boolean; explanation: string }> = [];

    for (let idx = 0; idx < activeScene.annotatedLines.length; idx++) {
      const item = activeScene.annotatedLines[idx]!;
      if (rem <= 0 && idx > 0) {
        visibleLines.push({ text: "", visible: false, explanation: item.explanation });
      } else {
        const slice = item.text.slice(0, Math.max(0, rem));
        activeIdx = idx;
        rem -= item.text.length + 1;
        visibleLines.push({ text: slice, visible: true, explanation: item.explanation });
      }
    }

    const activeExplain =
      activeCue.visualFocus === 3
        ? "Kode selesai diketik! Amati hasil pratinjau live di sebelah kanan atau klik Edit Kode di Video."
        : activeScene.annotatedLines[activeIdx]?.explanation ??
          "Mengetik struktur kode baris demi baris...";
    const scrollOffsetPx = Math.max(0, activeIdx - 10) * 26;

    return { visibleLines, activeLineIdx: activeIdx, activeExplain, scrollOffsetPx };
  }, [activeScene, currentTime, isInteractiveCodeMode, activeCue.visualFocus]);

  const displayedConsoleLines = useMemo(() => {
    const baseLines =
      runtimeConsoleLines && runtimeConsoleLines.length > 0
        ? runtimeConsoleLines
        : livePreviewMockup.consoleOutputs;

    if (isInteractiveCodeMode || activeCue.visualFocus === 3) {
      return baseLines;
    }
    const typingWindowProgress = clamp((currentTime - activeScene.startSec) / 29, 0.25, 1);
    const count = Math.max(1, Math.ceil(baseLines.length * typingWindowProgress));
    return baseLines.slice(0, count);
  }, [
    runtimeConsoleLines,
    livePreviewMockup.consoleOutputs,
    isInteractiveCodeMode,
    activeCue.visualFocus,
    currentTime,
    activeScene.startSec,
  ]);

  const avatarIsSpeaking =
    isPlaying &&
    voiceEnabled &&
    (isVoiceSpeaking ||
      (typeof window !== "undefined" && !("speechSynthesis" in window) && cueProgress < 0.86));

  const isEnded = currentTime >= storyboard.totalDurationSec && !isPlaying;
  const overallPct = clamp((currentTime / storyboard.totalDurationSec) * 100, 0, 100);

  const handleInteractSfx = useCallback(() => {
    const rig = ensureAudioRig();
    triggerHeroSignatureSfx(rig, musicEnabled, animeMeta.heroId);
  }, [ensureAudioRig, musicEnabled, animeMeta.heroId]);

  const handleSendCodeToPlayground = useCallback(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("jchrimba:open-lesson-playground", {
        detail: { code: activePreviewCode },
      })
    );
  }, [activePreviewCode]);

  const handlePlayerKeyDown = (ev: React.KeyboardEvent<HTMLElement>) => {
    if (activeTab !== "ai") return;
    const tag = (ev.target as HTMLElement | null)?.tagName?.toLowerCase();
    if (tag === "textarea" || tag === "input") return;

    if (ev.key === " " || ev.key.toLowerCase() === "k") {
      ev.preventDefault();
      handleTogglePlay();
    } else if (ev.key === "ArrowLeft" || ev.key.toLowerCase() === "j") {
      ev.preventDefault();
      handleSeek(currentTime - 5);
    } else if (ev.key === "ArrowRight" || ev.key.toLowerCase() === "l") {
      ev.preventDefault();
      handleSeek(currentTime + 5);
    } else if (ev.key.toLowerCase() === "m") {
      ev.preventDefault();
      const next = !voiceEnabled;
      setVoiceEnabled(next);
      if (!next) stopSpeech();
      else setSeekRevision((n) => n + 1);
    }
  };

  return (
    <section
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handlePlayerKeyDown}
      aria-label={`Video Penjelasan AI: ${lessonTitle}`}
      className="card"
      style={{
        padding: 0,
        margin: "1.65rem 0 2rem",
        overflow: "hidden",
        border: `1px solid ${palette.primary}44`,
        background: "#090b10",
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.44)",
        transition: "border-color 400ms ease",
      }}
    >
      {/* Hidden synchronized HD Canvas for 1-Click .webm Video Recording */}
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        aria-hidden="true"
        style={{ position: "fixed", left: "-9999px", top: "-9999px", pointerEvents: "none" }}
      />

      {/* Top Cinema Control Ribbon with Discipline Theme Badge */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          flexWrap: "wrap",
          padding: "0.7rem 1rem",
          borderBottom: "1px solid #222836",
          background: "linear-gradient(90deg, #10131c 0%, #151925 100%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <span
            style={{
              width: "9px",
              height: "9px",
              borderRadius: "999px",
              background: isPlaying ? "#10b981" : palette.primary,
              boxShadow: isPlaying ? "0 0 12px #10b981" : `0 0 8px ${palette.primary}`,
              display: "inline-block",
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
            JCHRIMBA INTERACTIVE CINEMA // {storyboard.lessonNumberLabel} · 03:00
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

        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
          {activeTab === "ai" && (
            <button
              type="button"
              onClick={() => setVisualStyle((m) => (m === "anime" ? "studio" : "anime"))}
              className={`sandbox-action-btn${visualStyle === "anime" ? " active" : ""}`}
              style={{ fontSize: "0.7rem", padding: "0.24rem 0.6rem" }}
              title="Alihkan gaya visual antara Mode Anime The Web Trio dan Mode Studio Klasik"
            >
              {visualStyle === "anime" ? "⚔️ Mode: Anime Web Trio" : "🎓 Mode: Studio Klasik"}
            </button>
          )}

          {activeTab === "ai" && (
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setPersona((p) => (p === "alya" ? "raka" : "alya"));
                setSeekRevision((n) => n + 1);
              }}
              className="sandbox-action-btn"
              style={{ fontSize: "0.7rem", padding: "0.24rem 0.6rem" }}
              title="Ganti karakter presenter & warna suara AI"
            >
              {persona === "alya" ? "👩 Mentor: Alya" : "👨 Mentor: Raka"}
            </button>
          )}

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
              title="Rekam animasi episode 03:00 beserta musik Lo-Fi sebagai berkas .webm"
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
          {/* ── 16:9 RETINA INTERACTIVE MOTION-GRAPHICS VIEWPORT ── */}
          <div
            ref={stageViewportRef}
            onClick={() => {
              if (!isInteractiveCodeMode) handleTogglePlay();
            }}
            style={{
              position: "relative",
              width: "100%",
              aspectRatio: "16 / 9",
              overflow: "hidden",
              background: "#080a0f",
              cursor: isInteractiveCodeMode ? "default" : "pointer",
              userSelect: isInteractiveCodeMode ? "text" : "none",
            }}
          >
            {/* Virtual 1280x720 Cinema Stage Scaled Smoothly to Any Screen */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "1280px",
                height: "720px",
                transform: `scale(${stageScale})`,
                transformOrigin: "top left",
                overflow: "hidden",
                background: `radial-gradient(circle at 82% 18%, ${palette.glowPrimary} 0%, transparent 46%), radial-gradient(circle at 16% 84%, ${palette.glowSecondary} 0%, transparent 48%), radial-gradient(circle at 50% 50%, #101420 0%, #080a0f 100%)`,
                transition: "background 520ms cubic-bezier(0.22, 1, 0.36, 1)",
                color: "#f4f1ea",
                fontFamily: "var(--font-sans, sans-serif)",
              }}
            >
              {/* Full-Stage Dynamic Shonen Anime Keyframe Backdrop (Anime Saga Mode) */}
              {visualStyle === "anime" && (
                <>
                  <div
                    aria-hidden="true"
                    className="jch-anime-kenburns"
                    style={{
                      position: "absolute",
                      inset: "-24px",
                      backgroundImage: `url('${animeMeta.heroArtworkUrl}')`,
                      backgroundSize: "cover",
                      backgroundPosition:
                        sceneIndex % 2 === 0 ? "center 28%" : "center 42%",
                      opacity: activeScene.kind === "CODE_WALKTHROUGH" ? 0.14 : 0.24,
                      filter: "saturate(1.18) contrast(1.06)",
                      pointerEvents: "none",
                      transition: "opacity 420ms ease, background-position 800ms ease",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="jch-anime-speedlines"
                    style={{
                      position: "absolute",
                      inset: 0,
                      opacity: activeScene.kind === "CODE_WALKTHROUGH" ? 0.22 : 0.45,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(90deg, rgba(8,10,16,0.88) 0%, rgba(8,10,16,0.64) 52%, rgba(8,10,16,0.82) 100%)",
                      pointerEvents: "none",
                    }}
                  />
                </>
              )}

              {/* Subtle Animated Blueprint Perspective Grid */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: "-48px",
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
                  backgroundSize: "48px 48px",
                  transform: `translate(${(motionClock * 14) % 48}px, ${(motionClock * 8) % 48}px)`,
                  pointerEvents: "none",
                }}
              />

              {/* Cinematic Diagonal Light-Sweep Curtain on Every Scene Transition */}
              <div
                key={`curtain-${activeScene.id}`}
                aria-hidden="true"
                className="jch-cinema-curtain"
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  width: "38%",
                  zIndex: 5,
                  pointerEvents: "none",
                  background: `linear-gradient(90deg, transparent 0%, ${palette.glowPrimary} 48%, rgba(255,255,255,0.09) 55%, transparent 100%)`,
                }}
              />

              {/* Top Cinema HUD Bar: Chapter Pills + Lip-Synced AI Mentor */}
              <div
                style={{
                  position: "relative",
                  zIndex: 4,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "20px 48px 0",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {storyboard.scenes.map((sc, idx) => {
                    const isAct = idx === sceneIndex;
                    const isDone = idx < sceneIndex;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSeek(sc.startSec);
                        }}
                        style={{
                          padding: "7px 14px",
                          borderRadius: "999px",
                          border: isAct
                            ? `1.5px solid ${palette.primary}`
                            : isDone
                              ? "1px solid rgba(16, 185, 129, 0.5)"
                              : "1px solid rgba(255,255,255,0.1)",
                          background: isAct
                            ? palette.surfaceTint
                            : isDone
                              ? "rgba(16, 185, 129, 0.14)"
                              : "rgba(17, 20, 28, 0.72)",
                          color: isAct ? "#ffffff" : isDone ? "#6ee7b7" : "#8b95a5",
                          fontFamily: "var(--font-mono)",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                          transition: "all 220ms ease",
                        }}
                      >
                        {sc.emotionEmoji} {sc.chapterLabel}
                      </button>
                    );
                  })}
                </div>

                <AiPresenterAvatar
                  persona={persona}
                  visualStyle={visualStyle}
                  animeMeta={animeMeta}
                  isSpeaking={avatarIsSpeaking}
                  emotionEmoji={activeScene.emotionEmoji}
                  pulsePhase={motionClock}
                  accentPrimary={palette.primary}
                  accentSecondary={palette.secondary}
                />
              </div>

              {/* ── SCENE STAGE BODY (6 CINEMATIC ACTS LOCKED TO CUE FOCUS) ── */}
              <div
                key={activeScene.id}
                className="jch-cinema-scene-enter"
                style={{
                  position: "relative",
                  zIndex: 3,
                  padding: "16px 48px 18px",
                  height: "610px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                {/* ACT 1: ANIME ACTION SCENE MONITOR + CURIOSITY HOOK & BEFORE-VS-AFTER */}
                {activeScene.kind === "INTRO" && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.04fr 0.96fr",
                      gap: "30px",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          flexWrap: "wrap",
                          marginBottom: "12px",
                        }}
                      >
                        {visualStyle === "anime" && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "5px 12px",
                              borderRadius: "999px",
                              background: "rgba(15, 23, 42, 0.88)",
                              border: `1px solid ${palette.secondary}88`,
                              color: "#bae6fd",
                              fontFamily: "var(--font-mono)",
                              fontSize: "11.5px",
                              fontWeight: 800,
                              letterSpacing: "0.06em",
                            }}
                          >
                            ⚔️ {animeMeta.sagaArcTitle}
                          </span>
                        )}
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "5px 13px",
                            borderRadius: "999px",
                            background: palette.surfaceTint,
                            border: `1px solid ${palette.primary}88`,
                            color: "#f8fafc",
                            fontFamily: "var(--font-mono)",
                            fontSize: "12px",
                            fontWeight: 800,
                            letterSpacing: "0.07em",
                          }}
                        >
                          🔥 {storyboard.hookComparison.hookBadge}
                        </span>
                      </div>

                      <h2
                        style={{
                          fontSize: visualStyle === "anime" ? "44px" : "50px",
                          fontWeight: 900,
                          lineHeight: 1.08,
                          letterSpacing: "-0.02em",
                          margin: "0 0 12px",
                          background: `linear-gradient(135deg, #ffffff 0%, #f1f5f9 55%, ${palette.primary} 100%)`,
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                        }}
                      >
                        {activeScene.headline}
                      </h2>

                      <p
                        style={{
                          fontSize: visualStyle === "anime" ? "18.5px" : "21px",
                          lineHeight: 1.46,
                          color: activeCue.visualFocus === 0 ? "#ffffff" : "#cbd5e1",
                          margin: "0 0 14px",
                          fontWeight: 500,
                          padding: "10px 14px",
                          borderRadius: "14px",
                          background:
                            activeCue.visualFocus === 0
                              ? "rgba(255, 255, 255, 0.07)"
                              : "rgba(15, 19, 29, 0.45)",
                          border:
                            activeCue.visualFocus === 0
                              ? `1.5px solid ${palette.primary}88`
                              : "1px solid rgba(255,255,255,0.06)",
                          transition: "all 280ms ease",
                        }}
                      >
                        “{storyboard.hookComparison.hookQuestion}”
                      </p>

                      {visualStyle === "anime" && (
                        <div
                          className="jch-cinema-card-stagger"
                          style={{
                            padding: "12px 16px",
                            borderRadius: "16px",
                            background: "rgba(16, 22, 35, 0.9)",
                            border: `1.5px solid ${palette.secondary}66`,
                            marginBottom: "14px",
                          }}
                        >
                          <div
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "11.5px",
                              fontWeight: 800,
                              color: palette.secondary,
                              letterSpacing: "0.06em",
                              marginBottom: "4px",
                            }}
                          >
                            ⚡ JURUS MATERI // {animeMeta.signatureMove}
                          </div>
                          <div
                            style={{
                              fontSize: "14.5px",
                              lineHeight: 1.45,
                              color: "#e2e8f0",
                            }}
                          >
                            {animeMeta.sceneActionBeat}
                          </div>
                        </div>
                      )}

                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {storyboard.floatingTokens.slice(0, 4).map((tok, idx) => (
                          <span
                            key={tok}
                            className="jch-cinema-float"
                            style={{
                              animationDelay: `${idx * 320}ms`,
                              padding: "6px 12px",
                              borderRadius: "10px",
                              background: "rgba(56, 189, 248, 0.12)",
                              border: `1px solid ${palette.secondary}66`,
                              color: "#bae6fd",
                              fontFamily: "var(--font-mono)",
                              fontSize: "14px",
                              fontWeight: 700,
                            }}
                          >
                            {tok}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Right: Live 60fps Articulated Anime Hero + Moving "Rumah Web" Stage */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {visualStyle === "anime" && (
                        <LivingAnimeIntroMonitor
                          animeMeta={animeMeta}
                          palette={palette}
                          currentTime={motionClock}
                          visualFocus={activeCue.visualFocus}
                          lessonNumberLabel={storyboard.lessonNumberLabel}
                          afterPill={storyboard.hookComparison.afterPill}
                        />
                      )}

                      <div
                        className="jch-cinema-card-stagger"
                        style={{
                          animationDelay: "60ms",
                          padding: visualStyle === "anime" ? "13px 18px" : "18px 22px",
                          borderRadius: "16px",
                          background:
                            activeCue.visualFocus === 1
                              ? "rgba(52, 22, 28, 0.94)"
                              : "rgba(35, 20, 24, 0.82)",
                          border:
                            activeCue.visualFocus === 1
                              ? "2px solid #f87171"
                              : "1px dashed rgba(239, 68, 68, 0.5)",
                          boxShadow:
                            activeCue.visualFocus === 1
                              ? "0 16px 36px rgba(239, 68, 68, 0.24)"
                              : "none",
                          opacity: activeCue.visualFocus === 2 ? 0.72 : 1,
                          transform:
                            activeCue.visualFocus === 1 ? "scale(1.015)" : "scale(0.99)",
                          transition: "all 300ms cubic-bezier(0.22, 1, 0.36, 1)",
                        }}
                      >
                        <div
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "11.5px",
                            fontWeight: 800,
                            color: "#fca5a5",
                            marginBottom: "4px",
                          }}
                        >
                          ❌ {storyboard.hookComparison.beforeTitle}
                        </div>
                        <div
                          style={{
                            fontSize: visualStyle === "anime" ? "14.5px" : "16px",
                            color: "#cbd5e1",
                            fontFamily: "var(--font-mono)",
                            lineHeight: 1.4,
                          }}
                        >
                          {storyboard.hookComparison.beforePreview}
                        </div>
                      </div>

                      <div
                        className="jch-cinema-card-stagger"
                        style={{
                          animationDelay: "160ms",
                          padding: visualStyle === "anime" ? "15px 18px" : "24px 26px",
                          borderRadius: "18px",
                          background:
                            "linear-gradient(145deg, rgba(22, 31, 44, 0.96) 0%, rgba(16, 42, 37, 0.92) 100%)",
                          border:
                            activeCue.visualFocus === 2
                              ? `2.5px solid ${palette.secondary}`
                              : "1.5px solid rgba(16, 185, 129, 0.55)",
                          boxShadow:
                            activeCue.visualFocus === 2
                              ? `0 20px 44px ${palette.glowSecondary}`
                              : "0 12px 28px rgba(0,0,0,0.3)",
                          opacity: activeCue.visualFocus === 1 ? 0.82 : 1,
                          transform:
                            activeCue.visualFocus === 2 ? "scale(1.015)" : "scale(0.99)",
                          transition: "all 300ms cubic-bezier(0.22, 1, 0.36, 1)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "6px",
                          }}
                        >
                          <span
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "11.5px",
                              fontWeight: 800,
                              color: "#6ee7b7",
                            }}
                          >
                            ✅ {storyboard.hookComparison.afterTitle}
                          </span>
                          <span
                            style={{
                              padding: "3px 9px",
                              borderRadius: "999px",
                              background: palette.surfaceTint,
                              color: "#f8fafc",
                              fontFamily: "var(--font-mono)",
                              fontSize: "11.5px",
                              fontWeight: 700,
                            }}
                          >
                            {storyboard.hookComparison.afterPill}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: visualStyle === "anime" ? "21px" : "26px",
                            fontWeight: 800,
                            color: "#ffffff",
                            marginBottom: "4px",
                          }}
                        >
                          {storyboard.hookComparison.afterHeadline}
                        </div>
                        <div
                          style={{
                            fontSize: visualStyle === "anime" ? "14.5px" : "16px",
                            color: "#d1fae5",
                            lineHeight: 1.4,
                          }}
                        >
                          {storyboard.hookComparison.afterSubtext}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ACT 2: LIVE MOVING PERUMPAMAAN RUMAH & DUNIA NYATA LOCKED TO CUES 0..3 */}
                {activeScene.kind === "ANALOGY" && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.12fr 0.88fr",
                      gap: "28px",
                      alignItems: "center",
                    }}
                  >
                    <div
                      className="jch-cinema-card-stagger"
                      style={{
                        padding: "16px 20px",
                        borderRadius: "24px",
                        background: "rgba(20, 24, 34, 0.94)",
                        border:
                          activeCue.visualFocus === 0
                            ? `2px solid ${palette.primary}`
                            : `1.5px solid ${palette.primary}66`,
                        boxShadow:
                          activeCue.visualFocus === 0
                            ? `0 24px 52px ${palette.glowPrimary}`
                            : "0 20px 44px rgba(0, 0, 0, 0.38)",
                        transition: "all 300ms ease",
                      }}
                    >
                      <MovingPerumpamaanStage
                        lessonSlug={lessonSlug}
                        courseSlug={courseSlug}
                        animeMeta={animeMeta}
                        analogy={storyboard.analogy}
                        palette={palette}
                        currentTime={motionClock}
                        visualFocus={activeCue.visualFocus}
                        onInteractSfx={handleInteractSfx}
                      />
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "12px",
                          fontWeight: 800,
                          color: palette.primary,
                          letterSpacing: "0.08em",
                          marginBottom: "4px",
                        }}
                      >
                        ANALOGI DUNIA NYATA // SIMULASI BERGERAK
                      </div>
                      <h3
                        style={{
                          fontSize: "23px",
                          fontWeight: 800,
                          margin: "0 0 6px",
                          color: "#ffffff",
                          lineHeight: 1.22,
                        }}
                      >
                        {storyboard.analogy.metaphorTitle}
                      </h3>
                      <p
                        style={{
                          fontSize: "15.5px",
                          lineHeight: 1.46,
                          color: "#d6dde8",
                          margin: 0,
                        }}
                      >
                        {storyboard.analogy.metaphorBody}
                      </p>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                      {storyboard.analogy.steps.map((st, idx) => {
                        const stepFocusIdx = idx + 1;
                        const isCurrentStep = activeCue.visualFocus === stepFocusIdx;
                        const isRevealed = activeCue.visualFocus >= stepFocusIdx;
                        return (
                          <div
                            key={st.label}
                            className="jch-cinema-card-stagger"
                            style={{
                              animationDelay: `${90 + idx * 90}ms`,
                              display: "flex",
                              alignItems: "center",
                              gap: "18px",
                              padding: "20px 22px",
                              borderRadius: "18px",
                              background: isCurrentStep
                                ? "rgba(25, 35, 52, 0.98)"
                                : isRevealed
                                  ? "rgba(21, 27, 40, 0.92)"
                                  : "rgba(16, 19, 27, 0.68)",
                              border: isCurrentStep
                                ? `2px solid ${palette.secondary}`
                                : isRevealed
                                  ? `1px solid ${palette.secondary}88`
                                  : "1px solid rgba(255,255,255,0.08)",
                              boxShadow: isCurrentStep
                                ? `0 16px 34px ${palette.glowSecondary}`
                                : "none",
                              transform: isCurrentStep ? "translateX(-4px) scale(1.015)" : "none",
                              transition: "all 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                            }}
                          >
                            <span
                              style={{
                                width: "52px",
                                height: "52px",
                                borderRadius: "14px",
                                background: palette.surfaceTint,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "26px",
                                flexShrink: 0,
                              }}
                            >
                              {st.icon}
                            </span>
                            <div>
                              <div
                                style={{ fontSize: "20px", fontWeight: 800, color: "#ffffff" }}
                              >
                                {st.label}
                              </div>
                              <div
                                style={{
                                  fontSize: "16px",
                                  color: "#94a3b8",
                                  marginTop: "3px",
                                  lineHeight: 1.4,
                                }}
                              >
                                {st.desc}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ACT 3: 3D BENTO GRID KEY CONCEPTS LOCKED TO CUES 0..3 */}
                {activeScene.kind === "CONCEPTS" && (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-end",
                        gap: "16px",
                        marginBottom: "24px",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "13px",
                            fontWeight: 800,
                            color: palette.secondary,
                            letterSpacing: "0.08em",
                            marginBottom: "6px",
                          }}
                        >
                          ⚡ INTISARI MATERI // BENTO KONSEP UTAMA
                        </div>
                        <h3
                          style={{
                            fontSize: "38px",
                            fontWeight: 900,
                            margin: 0,
                            color: "#ffffff",
                          }}
                        >
                          {activeScene.headline}
                        </h3>
                      </div>
                      {visualStyle === "anime" && (
                        <span
                          style={{
                            padding: "6px 14px",
                            borderRadius: "999px",
                            background: "rgba(15, 23, 42, 0.88)",
                            border: `1px solid ${palette.primary}88`,
                            color: "#fde68a",
                            fontFamily: "var(--font-mono)",
                            fontSize: "12px",
                            fontWeight: 800,
                            whiteSpace: "nowrap",
                          }}
                        >
                          ⚔️ {animeMeta.signatureMove}
                        </span>
                      )}
                    </div>

                    {/* Animated Hero Energy Track Gliding Across Concept Cards */}
                    <div
                      aria-hidden="true"
                      style={{
                        position: "relative",
                        height: "14px",
                        borderRadius: "999px",
                        background: "rgba(15, 23, 42, 0.85)",
                        border: "1px solid rgba(148, 163, 184, 0.2)",
                        marginBottom: "18px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          top: "2px",
                          bottom: "2px",
                          width: "32%",
                          left: `${clamp(Math.max(0, activeCue.visualFocus) * 34, 0, 68)}%`,
                          borderRadius: "999px",
                          background: `linear-gradient(90deg, ${palette.primary}, ${palette.secondary})`,
                          boxShadow: `0 0 18px ${palette.glowPrimary}`,
                          transition: "left 380ms cubic-bezier(0.22, 1, 0.36, 1)",
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${Math.max(1, activeScene.conceptCards.length)}, 1fr)`,
                        gap: "22px",
                      }}
                    >
                      {activeScene.conceptCards.map((card, idx) => {
                        const isSpotlit = activeCue.visualFocus === idx;
                        return (
                          <div
                            key={card.badge}
                            className="jch-cinema-card-stagger"
                            style={{
                              animationDelay: `${idx * 95}ms`,
                              padding: "28px 26px",
                              borderRadius: "22px",
                              background: isSpotlit
                                ? "linear-gradient(160deg, rgba(25, 34, 49, 0.98) 0%, rgba(17, 36, 33, 0.95) 100%)"
                                : "rgba(18, 22, 31, 0.88)",
                              border: isSpotlit
                                ? `2px solid ${palette.primary}`
                                : "1px solid rgba(255,255,255,0.1)",
                              boxShadow: isSpotlit
                                ? `0 20px 44px ${palette.glowPrimary}`
                                : "0 10px 24px rgba(0,0,0,0.3)",
                              transform: isSpotlit
                                ? "translateY(-6px) scale(1.015)"
                                : "translateY(0)",
                              transition: "all 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                            }}
                          >
                            <div
                              style={{
                                display: "inline-block",
                                padding: "5px 12px",
                                borderRadius: "999px",
                                background: isSpotlit
                                  ? palette.surfaceTint
                                  : "rgba(255, 255, 255, 0.08)",
                                color: isSpotlit ? "#ffffff" : "#cbd5e1",
                                fontFamily: "var(--font-mono)",
                                fontSize: "12px",
                                fontWeight: 800,
                                marginBottom: "16px",
                              }}
                            >
                              {card.badge}
                            </div>
                            <div
                              style={{
                                fontSize: "25px",
                                fontWeight: 800,
                                color: "#ffffff",
                                marginBottom: "12px",
                                lineHeight: 1.25,
                              }}
                            >
                              {card.title}
                            </div>
                            <div
                              style={{ fontSize: "18px", lineHeight: 1.5, color: "#cbd5e1" }}
                            >
                              {card.detail}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ACT 4: INTERACTIVE X-RAY SYNTAX SCANNER LOCKED TO CUES 0..3 */}
                {activeScene.kind === "ANATOMY" && (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-end",
                        marginBottom: "16px",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "13px",
                            fontWeight: 800,
                            color: palette.secondary,
                            letterSpacing: "0.08em",
                          }}
                        >
                          🔬 PEMINDAI X-RAY // KLIK KARTU DI BAWAH UNTUK INSPEKSI BAGIAN KODE
                        </div>
                        <h3 style={{ fontSize: "34px", fontWeight: 900, margin: "4px 0 0" }}>
                          {activeScene.headline}
                        </h3>
                      </div>
                      {visualStyle === "anime" && (
                        <span
                          style={{
                            padding: "6px 14px",
                            borderRadius: "999px",
                            background: "rgba(15, 23, 42, 0.88)",
                            border: `1px solid ${palette.secondary}88`,
                            color: "#bae6fd",
                            fontFamily: "var(--font-mono)",
                            fontSize: "12px",
                            fontWeight: 800,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {`🔍 ${animeMeta.heroBadge} // X-RAY SCAN`}
                        </span>
                      )}
                    </div>

                    {/* Glowing X-Ray Code Chamber */}
                    <div
                      style={{
                        position: "relative",
                        padding: "22px 32px",
                        maxHeight: "220px",
                        borderRadius: "20px",
                        background: "#0d111a",
                        border:
                          activeCue.visualFocus === -1
                            ? `2.5px solid ${palette.primary}`
                            : `2px solid ${palette.secondary}`,
                        boxShadow: `0 18px 44px ${palette.glowSecondary}`,
                        overflow: "hidden",
                        marginBottom: "20px",
                        transition: "border-color 260ms ease",
                      }}
                    >
                      <div
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          top: 0,
                          bottom: 0,
                          left: `${((motionClock * 24) % 100).toFixed(1)}%`,
                          width: "140px",
                          background: `linear-gradient(90deg, transparent, ${palette.glowSecondary}, transparent)`,
                          pointerEvents: "none",
                        }}
                      />
                      <pre
                        style={{
                          margin: 0,
                          fontFamily: "var(--font-mono)",
                          fontSize: "24px",
                          fontWeight: 700,
                          lineHeight: 1.42,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {activeScene.featuredSnippet
                          .split("\n")
                          .slice(0, 6)
                          .map((ln, lIdx) => (
                            <div key={lIdx}>
                              {tokenizeCodeLine(ln).map((tok, tIdx) => (
                                <span key={tIdx} style={{ color: tok.color }}>
                                  {tok.text}
                                </span>
                              ))}
                            </div>
                          ))}
                      </pre>
                    </div>

                    {/* 3 Interactive Laser Callout Cards */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: "18px",
                      }}
                    >
                      {activeScene.anatomyCallouts.map((cal, idx) => {
                        const isSelected = (focusedAnatomyIdx ?? activeCue.visualFocus) === idx;
                        return (
                          <button
                            key={cal.role}
                            type="button"
                            className="jch-cinema-card-stagger"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFocusedAnatomyIdx(idx);
                            }}
                            style={{
                              animationDelay: `${idx * 85}ms`,
                              textAlign: "left",
                              padding: "18px 20px",
                              borderRadius: "18px",
                              background: isSelected ? "#171e2c" : "#111520",
                              border: `2px solid ${isSelected ? cal.accent : "rgba(255,255,255,0.1)"}`,
                              boxShadow: isSelected ? `0 14px 32px ${cal.accent}33` : "none",
                              cursor: "pointer",
                              transform: isSelected ? "translateY(-4px)" : "none",
                              transition: "all 200ms ease",
                            }}
                          >
                            <div
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "12px",
                                fontWeight: 800,
                                color: cal.accent,
                                marginBottom: "6px",
                              }}
                            >
                              {cal.role}
                            </div>
                            <div
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "20px",
                                fontWeight: 800,
                                color: "#ffffff",
                                marginBottom: "6px",
                                wordBreak: "break-word",
                              }}
                            >
                              {cal.token}
                            </div>
                            <div
                              style={{ fontSize: "15px", color: "#b8c2d1", lineHeight: 1.42 }}
                            >
                              {cal.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ACT 5: SCRIMBA-STYLE LIVE CODING + REAL SANDBOXED IFRAME & CONSOLE */}
                {activeScene.kind === "CODE_WALKTHROUGH" && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.08fr 0.92fr",
                      gap: "22px",
                      height: "548px",
                    }}
                  >
                    {/* Left: Studio IDE (Cue-Synced Typewriter OR Live Editable Scrimba Mode!) */}
                    <div
                      onClick={(e) => {
                        if (isInteractiveCodeMode) e.stopPropagation();
                      }}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        borderRadius: "18px",
                        background: "#0e121b",
                        border: isInteractiveCodeMode
                          ? `2px solid ${palette.primary}`
                          : activeCue.visualFocus < 3
                            ? `1.5px solid ${palette.primary}99`
                            : "1.5px solid #2b3448",
                        overflow: "hidden",
                        boxShadow: "0 20px 44px rgba(0,0,0,0.45)",
                        transition: "border-color 280ms ease",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "10px 16px",
                          background: "#161b26",
                          borderBottom: "1px solid #262f42",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              width: 11,
                              height: 11,
                              borderRadius: 99,
                              background: "#ef4444",
                            }}
                          />
                          <span
                            style={{
                              width: 11,
                              height: 11,
                              borderRadius: 99,
                              background: "#f59e0b",
                            }}
                          />
                          <span
                            style={{
                              width: 11,
                              height: 11,
                              borderRadius: 99,
                              background: "#10b981",
                            }}
                          />
                          <span
                            style={{
                              marginLeft: "8px",
                              fontFamily: "var(--font-mono)",
                              fontSize: "12px",
                              color: "#cbd5e1",
                              fontWeight: 700,
                            }}
                          >
                            {isInteractiveCodeMode
                              ? "✨ MODE SCRIMBA INTERAKTIF"
                              : visualStyle === "anime"
                                ? `⚔️ ${animeMeta.heroBadge} // ${lessonSlug}`
                                : `sorotan-materi // ${lessonSlug}`}
                          </span>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          {isInteractiveCodeMode && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCustomVideoCode(storyboard.defaultEditableCode);
                                setRuntimeConsoleLines(null);
                              }}
                              style={{
                                padding: "5px 10px",
                                borderRadius: "999px",
                                border: "1px solid rgba(255,255,255,0.2)",
                                background: "rgba(255,255,255,0.06)",
                                color: "#cbd5e1",
                                fontFamily: "var(--font-mono)",
                                fontSize: "11px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              ↺ Reset Contoh
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsPlaying(false);
                              stopSpeech();
                              handleSendCodeToPlayground();
                            }}
                            style={{
                              padding: "5px 11px",
                              borderRadius: "999px",
                              border: `1px solid ${palette.secondary}88`,
                              background: "rgba(56, 189, 248, 0.16)",
                              color: "#bae6fd",
                              fontFamily: "var(--font-mono)",
                              fontSize: "11.5px",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                            title="Kirim kode contoh atau hasil edit ini langsung ke Studio Live di bawah halaman"
                          >
                            🚀 Buka di Studio Bawah
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isInteractiveCodeMode) {
                                setIsPlaying(false);
                                stopSpeech();
                                setIsInteractiveCodeMode(true);
                              } else {
                                setIsInteractiveCodeMode(false);
                                setSeekRevision((n) => n + 1);
                                setIsPlaying(true);
                              }
                            }}
                            style={{
                              padding: "5px 12px",
                              borderRadius: "999px",
                              border: `1px solid ${palette.primary}`,
                              background: isInteractiveCodeMode
                                ? palette.primary
                                : palette.surfaceTint,
                              color: "#ffffff",
                              fontFamily: "var(--font-mono)",
                              fontSize: "12px",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            {isInteractiveCodeMode ? "▶ Lanjut Tonton" : "✏️ Edit Kode di Video"}
                          </button>
                        </div>
                      </div>

                      {isInteractiveCodeMode ? (
                        <textarea
                          aria-label="Editor kode interaktif di dalam video"
                          value={customVideoCode}
                          onChange={(e) => {
                            setCustomVideoCode(e.target.value);
                            setRuntimeConsoleLines(null);
                          }}
                          spellCheck={false}
                          style={{
                            flex: 1,
                            width: "100%",
                            padding: "16px 20px",
                            background: "#0b0e15",
                            color: "#fde68a",
                            border: "none",
                            outline: "none",
                            resize: "none",
                            fontFamily: "var(--font-mono)",
                            fontSize: "15px",
                            lineHeight: 1.55,
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            flex: 1,
                            padding: "14px 16px",
                            fontFamily: "var(--font-mono)",
                            fontSize: "15px",
                            lineHeight: "26px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              transform: `translateY(-${codeWalkthroughTyping.scrollOffsetPx}px)`,
                              transition: "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
                            }}
                          >
                            {codeWalkthroughTyping.visibleLines.map((ln, idx) => {
                              if (!ln.visible) return null;
                              const isCurrent =
                                activeCue.visualFocus < 3 &&
                                idx === codeWalkthroughTyping.activeLineIdx;
                              return (
                                <div
                                  key={idx}
                                  style={{
                                    display: "flex",
                                    gap: "12px",
                                    padding: "0 8px",
                                    borderRadius: "6px",
                                    background: isCurrent ? palette.surfaceTint : "transparent",
                                    whiteSpace: "pre",
                                  }}
                                >
                                  <span
                                    style={{
                                      color: "#525c70",
                                      userSelect: "none",
                                      width: "22px",
                                      flexShrink: 0,
                                    }}
                                  >
                                    {String(idx + 1).padStart(2, "0")}
                                  </span>
                                  <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {tokenizeCodeLine(ln.text).map((tok, tIdx) => (
                                      <span key={tIdx} style={{ color: tok.color }}>
                                        {tok.text}
                                      </span>
                                    ))}
                                    {isCurrent && (
                                      <span
                                        style={{
                                          display: "inline-block",
                                          width: "8px",
                                          height: "16px",
                                          background: palette.primary,
                                          marginLeft: "2px",
                                          verticalAlign: "middle",
                                        }}
                                      />
                                    )}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div
                        style={{
                          padding: "10px 16px",
                          background: "rgba(16, 185, 129, 0.14)",
                          borderTop: "1px solid rgba(16, 185, 129, 0.35)",
                          color: "#6ee7b7",
                          fontSize: "14px",
                          fontWeight: 600,
                        }}
                      >
                        💡{" "}
                        {isInteractiveCodeMode
                          ? "Ubah kode contoh materi di atas — hasil browser/konsol di kanan langsung dirender nyata!"
                          : codeWalkthroughTyping.activeExplain}
                      </div>
                    </div>

                    {/* Right: Real Sandboxed Browser Iframe OR Live JS Console (Spotlit on Cue 3) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        borderRadius: "18px",
                        overflow: "hidden",
                        border:
                          activeCue.visualFocus === 3 || isInteractiveCodeMode
                            ? `2.5px solid #10b981`
                            : livePreviewMockup.mode === "CONSOLE"
                              ? "1.5px solid #10b981"
                              : "1.5px solid #475569",
                        background:
                          livePreviewMockup.mode === "CONSOLE" ? "#0b0f17" : "#ffffff",
                        boxShadow:
                          activeCue.visualFocus === 3
                            ? "0 22px 50px rgba(16, 185, 129, 0.28)"
                            : "0 20px 44px rgba(0,0,0,0.42)",
                        transition: "all 280ms ease",
                      }}
                    >
                      <div
                        style={{
                          padding: "9px 14px",
                          background: "#1e293b",
                          color: "#cbd5e1",
                          fontFamily: "var(--font-mono)",
                          fontSize: "12px",
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "10px",
                          borderBottom: "1px solid #334155",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minWidth: 0,
                            overflow: "hidden",
                          }}
                        >
                          <span style={{ flexShrink: 0 }}>
                            {livePreviewMockup.mode === "CONSOLE"
                              ? "▶ TERMINAL JAVASCRIPT"
                              : `🌐 pratinjau://${livePreviewMockup.pageTitle}`}
                          </span>
                          {livePreviewMockup.mode === "BROWSER" && (
                            <span
                              style={{
                                padding: "2px 8px",
                                borderRadius: "6px",
                                background: "rgba(15, 23, 42, 0.7)",
                                border: "1px solid rgba(148, 163, 184, 0.28)",
                                color: "#f8fafc",
                                fontSize: "11px",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {livePreviewMockup.headingText}
                            </span>
                          )}
                        </div>
                        <span style={{ color: "#34d399", flexShrink: 0 }}>● SANDBOX LIVE</span>
                      </div>

                      {livePreviewMockup.mode === "CONSOLE" ? (
                        <div
                          style={{
                            padding: "20px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "10px",
                            flex: 1,
                            overflowY: "auto",
                          }}
                        >
                          <iframe
                            sandbox="allow-scripts"
                            title={`Runner Konsol Video: ${lessonTitle}`}
                            srcDoc={previewSrcDoc}
                            style={{
                              width: 0,
                              height: 0,
                              border: "none",
                              position: "absolute",
                              pointerEvents: "none",
                              opacity: 0,
                            }}
                          />
                          {displayedConsoleLines.map((out, idx) => (
                            <div
                              key={`${idx}-${out}`}
                              className="jch-cinema-card-stagger"
                              style={{
                                padding: "11px 15px",
                                borderRadius: "10px",
                                background: "rgba(16, 185, 129, 0.12)",
                                border: "1px solid rgba(16, 185, 129, 0.35)",
                                fontFamily: "var(--font-mono)",
                                fontSize: "16px",
                                color: "#ecfdf5",
                              }}
                            >
                              <span style={{ color: "#10b981", marginRight: "10px" }}>›</span>
                              {out}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <iframe
                          sandbox="allow-scripts"
                          title={`Pratinjau Live Video: ${lessonTitle}`}
                          srcDoc={previewSrcDoc}
                          style={{
                            flex: 1,
                            width: "100%",
                            height: "100%",
                            border: "none",
                            background: "#ffffff",
                          }}
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* ACT 6: INTERACTIVE IN-VIDEO POP QUIZ + NEXT EPISODE CLIFFHANGER */}
                {activeScene.kind === "CHALLENGE" && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      maxWidth: "1060px",
                      margin: "0 auto",
                      width: "100%",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                    }}
                  >
                    <div
                      style={{
                        padding: visualStyle === "anime" ? "22px 28px" : "28px 34px",
                        borderRadius: "24px",
                        background: "rgba(18, 23, 34, 0.94)",
                        border:
                          selectedQuizOption === storyboard.inVideoQuiz.answerIndex
                            ? "2px solid #10b981"
                            : `1.5px solid ${palette.primary}99`,
                        boxShadow: "0 24px 56px rgba(0,0,0,0.48)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "10px",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "13px",
                            fontWeight: 800,
                            color: palette.primary,
                            letterSpacing: "0.08em",
                          }}
                        >
                          🏆 TANTANGAN KILAT INTERAKTIF // KLIK JAWABANMU DI LAYAR VIDEO!
                        </span>
                        {selectedQuizOption === storyboard.inVideoQuiz.answerIndex && (
                          <span
                            style={{
                              padding: "5px 14px",
                              borderRadius: "999px",
                              background: "rgba(16, 185, 129, 0.22)",
                              color: "#6ee7b7",
                              fontFamily: "var(--font-mono)",
                              fontSize: "13px",
                              fontWeight: 800,
                            }}
                          >
                            🎉 TEPAT SEKALI! SIAP PRAKTIK!
                          </span>
                        )}
                      </div>

                      <h3
                        style={{
                          fontSize: visualStyle === "anime" ? "23px" : "26px",
                          fontWeight: 800,
                          margin: "0 0 14px",
                          lineHeight: 1.35,
                          color: activeCue.visualFocus === 0 ? "#ffffff" : "#f1f5f9",
                        }}
                      >
                        {storyboard.inVideoQuiz.question}
                      </h3>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "9px" }}>
                        {storyboard.inVideoQuiz.options.map((opt, idx) => {
                          const isPicked = selectedQuizOption === idx;
                          const isCorrect = idx === storyboard.inVideoQuiz.answerIndex;
                          const showSuccess = isPicked && isCorrect;
                          const showWrong = isPicked && !isCorrect;
                          const pulseOptionBorder =
                            selectedQuizOption === null && activeCue.visualFocus >= 1;

                          return (
                            <button
                              key={opt}
                              type="button"
                              className="jch-cinema-card-stagger"
                              onClick={() => {
                                ensureAudioRig();
                                setSelectedQuizOption(idx);
                                if (isCorrect) {
                                  triggerCelebrationArpeggio(audioRigRef.current, musicEnabled);
                                }
                              }}
                              style={{
                                animationDelay: `${idx * 70}ms`,
                                display: "flex",
                                alignItems: "center",
                                gap: "14px",
                                padding: visualStyle === "anime" ? "11px 16px" : "13px 18px",
                                borderRadius: "14px",
                                border: showSuccess
                                  ? "2px solid #10b981"
                                  : showWrong
                                    ? "2px solid #ef4444"
                                    : pulseOptionBorder
                                      ? `1.5px solid ${palette.secondary}88`
                                      : "1px solid rgba(255,255,255,0.14)",
                                background: showSuccess
                                  ? "rgba(16, 185, 129, 0.2)"
                                  : showWrong
                                    ? "rgba(239, 68, 68, 0.16)"
                                    : "rgba(255,255,255,0.04)",
                                color: "#ffffff",
                                fontSize: visualStyle === "anime" ? "16px" : "17px",
                                fontWeight: 600,
                                cursor: "pointer",
                                textAlign: "left",
                                transition: "all 180ms ease",
                              }}
                            >
                              <span
                                style={{
                                  width: "28px",
                                  height: "28px",
                                  borderRadius: "8px",
                                  background: "rgba(255,255,255,0.1)",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontFamily: "var(--font-mono)",
                                  fontSize: "13px",
                                  fontWeight: 800,
                                  flexShrink: 0,
                                }}
                              >
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span style={{ flex: 1 }}>{opt}</span>
                              {showSuccess && <span>✅ Benar!</span>}
                              {showWrong && <span>↺ Coba pilihan lain</span>}
                            </button>
                          );
                        })}
                      </div>

                      {selectedQuizOption !== null && (
                        <div
                          style={{
                            marginTop: "10px",
                            fontSize: "14.5px",
                            color:
                              selectedQuizOption === storyboard.inVideoQuiz.answerIndex
                                ? "#6ee7b7"
                                : "#fca5a5",
                            fontWeight: 600,
                          }}
                        >
                          {selectedQuizOption === storyboard.inVideoQuiz.answerIndex
                            ? storyboard.inVideoQuiz.explanation
                            : "Belum tepat — petunjuk: ingat kembali penjelasan pada babak X-Ray & Konsep Inti!"}
                        </div>
                      )}
                    </div>

                    {visualStyle === "anime" && (
                      <div
                        className="jch-cinema-card-stagger"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "16px",
                          padding: "12px 18px",
                          borderRadius: "18px",
                          background: "rgba(13, 18, 29, 0.94)",
                          border:
                            activeCue.visualFocus === 2
                              ? `2px solid ${palette.secondary}`
                              : "1px solid rgba(255,255,255,0.14)",
                          boxShadow:
                            activeCue.visualFocus === 2
                              ? `0 14px 32px ${palette.glowSecondary}`
                              : "none",
                          transition: "all 260ms ease",
                        }}
                      >
                        <div
                          aria-hidden="true"
                          style={{
                            width: "58px",
                            height: "58px",
                            borderRadius: "14px",
                            flexShrink: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "rgba(15, 23, 42, 0.9)",
                            border: `1.5px solid ${palette.primary}99`,
                            overflow: "hidden",
                          }}
                        >
                          <AnimatedHeroAvatarBust
                            heroId="web-trio"
                            isSpeaking={avatarIsSpeaking}
                            currentTime={motionClock}
                            primaryColor={palette.primary}
                            secondaryColor={palette.secondary}
                          />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "11px",
                              fontWeight: 800,
                              color: "#fde68a",
                              letterSpacing: "0.06em",
                              marginBottom: "2px",
                            }}
                          >
                            🎬 CUPLIKAN SAGA BERIKUTNYA // THE WEB TRIO
                          </div>
                          <div style={{ fontSize: "14.5px", color: "#e2e8f0", lineHeight: 1.4 }}>
                            {animeMeta.cliffhangerTeaser}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Cinema Progress Glow Bar Along Bottom of 1280x720 Stage */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: "6px",
                  background: "rgba(255,255,255,0.08)",
                }}
              >
                <div
                  style={{
                    width: `${overallPct}%`,
                    height: "100%",
                    background: `linear-gradient(90deg, ${palette.primary} 0%, ${palette.secondary} 55%, #10b981 100%)`,
                    transition: "width 80ms linear",
                  }}
                />
              </div>
            </div>

            {/* Big Play Hero Button Overlay – shown at start AND when paused */}
            {!isPlaying && !isInteractiveCodeMode && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 6,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(8, 10, 15, 0.26)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.65rem",
                    padding: "0.85rem 1.55rem",
                    borderRadius: "999px",
                    background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.secondary} 100%)`,
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: "0.95rem",
                    boxShadow: `0 16px 38px ${palette.glowPrimary}`,
                  }}
                >
                  <IconPlay size={16} />
                  <span>
                    {currentTime === 0
                      ? `Mulai Tonton Episode (${formatVideoTimecode(storyboard.totalDurationSec)})`
                      : isEnded
                        ? "Tonton Ulang"
                        : "Lanjut Tonton"}
                  </span>
                </span>
              </div>
            )}
          </div>

          {/* ── DEDICATED CUE-SYNCHRONIZED TELEPROMPTER SUBTITLE BAR (CC) ── */}
          {captionsEnabled && (
            <div
              aria-live="polite"
              aria-label="Teks narasi episode"
              style={{
                padding: "0.62rem 1.1rem",
                background: "linear-gradient(180deg, #0b0e16 0%, #0f131e 100%)",
                borderTop: "1px solid #1d2434",
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                minHeight: "3rem",
              }}
            >
              <span
                style={{
                  padding: "0.18rem 0.5rem",
                  borderRadius: "6px",
                  background: palette.surfaceTint,
                  border: `1px solid ${palette.primary}55`,
                  color: "#f8fafc",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.66rem",
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  flexShrink: 0,
                }}
              >
                {visualStyle === "anime"
                  ? `⚔️ ${animeMeta.heroBadge} · ${persona === "alya" ? "ALYA" : "RAKA"} · ${sceneCueOrdinal}`
                  : `${persona === "alya" ? "🎙️ ALYA" : "🎙️ RAKA"} · ${sceneCueOrdinal}`}
              </span>
              <p
                style={{
                  flex: 1,
                  color: "#d6dbe4",
                  fontSize: "0.92rem",
                  lineHeight: 1.52,
                  margin: 0,
                  letterSpacing: "0.01em",
                }}
              >
                {isPlaying
                  ? captionWords.map((word, idx) => {
                      const isCurrent = idx === highlightedWordIdx;
                      const isSpoken = idx < highlightedWordIdx;
                      return (
                        <span
                          key={`${activeCue.id}-${idx}`}
                          style={{
                            color: isCurrent
                              ? palette.primary
                              : isSpoken
                                ? "#ffffff"
                                : "#94a3b8",
                            fontWeight: isCurrent ? 800 : 500,
                            transition: "color 80ms ease",
                          }}
                        >
                          {idx > 0 ? ` ${word}` : word}
                        </span>
                      );
                    })
                  : (<span style={{ opacity: 0.72 }}>{activeCue.captionText}</span>)}
              </p>
            </div>
          )}

          {/* ── EPISODE FINALE ACTION RIBBON (WHEN 03:00 FINISHES) ── */}
          {isEnded && (
            <div
              role="region"
              aria-label="Langkah selanjutnya setelah episode selesai"
              style={{
                padding: "0.7rem 1.1rem",
                background:
                  "linear-gradient(90deg, rgba(16, 185, 129, 0.16) 0%, rgba(15, 23, 42, 0.96) 65%)",
                borderTop: "1px solid rgba(16, 185, 129, 0.42)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                <span
                  style={{
                    padding: "0.2rem 0.55rem",
                    borderRadius: "999px",
                    background: "rgba(16, 185, 129, 0.22)",
                    color: "#6ee7b7",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.68rem",
                    fontWeight: 800,
                  }}
                >
                  🎬 EPISODE 03:00 SELESAI
                </span>
                <span style={{ fontSize: "0.82rem", color: "#e2e8f0", fontWeight: 600 }}>
                  Siap langsung praktikkan materi ini?
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={handleSendCodeToPlayground}
                  className="sandbox-action-btn active"
                  style={{ fontSize: "0.72rem", padding: "0.28rem 0.65rem" }}
                >
                  🚀 Buka di Studio Bawah
                </button>
                {exerciseHref && (
                  <Link
                    href={exerciseHref}
                    className="sandbox-action-btn"
                    style={{
                      fontSize: "0.72rem",
                      padding: "0.28rem 0.65rem",
                      textDecoration: "none",
                    }}
                  >
                    ⚔️ Tantangan Praktik
                  </Link>
                )}
                {nextLessonHref && (
                  <Link
                    href={nextLessonHref}
                    className="btn btn-primary btn-sm"
                    style={{
                      fontSize: "0.72rem",
                      padding: "0.28rem 0.75rem",
                      background: palette.primary,
                      borderColor: palette.primary,
                      textDecoration: "none",
                    }}
                  >
                    ⏭️ {nextLessonTitle ? `Lanjut: ${nextLessonTitle}` : "Episode Berikutnya"}
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* ── BOTTOM TRANSPORT & CHAPTER CONTROLS ── */}
          <div
            style={{
              padding: "0.75rem 1rem",
              background: "#10131c",
              borderTop: "1px solid #222836",
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="btn btn-primary btn-sm"
                aria-label={
                  isPlaying ? "Jeda video" : isEnded ? "Putar ulang video" : "Putar video"
                }
                style={{
                  minWidth: "88px",
                  padding: "0.35rem 0.75rem",
                  background: palette.primary,
                  borderColor: palette.primary,
                }}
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
                style={{ flex: 1, accentColor: palette.primary, cursor: "pointer" }}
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

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceEnabled;
                    setVoiceEnabled(next);
                    if (!next) {
                      stopSpeech();
                    } else {
                      setSeekRevision((n) => n + 1);
                    }
                  }}
                  className={`sandbox-action-btn${voiceEnabled ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Aktifkan atau bisukan narator suara AI Bahasa Indonesia"
                >
                  {voiceEnabled ? "🔊 Suara AI: ON" : "🔇 Suara AI: OFF"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setClarityBoost((v) => !v);
                    setSeekRevision((n) => n + 1);
                  }}
                  className={`sandbox-action-btn${clarityBoost ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Optimasi Kejernihan Vokal Suara AI & Redaman Musik Dinamis (Audio Clarity HD)"
                >
                  {clarityBoost ? "⚡ Kejernihan: HD" : "🔉 Kejernihan: STD"}
                </button>

                <button
                  type="button"
                  onClick={() => setMusicEnabled((v) => !v)}
                  className={`sandbox-action-btn${musicEnabled ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Aktifkan atau bisukan musik latar Lo-Fi Chillhop & efek studio"
                >
                  {musicEnabled ? "🎵 Lo-Fi: ON" : "🎵 Lo-Fi: OFF"}
                </button>

                <button
                  type="button"
                  onClick={() => setCaptionsEnabled((v) => !v)}
                  className={`sandbox-action-btn${captionsEnabled ? " active" : ""}`}
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Tampilkan atau sembunyikan bilah narasi teleprompter (Subtitle)"
                >
                  CC
                </button>

                <button
                  type="button"
                  onClick={handleCycleSpeed}
                  className="sandbox-action-btn"
                  style={{ fontSize: "0.7rem", padding: "0.24rem 0.55rem" }}
                  title="Ubah kecepatan: 0.75x (lambat) → 1x → 1.25x → 1.5x (cepat)"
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

              {/* Keyboard Shortcut Hints */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", paddingTop: "0.15rem" }}>
                {(["Space/K → Play/Jeda", "J/← → -5det", "L/→ → +5det", "M → Mute"] as const).map((hint) => (
                  <span key={hint} style={{ fontSize: "0.63rem", color: "#4a5568", fontFamily: "var(--font-mono)" }}>{hint}</span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
