"use client";

import { useState } from "react";
import type {
  AnalogyData,
  AnimeEpisodeMeta,
  CinemaPalette,
  VideoSceneKind,
  WebTrioHeroId,
} from "@/lib/lesson-video-script";

export type PerumpamaanKind =
  | "HOUSE_3_PILLARS"
  | "HEAD_VS_BODY"
  | "HEADING_TOWER"
  | "PARAGRAPH_STABILO"
  | "PORTAL_LINK"
  | "GALLERY_IMG_ALT"
  | "LIST_BASKET_STAIRS"
  | "AIRPORT_TABLE"
  | "RECEPTION_FORM"
  | "CSS_PAINT_HOUSE"
  | "CSS_SELECTOR_LASER"
  | "BOX_MODEL_ROOM"
  | "FLEXBOX_RAIL"
  | "RESPONSIVE_VIEWPORT"
  | "JS_VAULT_SCORE"
  | "JS_FACTORY_MACHINE"
  | "JS_RAIL_GATE"
  | "JS_ARRAY_CONVEYOR"
  | "JS_SMART_HOUSE";

export function resolvePerumpamaanKind(lessonSlug: string, courseSlug: string): PerumpamaanKind {
  const s = lessonSlug.toLowerCase();
  const c = courseSlug.toLowerCase();

  if (c.includes("proyek")) {
    if (s.includes("desain") || s.includes("responsif")) return "RESPONSIVE_VIEWPORT";
    if (s.includes("logika") || s.includes("interaksi")) return "JS_SMART_HOUSE";
    return "HOUSE_3_PILLARS";
  }

  if (s.includes("struktur-dasar")) return "HEAD_VS_BODY";
  if (s.includes("heading")) return "HEADING_TOWER";
  if (s.includes("paragraf")) return "PARAGRAPH_STABILO";
  if (s.includes("tautan")) return "PORTAL_LINK";
  if (s.includes("gambar")) return "GALLERY_IMG_ALT";
  if (s.includes("list")) return "LIST_BASKET_STAIRS";
  if (s.includes("tabel")) return "AIRPORT_TABLE";
  if (s.includes("formulir")) return "RECEPTION_FORM";

  if (s.includes("selector")) return "CSS_SELECTOR_LASER";
  if (s.includes("box-model")) return "BOX_MODEL_ROOM";
  if (s.includes("flexbox")) return "FLEXBOX_RAIL";
  if (s.includes("responsif")) return "RESPONSIVE_VIEWPORT";
  if (c.includes("css") || s.includes("css")) return "CSS_PAINT_HOUSE";

  if (s.includes("variabel")) return "JS_VAULT_SCORE";
  if (s.includes("fungsi")) return "JS_FACTORY_MACHINE";
  if (s.includes("kondisi")) return "JS_RAIL_GATE";
  if (s.includes("perulangan") || s.includes("array")) return "JS_ARRAY_CONVEYOR";
  if (s.includes("dom") || s.includes("event") || c.includes("javascript")) {
    return "JS_SMART_HOUSE";
  }

  return "HOUSE_3_PILLARS";
}

/* ── 1. Animated Talking & Blinking Anime Hero Bust (Avatar) ──────────── */

export function AnimatedHeroAvatarBust({
  heroId,
  isSpeaking,
  currentTime,
  primaryColor,
  secondaryColor,
}: {
  heroId: WebTrioHeroId;
  isSpeaking: boolean;
  currentTime: number;
  primaryColor: string;
  secondaryColor: string;
}) {
  // Periodic natural eye blink every ~3.4s
  const blinkCycle = currentTime % 3.4;
  const isBlinking = blinkCycle > 3.18 && blinkCycle < 3.34;
  const headBobY = Math.sin(currentTime * 3.2) * 1.4;
  const mouthOpen = isSpeaking
    ? 1.5 + Math.abs(Math.sin(currentTime * 13.5)) * 4.2 + Math.abs(Math.cos(currentTime * 8.3)) * 1.6
    : 0;

  const hairColor =
    heroId === "html-architect"
      ? "#1e293b"
      : heroId === "css-stylist"
        ? "#6d28d9"
        : heroId === "js-spark"
          ? "#facc15"
          : "#0f172a";

  const accentBadgeColor =
    heroId === "html-architect"
      ? "#f97316"
      : heroId === "css-stylist"
        ? "#ec4899"
        : heroId === "js-spark"
          ? "#38bdf8"
          : "#10b981";

  return (
    <svg
      viewBox="0 0 64 64"
      width="56"
      height="56"
      aria-hidden="true"
      style={{ display: "block" }}
    >
      <defs>
        <radialGradient id={`heroAura-${heroId}`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor={primaryColor} stopOpacity="0.52" />
          <stop offset="100%" stopColor="#090d16" stopOpacity="0.98" />
        </radialGradient>
      </defs>

      <circle cx="32" cy="32" r="31" fill={`url(#heroAura-${heroId})`} />
      <circle
        cx="32"
        cy="32"
        r="28"
        fill="none"
        stroke={secondaryColor}
        strokeWidth="1.2"
        strokeDasharray="5 4"
        className="jch-aura-spin"
        opacity="0.65"
      />

      <g transform={`translate(0, ${headBobY.toFixed(2)})`}>
        {/* Armor / Cape Shoulders */}
        <path
          d="M10 60 C13 46, 51 46, 54 60 Z"
          fill={primaryColor}
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        <path d="M22 48 L32 57 L42 48" fill="#0f172a" opacity="0.72" />

        {/* Neck & Cel-Shaded Face */}
        <rect x="28" y="40" width="8" height="8" rx="3" fill="#fed7aa" />
        <path
          d="M19 24 C19 15, 45 15, 45 24 L44 35 C44 42, 37 46, 32 46 C27 46, 20 42, 20 35 Z"
          fill="#ffedd5"
          stroke="#1e293b"
          strokeWidth="1.3"
        />

        {/* Expressive Shonen Eyes (Blink + Catchlights) */}
        {isBlinking ? (
          <>
            <path d="M23 30 Q26.5 32 30 30" stroke="#0f172a" strokeWidth="2" fill="none" />
            <path d="M34 30 Q37.5 32 41 30" stroke="#0f172a" strokeWidth="2" fill="none" />
          </>
        ) : (
          <>
            <ellipse cx="26.5" cy="30" rx="3.1" ry="3.4" fill="#0f172a" />
            <ellipse cx="37.5" cy="30" rx="3.1" ry="3.4" fill="#0f172a" />
            <circle cx="26.8" cy="30.4" r="1.8" fill={secondaryColor} />
            <circle cx="37.8" cy="30.4" r="1.8" fill={secondaryColor} />
            <circle cx="25.6" cy="28.9" r="1" fill="#ffffff" />
            <circle cx="36.6" cy="28.9" r="1" fill="#ffffff" />
          </>
        )}

        {/* Determined Eyebrows */}
        <path d="M22.5 25.5 L29.5 26.5" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M41.5 25.5 L34.5 26.5" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />

        {/* Lip-Synced Mouth */}
        {isSpeaking ? (
          <ellipse
            cx="32"
            cy="38.5"
            rx={2.6 + mouthOpen * 0.25}
            ry={Math.max(1.2, mouthOpen * 0.62)}
            fill="#be123c"
            stroke="#0f172a"
            strokeWidth="1"
          />
        ) : (
          <path
            d="M28.5 38 Q32 40.8 35.5 38"
            stroke="#0f172a"
            strokeWidth="1.7"
            fill="none"
            strokeLinecap="round"
          />
        )}

        {/* Spiky Anime Hair & Character Headgear */}
        <path
          d="M16 27 L14 18 L21 19 L24 11 L31 16 L36 9 L40 16 L48 13 L46 22 L50 26 C46 20, 39 18, 32 18 C25 18, 19 20, 16 27 Z"
          fill={hairColor}
          stroke="#0f172a"
          strokeWidth="1.2"
        />

        {/* Signature Visor / Headband Crest */}
        <rect
          x="21"
          y="18.5"
          width="22"
          height="4.5"
          rx="2.2"
          fill={accentBadgeColor}
          stroke="#ffffff"
          strokeWidth="0.9"
        />
        <circle cx="32" cy="20.7" r="1.6" fill="#ffffff" />
      </g>

      {/* Floating Mini Weapon Emblem */}
      <g
        transform={`translate(50, ${(16 + Math.sin(currentTime * 4.5) * 2.5).toFixed(2)})`}
      >
        <circle cx="0" cy="0" r="6.5" fill="#0f172a" stroke={primaryColor} strokeWidth="1.4" />
        {heroId === "html-architect" && (
          <rect x="-3.5" y="-2.5" width="7" height="4" rx="1" fill="#f97316" />
        )}
        {heroId === "css-stylist" && (
          <path d="M-3 3 L3 -3" stroke="#ec4899" strokeWidth="2.4" strokeLinecap="round" />
        )}
        {heroId === "js-spark" && (
          <polygon points="1,-4 -3,1 0,1 -1,4 3,-1 0,-1" fill="#facc15" />
        )}
        {heroId === "web-trio" && (
          <polygon points="0,-4 4,3 -4,3" fill="#34d399" />
        )}
      </g>
    </svg>
  );
}

/* ── 2. Full-Body Articulated Hero + Before/After House Monitor (Act 1) ── */

export function LivingAnimeIntroMonitor({
  animeMeta,
  palette,
  currentTime,
  visualFocus,
  lessonNumberLabel,
  afterPill,
}: {
  animeMeta: AnimeEpisodeMeta;
  palette: CinemaPalette;
  currentTime: number;
  visualFocus: number;
  lessonNumberLabel: string;
  afterPill: string;
}) {
  const isBeforeProblem = visualFocus === 1;
  const isTransformed = visualFocus === 2;

  // Continuous 60fps kinematic angles (with lively default pose at t=0)
  const weaponSwingDeg = Math.sin(currentTime * 4.8 + 0.6) * 26;
  const heroBounceY = Math.sin(currentTime * 3.6) * 3.5;
  const capeWave = Math.sin(currentTime * 5.4) * 7;
  const problemShakeDeg = isBeforeProblem ? Math.sin(currentTime * 16) * 2.4 : 0;
  const beamPulse = 0.55 + Math.abs(Math.sin(currentTime * 6.2)) * 0.45;
  const panX = Math.sin(currentTime * 0.55) * 10;

  return (
    <div
      className="jch-cinema-card-stagger"
      style={{
        position: "relative",
        height: "232px",
        borderRadius: "18px",
        overflow: "hidden",
        border: `2px solid ${isBeforeProblem ? "#f87171" : palette.primary}`,
        boxShadow: isBeforeProblem
          ? "0 18px 40px rgba(239, 68, 68, 0.28)"
          : `0 18px 42px ${palette.glowPrimary}`,
        background: "#070b14",
        transition: "border-color 280ms ease, box-shadow 280ms ease",
      }}
    >
      {/* Layer 1: Parallax Cel-Shaded World Backdrop */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: "-12px",
          backgroundImage: `url('${animeMeta.heroArtworkUrl}')`,
          backgroundSize: "cover",
          backgroundPosition: "center 30%",
          opacity: 0.28,
          transform: `translate3d(${panX.toFixed(1)}px, 0, 0) scale(1.06)`,
          filter: isBeforeProblem ? "grayscale(0.55) contrast(1.08)" : "saturate(1.2)",
          transition: "filter 320ms ease",
        }}
      />
      <div
        aria-hidden="true"
        className="jch-anime-speedlines"
        style={{ position: "absolute", inset: 0, opacity: 0.34, pointerEvents: "none" }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(7,10,19,0.55) 0%, rgba(7,10,19,0.22) 48%, rgba(7,10,19,0.92) 100%)",
        }}
      />

      {/* Layer 2: Live 60fps Articulated Anime Hero + Moving "Rumah Web" Stage */}
      <svg
        viewBox="0 0 540 232"
        width="100%"
        height="100%"
        aria-label={`Animasi aksi ${animeMeta.heroBadge} membangun Rumah Web`}
        style={{ position: "relative", zIndex: 1, display: "block" }}
      >
        <defs>
          <linearGradient id="introBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palette.primary} stopOpacity="0.95" />
            <stop offset="100%" stopColor={palette.secondary} stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Animated Cyber Blueprint Floor */}
        <line x1="0" y1="192" x2="540" y2="192" stroke={palette.primary} strokeWidth="1.5" opacity="0.55" />
        {[40, 110, 180, 250, 320, 390, 460, 520].map((gx, i) => (
          <line
            key={gx}
            x1={gx}
            y1="192"
            x2={gx + (i - 3.5) * 18}
            y2="232"
            stroke={palette.secondary}
            strokeWidth="1"
            opacity="0.24"
          />
        ))}

        {/* Action Energy Beam from Hero -> Rumah Web (Active in Cue 0 & Cue 2!) */}
        {!isBeforeProblem && (
          <g opacity={beamPulse}>
            <path
              d="M178 118 Q255 96 326 118"
              fill="none"
              stroke="url(#introBeamGrad)"
              strokeWidth={isTransformed ? "9" : "5"}
              strokeLinecap="round"
            />
            <path
              d="M178 118 Q255 96 326 118"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              className="jch-energy-dash"
            />
            <circle
              cx={190 + ((currentTime * 115) % 135)}
              cy={112}
              r="5"
              fill="#fde68a"
            />
          </g>
        )}

        {/* LEFT: Articulated Moving Anime Hero Rig */}
        <g
          className="jch-hero-breathe"
          transform={`translate(108, ${(128 + heroBounceY).toFixed(2)})`}
        >
          {/* Ground Aura Ring */}
          <ellipse
            cx="0"
            cy="62"
            rx={38 + Math.sin(currentTime * 5) * 5}
            ry="8"
            fill="none"
            stroke={palette.primary}
            strokeWidth="2"
            opacity="0.7"
          />

          {/* Flowing Shonen Cape / Scarf */}
          <path
            d={`M-8 -16 C-38 ${(-6 + capeWave).toFixed(1)}, -56 ${(18 - capeWave).toFixed(1)}, -64 ${(42 + capeWave).toFixed(1)} L-24 34 Z`}
            fill={palette.primary}
            opacity="0.88"
          />

          {/* Dynamic Stance Legs */}
          <path d="M-8 22 L-22 58" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
          <path d="M8 22 L22 58" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
          <path d="M-26 58 L-14 58" stroke={palette.primary} strokeWidth="5" strokeLinecap="round" />
          <path d="M16 58 L29 58" stroke={palette.primary} strokeWidth="5" strokeLinecap="round" />

          {/* Armored Torso */}
          <path
            d="M-15 -16 L16 -16 L12 24 L-12 24 Z"
            fill="#0f172a"
            stroke={palette.secondary}
            strokeWidth="2"
          />
          <polygon points="0,-10 7,2 0,14 -7,2" fill={palette.primary} />

          {/* Head + Spiky Hair + Glowing Visor */}
          <circle cx="2" cy="-31" r="13" fill="#ffedd5" stroke="#0f172a" strokeWidth="1.6" />
          <path
            d="M-13 -31 L-16 -43 L-6 -40 L-1 -49 L6 -41 L15 -47 L13 -35 L19 -31 Z"
            fill={
              animeMeta.heroId === "js-spark"
                ? "#facc15"
                : animeMeta.heroId === "css-stylist"
                  ? "#8b5cf6"
                  : "#1e293b"
            }
          />
          <rect x="-6" y="-35" width="17" height="4.5" rx="2" fill={palette.secondary} />

          {/* Articulated Swinging Weapon Arm */}
          <g transform={`translate(12, -10) rotate(${weaponSwingDeg.toFixed(1)})`}>
            <line x1="0" y1="0" x2="32" y2="-8" stroke="#ffedd5" strokeWidth="6" strokeLinecap="round" />

            {animeMeta.heroId === "html-architect" && (
              <g transform="translate(34, -10)">
                <line x1="0" y1="16" x2="0" y2="-22" stroke="#94a3b8" strokeWidth="4" />
                <rect
                  x="-14"
                  y="-32"
                  width="28"
                  height="15"
                  rx="3"
                  fill="#f97316"
                  stroke="#fde68a"
                  strokeWidth="1.8"
                />
              </g>
            )}

            {animeMeta.heroId === "css-stylist" && (
              <g transform="translate(34, -10)">
                <line x1="-4" y1="12" x2="18" y2="-20" stroke="#c084fc" strokeWidth="4" />
                <path d="M18 -20 C26 -30, 34 -22, 24 -12 Z" fill="#38bdf8" stroke="#f472b6" strokeWidth="1.6" />
              </g>
            )}

            {animeMeta.heroId === "js-spark" && (
              <g transform="translate(32, -10)">
                <polygon
                  points="0,0 16,-18 10,-4 28,-22 14,4 20,-4"
                  fill="#facc15"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              </g>
            )}

            {animeMeta.heroId === "web-trio" && (
              <g transform="translate(36, -10)">
                <circle cx="0" cy="-8" r="11" fill={palette.primary} opacity="0.85" />
                <polygon points="0,-17 8,-2 -8,-2" fill="#fde68a" />
              </g>
            )}
          </g>
        </g>

        {/* RIGHT: Moving "Perumpamaan Rumah Web" (Broken Before -> Modern Built After!) */}
        <g
          transform={`translate(402, 134) rotate(${problemShakeDeg.toFixed(2)})`}
        >
          {isBeforeProblem ? (
            /* BROKEN / UNBUILT HOUSE (Cue 1: SEBELUM) */
            <g>
              <rect
                x="-68"
                y="18"
                width="136"
                height="38"
                rx="4"
                fill="#1f2937"
                stroke="#ef4444"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              {/* Collapsed crooked roof */}
              <polygon
                points="-74,20 -4,-14 70,26"
                fill="#374151"
                stroke="#f87171"
                strokeWidth="2"
              />
              {/* Dark dead windows */}
              <rect x="-46" y="28" width="22" height="16" fill="#0f172a" />
              <rect x="22" y="30" width="22" height="16" fill="#0f172a" />
              <text
                x="0"
                y="-22"
                textAnchor="middle"
                fill="#fca5a5"
                fontSize="11"
                fontWeight="800"
                fontFamily="monospace"
              >
                ⚠️ BELUM TERTATA
              </text>
            </g>
          ) : (
            /* ASSEMBLED, PAINTED & LIT MODERN DIGITAL HOUSE (Cue 0 & Cue 2!) */
            <g>
              {/* Solid Foundation <html> */}
              <rect
                x="-76"
                y="48"
                width="152"
                height="10"
                rx="3"
                fill={palette.primary}
              />
              {/* House Main Body <main> */}
              <rect
                x="-66"
                y="-2"
                width="132"
                height="50"
                rx="6"
                fill="#1e293b"
                stroke={palette.secondary}
                strokeWidth="2.2"
              />
              {/* Modern Architectural Roof <header> */}
              <polygon
                points="-76,0 0,-42 76,0"
                fill={palette.primary}
                stroke="#fde68a"
                strokeWidth="1.8"
              />
              {/* Warm Illuminated Smart Windows & Door */}
              <rect
                x="-50"
                y="10"
                width="26"
                height="20"
                rx="3"
                fill="#fde047"
                opacity={0.78 + Math.sin(currentTime * 4) * 0.2}
              />
              <rect
                x="24"
                y="10"
                width="26"
                height="20"
                rx="3"
                fill="#fde047"
                opacity={0.78 + Math.cos(currentTime * 4) * 0.2}
              />
              <rect
                x="-11"
                y="14"
                width="22"
                height="34"
                rx="3"
                fill={palette.secondary}
              />
              {/* Floating Semantic Blueprint Label */}
              <rect
                x="-64"
                y="-64"
                width="128"
                height="18"
                rx="9"
                fill="rgba(15, 23, 42, 0.9)"
                stroke={palette.secondary}
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="-51"
                textAnchor="middle"
                fill="#ecfdf5"
                fontSize="10.5"
                fontWeight="800"
                fontFamily="monospace"
              >
                {afterPill.slice(0, 22)}
              </text>
            </g>
          )}
        </g>
      </svg>

      {/* Top HUD Pill */}
      <div
        style={{
          position: "absolute",
          top: "9px",
          left: "12px",
          right: "12px",
          zIndex: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            padding: "3px 10px",
            borderRadius: "999px",
            background: "rgba(9, 12, 20, 0.84)",
            border: `1px solid ${palette.primary}99`,
            fontFamily: "var(--font-mono)",
            fontSize: "10.5px",
            fontWeight: 800,
            color: "#ffffff",
          }}
        >
          ● ANIMASI LIVE // {lessonNumberLabel}
        </span>
        <span
          style={{
            padding: "3px 10px",
            borderRadius: "999px",
            background: isBeforeProblem
              ? "rgba(127, 29, 29, 0.88)"
              : "rgba(6, 78, 59, 0.88)",
            border: isBeforeProblem ? "1px solid #f87171" : "1px solid #34d399",
            fontFamily: "var(--font-mono)",
            fontSize: "10.5px",
            fontWeight: 800,
            color: isBeforeProblem ? "#fecaca" : "#a7f3d0",
          }}
        >
          {isBeforeProblem
            ? "❌ SEBELUM: TANPA MATERI INI"
            : isTransformed
              ? "✅ SESUDAH: RUMAH WEB KOKOH"
              : `⚔️ ${animeMeta.heroBadge}`}
        </span>
      </div>
    </div>
  );
}

/* ── 3. Interactive Moving Perumpamaan & "Rumah Digital" Simulator (Act 2) ── */

export function MovingPerumpamaanStage({
  lessonSlug,
  courseSlug,
  animeMeta,
  analogy,
  palette,
  currentTime,
  visualFocus,
  onInteractSfx,
}: {
  lessonSlug: string;
  courseSlug: string;
  animeMeta: AnimeEpisodeMeta;
  analogy: AnalogyData;
  palette: CinemaPalette;
  currentTime: number;
  visualFocus: number;
  onInteractSfx?: () => void;
}) {
  const defaultKind = resolvePerumpamaanKind(lessonSlug, courseSlug);
  const [forceHouse3Pillar, setForceHouse3Pillar] = useState(false);
  const [manualStage, setManualStage] = useState<number | null>(null);

  // Hands-on interactive lab states inside the video stage
  const [houseHtmlOn, setHouseHtmlOn] = useState(true);
  const [houseCssOn, setHouseCssOn] = useState(true);
  const [houseJsOn, setHouseJsOn] = useState(true);
  const [bellCount, setBellCount] = useState(0);
  const [boxPreset, setBoxPreset] = useState<"auto" | "tight" | "medium" | "spacious">("auto");
  const [flexMode, setFlexMode] = useState<
    "auto" | "flex-start" | "center" | "space-between" | "space-around"
  >("auto");
  const [viewportPreset, setViewportPreset] = useState<"auto" | "desktop" | "tablet" | "mobile">(
    "auto"
  );
  const [smartClicks, setSmartClicks] = useState(0);

  const fireSfx = () => {
    onInteractSfx?.();
  };

  const activeKind: PerumpamaanKind = forceHouse3Pillar ? "HOUSE_3_PILLARS" : defaultKind;
  // Stage 1..3 driven by narrator cue (or manual click override)
  const stageNum = manualStage ?? (visualFocus >= 1 && visualFocus <= 3 ? visualFocus : 3);

  // Smooth continuous oscillation helpers driven by currentTime (with rich non-zero phase at t=0)
  const wave = Math.sin(currentTime * 3.2 + 0.8);
  const wave01 = (Math.sin(currentTime * 2.6 + 0.5) + 1) * 0.5;
  const cycle01 = ((currentTime * 0.42) % 1 + 1) % 1;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        borderRadius: "20px",
        overflow: "hidden",
        background: "linear-gradient(180deg, #0b101d 0%, #0f172a 100%)",
        border: `1.5px solid ${palette.primary}88`,
        boxShadow: "0 16px 38px rgba(0, 0, 0, 0.42)",
        marginBottom: "14px",
      }}
    >
      {/* Top Interactive Mode Switcher: Simulasi Materi <-> Rumah Web 3 Pilar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "8px 12px",
          background: "rgba(15, 23, 42, 0.95)",
          borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            onClick={() => setForceHouse3Pillar(false)}
            style={{
              padding: "4px 10px",
              borderRadius: "999px",
              border: !forceHouse3Pillar
                ? `1px solid ${palette.primary}`
                : "1px solid rgba(148,163,184,0.28)",
              background: !forceHouse3Pillar ? palette.surfaceTint : "transparent",
              color: !forceHouse3Pillar ? "#ffffff" : "#94a3b8",
              fontFamily: "var(--font-mono)",
              fontSize: "11px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            🎯 Simulasi Materi
          </button>
          {defaultKind !== "HOUSE_3_PILLARS" && (
            <button
              type="button"
              onClick={() => setForceHouse3Pillar(true)}
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                border: forceHouse3Pillar
                  ? `1px solid ${palette.secondary}`
                  : "1px solid rgba(148,163,184,0.28)",
                background: forceHouse3Pillar ? "rgba(56,189,248,0.2)" : "transparent",
                color: forceHouse3Pillar ? "#ffffff" : "#94a3b8",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              🏠 Perumpamaan Rumah 3 Pilar
            </button>
          )}
        </div>

        {/* Step Replay Pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          {[
            { id: null, label: "Auto" },
            { id: 1, label: "1" },
            { id: 2, label: "2" },
            { id: 3, label: "3" },
          ].map((btn) => {
            const isSelected = manualStage === btn.id;
            return (
              <button
                key={String(btn.id)}
                type="button"
                onClick={() => setManualStage(btn.id)}
                style={{
                  padding: "3px 8px",
                  borderRadius: "999px",
                  border: isSelected
                    ? `1px solid ${palette.secondary}`
                    : "1px solid rgba(255,255,255,0.14)",
                  background: isSelected ? palette.secondary : "rgba(255,255,255,0.05)",
                  color: isSelected ? "#090d16" : "#cbd5e1",
                  fontFamily: "var(--font-mono)",
                  fontSize: "10.5px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 60fps Animated SVG Visual Metaphor Canvas */}
      <svg
        viewBox="0 0 560 228"
        width="100%"
        height="228"
        aria-label={`Simulasi visual bergerak: ${analogy.metaphorTitle}`}
        style={{ display: "block" }}
      >
        {/* Subtle Blueprint Grid Background */}
        <rect x="0" y="0" width="560" height="228" fill="#090e1a" />
        {[70, 140, 210, 280, 350, 420, 490].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="228" stroke="#1e293b" strokeWidth="1" />
        ))}
        {[55, 110, 165].map((y) => (
          <line key={y} x1="0" y1={y} x2="560" y2={y} stroke="#1e293b" strokeWidth="1" />
        ))}

        {/* 1. PERUMPAMAAN RUMAH DIGITAL 3 PILAR (HTML Rangka + CSS Cat + JS Listrik) */}
        {activeKind === "HOUSE_3_PILLARS" && (() => {
          const showCss = houseCssOn && stageNum >= 2;
          const showJs = houseJsOn && stageNum >= 3;
          return (
            <g>
              {/* Ground Plot */}
              <rect x="40" y="192" width="480" height="12" rx="6" fill="#1e293b" />
              {/* Foundation Slab */}
              <rect
                x="145"
                y="176"
                width="270"
                height="16"
                rx="4"
                fill={houseHtmlOn ? "#f97316" : "#334155"}
                stroke="#fed7aa"
                strokeWidth="1.5"
              />
              <text x="280" y="188" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800" fontFamily="monospace">
                PONDASI &lt;html&gt;
              </text>

              {houseHtmlOn ? (
                <>
                  {/* Walls & Structural Pillars (<main> & <section>) */}
                  <rect
                    x="162"
                    y="92"
                    width="236"
                    height="84"
                    rx="6"
                    fill={showCss ? "#312e81" : "#1f2937"}
                    stroke={showCss ? "#c084fc" : "#fb923c"}
                    strokeWidth="2.5"
                  />

                  {/* Roof (<header>) */}
                  <polygon
                    points={`142,94 280,${(34 + (stageNum === 1 ? wave * 2 : 0)).toFixed(1)} 418,94`}
                    fill={showCss ? "#7c3aed" : "#9a3412"}
                    stroke="#fde68a"
                    strokeWidth="2"
                  />
                  <text x="280" y="80" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800" fontFamily="monospace">
                    ATAP &lt;header&gt;
                  </text>

                  {/* Windows & Smart Door */}
                  <rect
                    x="184"
                    y="112"
                    width="48"
                    height="36"
                    rx="5"
                    fill={showJs ? "#fde047" : showCss ? "#38bdf8" : "#0f172a"}
                    stroke="#e2e8f0"
                    strokeWidth="1.8"
                  />
                  <rect
                    x="328"
                    y="112"
                    width="48"
                    height="36"
                    rx="5"
                    fill={showJs ? "#fde047" : showCss ? "#38bdf8" : "#0f172a"}
                    stroke="#e2e8f0"
                    strokeWidth="1.8"
                  />
                  {/* Sliding Smart Door (<nav> / JS Action) */}
                  <rect x="256" y="116" width="48" height="60" rx="4" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
                  <rect
                    x={showJs ? 256 + (bellCount % 2 === 1 ? 20 : wave01 * 20) : 256}
                    y="116"
                    width="28"
                    height="60"
                    rx="3"
                    fill={showCss ? "#ec4899" : "#fb923c"}
                  />
                </>
              ) : (
                <g>
                  <rect
                    x="162"
                    y="92"
                    width="236"
                    height="84"
                    rx="6"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2"
                    strokeDasharray="6 5"
                  />
                  <text x="280" y="134" textAnchor="middle" fill="#fca5a5" fontSize="12" fontWeight="900" fontFamily="monospace">
                    ⚠️ TANPA HTML: RUANGAN RUNTUH!
                  </text>
                </g>
              )}

              {/* Stage 2: Moving CSS Paint Brush */}
              {showCss && stageNum === 2 && houseHtmlOn && (
                <g transform={`translate(${(190 + wave01 * 170).toFixed(1)}, 66) rotate(-22)`}>
                  <rect x="0" y="0" width="34" height="10" rx="3" fill="#38bdf8" />
                  <rect x="-12" y="-3" width="14" height="16" rx="3" fill="#f472b6" />
                </g>
              )}

              {/* Stage 3: Moving JS Electricity Wire & Lightning Sparks */}
              {showJs && houseHtmlOn && (
                <g
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setBellCount((c) => c + 1);
                    fireSfx();
                  }}
                >
                  <path
                    d="M52 152 L162 152"
                    stroke="#facc15"
                    strokeWidth="3"
                    className="jch-energy-dash"
                  />
                  <circle cx={60 + cycle01 * 98} cy="152" r="6" fill="#fde047" />
                  <rect x="30" y="130" width="64" height="40" rx="8" fill="#1e293b" stroke="#facc15" strokeWidth="2" />
                  <text x="62" y="149" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="800" fontFamily="monospace">
                    🔔 BEL JS
                  </text>
                  <text x="62" y="162" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800" fontFamily="monospace">
                    {bellCount > 0 ? `Klik #${bellCount}` : "KLIK!"}
                  </text>
                </g>
              )}

              {/* Pillar Legend Badges */}
              <text x="478" y="64" textAnchor="middle" fill={houseHtmlOn ? "#fb923c" : "#64748b"} fontSize="11" fontWeight="800" fontFamily="monospace">
                1. HTML = Rangka
              </text>
              <text x="478" y="86" textAnchor="middle" fill={showCss ? "#c084fc" : "#64748b"} fontSize="11" fontWeight="800" fontFamily="monospace">
                2. CSS = Cat/Gaya
              </text>
              <text x="478" y="108" textAnchor="middle" fill={showJs ? "#facc15" : "#64748b"} fontSize="11" fontWeight="800" fontFamily="monospace">
                3. JS = Listrik
              </text>
            </g>
          );
        })()}

        {/* 2. STRUKTUR DASAR HTML (<head> Menara Kontrol vs <body> Ruang Tamu) */}
        {activeKind === "HEAD_VS_BODY" && (
          <g>
            {/* Browser Tab Floating Above */}
            <rect x="170" y="12" width="220" height="24" rx="7" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="280" y="28" textAnchor="middle" fill="#bae6fd" fontSize="11" fontWeight="800" fontFamily="monospace">
              🌐 Tab: Profil Rumah Digital
            </text>
            {/* Radar Signal from <head> to Browser Tab */}
            <line x1="280" y1="68" x2="280" y2="36" stroke="#38bdf8" strokeWidth="2.5" className="jch-energy-dash" />

            {/* Attic Control Room: <head> */}
            <polygon points="130,96 280,46 430,96" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
            <text x="280" y="86" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="800" fontFamily="monospace">
              MENARA &lt;head&gt; (UTF-8 &amp; Judul Tab)
            </text>

            {/* Showroom Floor: <body> */}
            <rect x="144" y="102" width="272" height="104" rx="8" fill="#1e293b" stroke="#f97316" strokeWidth="2.5" />
            <text x="280" y="124" textAnchor="middle" fill="#fdba74" fontSize="12" fontWeight="800" fontFamily="monospace">
              RUANG PAMER &lt;body&gt; (Tampil di Layar!)
            </text>
            <rect x="172" y="136" width="124" height="52" rx="6" fill="#0f172a" stroke="#34d399" strokeWidth="1.5" />
            <text x="234" y="159" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">
              Halo Pengunjung!
            </text>
            <text x="234" y="176" textAnchor="middle" fill="#94a3b8" fontSize="10">
              Konten terlihat nyata
            </text>
            {/* Walking Visitor Dot */}
            <circle cx={330 + wave * 28} cy="164" r="11" fill="#fb923c" />
            <text x={330 + wave * 28} y="168" textAnchor="middle" fill="#090d16" fontSize="11" fontWeight="900">
              👀
            </text>
          </g>
        )}

        {/* 3. HEADING HIERARCHY (Gedung / Koran Bertingkat h1 -> h2 -> h3) */}
        {activeKind === "HEADING_TOWER" && (
          <g>
            {/* Moving Eye-Scanner Beam */}
            <rect
              x="92"
              y={24 + cycle01 * 165}
              width="376"
              height="16"
              fill={palette.secondary}
              opacity="0.18"
            />
            {/* Floor 1 Top: <h1> */}
            <rect
              x="110"
              y="26"
              width="340"
              height="48"
              rx="10"
              fill={stageNum === 1 ? "#431407" : "#1e293b"}
              stroke="#f97316"
              strokeWidth="2.5"
            />
            <text x="280" y="56" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="900">
              👑 &lt;h1&gt; JUDUL UTAMA GEDUNG
            </text>

            {/* Floor 2 Middle: <h2> */}
            <rect x="126" y="88" width="146" height="44" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <rect x="288" y="88" width="146" height="44" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="199" y="115" textAnchor="middle" fill="#bae6fd" fontSize="14" fontWeight="800">
              &lt;h2&gt; Sayap Kiri
            </text>
            <text x="361" y="115" textAnchor="middle" fill="#bae6fd" fontSize="14" fontWeight="800">
              &lt;h2&gt; Sayap Kanan
            </text>

            {/* Floor 3 Sub-rooms: <h3> */}
            {[134, 236, 338].map((rx, idx) => (
              <g key={rx}>
                <rect x={rx} y="148" width="88" height="38" rx="6" fill="#0f172a" stroke="#34d399" strokeWidth="1.5" />
                <text x={rx + 44} y="171" textAnchor="middle" fill="#a7f3d0" fontSize="11.5" fontWeight="700">
                  {`<h3> Ruang ${idx + 1}`}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* 4. PARAGRAF & STABILO BERGERAK (<p>, <strong>, <em>) */}
        {activeKind === "PARAGRAPH_STABILO" && (
          <g>
            <rect x="96" y="24" width="368" height="76" rx="10" fill="#1e293b" stroke="#f97316" strokeWidth="2" />
            <text x="118" y="50" fill="#cbd5e1" fontSize="13" fontFamily="monospace">
              &lt;p&gt; Alinea pertama punya ruang napas lega.
            </text>
            {/* Animated Highlighter Sweep over <strong> */}
            <rect
              x="118"
              y="60"
              width={40 + wave01 * 185}
              height="22"
              rx="4"
              fill="#facc15"
              opacity="0.32"
            />
            <text x="124" y="76" fill="#fde047" fontSize="13.5" fontWeight="900" fontFamily="monospace">
              &lt;strong&gt;Kata Kunci Penting!&lt;/strong&gt;
            </text>
            {/* Moving Highlighter Pen */}
            <g transform={`translate(${(158 + wave01 * 185).toFixed(1)}, 56) rotate(-28)`}>
              <rect x="0" y="0" width="28" height="9" rx="2" fill="#facc15" />
            </g>

            {/* Breathing Margin Gap Indicator */}
            <text x="280" y="118" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800" fontFamily="monospace">
              ↕ Jarak Jeda Otomatis Antar &lt;p&gt;
            </text>

            <rect
              x="96"
              y={128 + wave01 * 8}
              width="368"
              height="68"
              rx="10"
              fill="#1e293b"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <text x="118" y={166 + wave01 * 8} fill="#bae6fd" fontSize="13.5" fontStyle="italic" fontFamily="monospace">
              &lt;em&gt;Kalimat miring berintonasi khusus&lt;/em&gt;
            </text>
          </g>
        )}

        {/* 5. PINTU PORTAL TAUTAN (<a href>) */}
        {activeKind === "PORTAL_LINK" && (
          <g>
            {/* Home Island */}
            <rect x="58" y="64" width="144" height="114" rx="12" fill="#1e293b" stroke="#f97316" strokeWidth="2.2" />
            <text x="130" y="92" textAnchor="middle" fill="#fdba74" fontSize="12" fontWeight="800" fontFamily="monospace">
              🏠 beranda.html
            </text>
            <rect x="84" y="112" width="92" height="44" rx="8" fill="#0ea5e9" />
            <text x="130" y="138" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily="monospace">
              &lt;a href&gt; 🚪
            </text>

            {/* Portal Bridge + Teleporting Traveler Orb */}
            <path
              d="M202 132 Q280 78 358 132"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="4"
              className="jch-energy-dash"
            />
            <circle
              cx={202 + cycle01 * 156}
              cy={132 - Math.sin(cycle01 * Math.PI) * 34}
              r="10"
              fill="#fde047"
              stroke="#ffffff"
              strokeWidth="2"
            />

            {/* Destination Island */}
            <rect x="358" y="64" width="144" height="114" rx="12" fill="#1e293b" stroke="#34d399" strokeWidth="2.2" />
            <text x="430" y="92" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800" fontFamily="monospace">
              🎯 materi.html
            </text>
            <text x="430" y="138" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontFamily="monospace">
              rel=&quot;noopener&quot; 🛡️
            </text>
          </g>
        )}

        {/* 6. GALERI MUSEUM GAMBAR & SPEAKER ALT (<img src alt />) */}
        {activeKind === "GALLERY_IMG_ALT" && (
          <g>
            {/* Ornate Picture Frame */}
            <rect x="78" y="34" width="210" height="154" rx="12" fill="#1e293b" stroke="#f59e0b" strokeWidth="4" />
            <circle cx={136 + wave * 12} cy="74" r="16" fill="#fde047" />
            <polygon points="94,172 156,102 214,172" fill="#10b981" />
            <polygon points="164,172 222,114 274,172" fill="#059669" />
            <text x="183" y="206" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800" fontFamily="monospace">
              src=&quot;gunung.jpg&quot;
            </text>

            {/* Accessibility Speaker Card (alt="...") Broadcasting Soundwaves */}
            <rect x="328" y="58" width="176" height="110" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
            <text x="416" y="88" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="900" fontFamily="monospace">
              🔊 ATRIBUT alt=&quot;...&quot;
            </text>
            <text x="416" y="114" textAnchor="middle" fill="#e2e8f0" fontSize="11.5">
              &quot;Pemandangan gunung
            </text>
            <text x="416" y="132" textAnchor="middle" fill="#e2e8f0" fontSize="11.5">
              cerah di pagi hari&quot;
            </text>
            {[1, 2, 3].map((ring) => (
              <circle
                key={ring}
                cx="312"
                cy="112"
                r={8 + ((cycle01 * 28 + ring * 9) % 28)}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.6"
                opacity={0.7 - ring * 0.18}
              />
            ))}
          </g>
        )}

        {/* 7. KERANJANG BELANJA <ul> VS TANGGA RESEP <ol> */}
        {activeKind === "LIST_BASKET_STAIRS" && (
          <g>
            {/* Left: Unordered Basket <ul> */}
            <rect x="52" y="34" width="212" height="162" rx="12" fill="#1e293b" stroke="#f97316" strokeWidth="2" />
            <text x="158" y="60" textAnchor="middle" fill="#fdba74" fontSize="13" fontWeight="800" fontFamily="monospace">
              🛒 &lt;ul&gt; Bebas Urutan
            </text>
            {["• Roti Gandum", "• Susu Segar", "• Apel Merah"].map((item, i) => (
              <text
                key={item}
                x={84 + Math.sin(currentTime * 3 + i) * 6}
                y={96 + i * 32}
                fill="#ffffff"
                fontSize="13"
                fontWeight="700"
              >
                {item}
              </text>
            ))}

            {/* Right: Ordered Stairs <ol> */}
            <rect x="296" y="34" width="212" height="162" rx="12" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="402" y="60" textAnchor="middle" fill="#bae6fd" fontSize="13" fontWeight="800" fontFamily="monospace">
              🪜 &lt;ol&gt; Wajib Berurutan
            </text>
            {["1. Rebus Air", "2. Masukkan Mie", "3. Sajikan Hangat"].map((step, i) => {
              const activeIdx = Math.floor(cycle01 * 3);
              const lit = activeIdx === i;
              return (
                <g key={step}>
                  <rect
                    x={316 + i * 12}
                    y={76 + i * 34}
                    width="164"
                    height="26"
                    rx="6"
                    fill={lit ? "#0284c7" : "#0f172a"}
                    stroke="#38bdf8"
                    strokeWidth="1.4"
                  />
                  <text x={328 + i * 12} y={93 + i * 34} fill="#ffffff" fontSize="12" fontWeight="800">
                    {step}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* 8. PAPAN JADWAL BANDARA (<table>, <thead>, <tr>, <td>) */}
        {activeKind === "AIRPORT_TABLE" && (
          <g>
            <rect x="74" y="30" width="412" height="168" rx="12" fill="#0f172a" stroke="#f97316" strokeWidth="2.2" />
            <rect x="74" y="30" width="412" height="38" rx="10" fill="#ea580c" />
            <text x="145" y="54" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily="monospace">
              &lt;th&gt; HARI
            </text>
            <text x="285" y="54" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily="monospace">
              &lt;th&gt; MATERI
            </text>
            <text x="420" y="54" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily="monospace">
              &lt;th&gt; JAM
            </text>

            {/* Animated Row Scanner */}
            <rect
              x="82"
              y={76 + Math.floor(cycle01 * 3) * 38}
              width="396"
              height="32"
              rx="6"
              fill="#38bdf8"
              opacity="0.22"
            />
            {[
              ["Senin", "HTML Dasar", "08:00"],
              ["Rabu", "CSS Layout", "10:00"],
              ["Jumat", "JS Interaktif", "13:30"],
            ].map((row, rIdx) => (
              <g key={row[0]}>
                <text x="145" y={97 + rIdx * 38} textAnchor="middle" fill="#e2e8f0" fontSize="12.5" fontFamily="monospace">
                  {row[0]}
                </text>
                <text x="285" y={97 + rIdx * 38} textAnchor="middle" fill="#fde68a" fontSize="12.5" fontWeight="700" fontFamily="monospace">
                  {row[1]}
                </text>
                <text x="420" y={97 + rIdx * 38} textAnchor="middle" fill="#6ee7b7" fontSize="12.5" fontFamily="monospace">
                  {row[2]}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* 9. LOKET FORMULIR INTERAKTIF (<form>, <label>, <input>, <button>) */}
        {activeKind === "RECEPTION_FORM" && (
          <g>
            <rect x="68" y="34" width="256" height="160" rx="12" fill="#1e293b" stroke="#f97316" strokeWidth="2.2" />
            <text x="90" y="64" fill="#fdba74" fontSize="12" fontWeight="800" fontFamily="monospace">
              &lt;label for=&quot;email&quot;&gt;Email:&lt;/label&gt;
            </text>
            <rect x="90" y="76" width="210" height="36" rx="7" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <text x="102" y="99" fill="#ffffff" fontSize="13" fontFamily="monospace">
              {`alya@jchrimba.id`.slice(0, Math.max(4, Math.floor(cycle01 * 17)))}|
            </text>
            <rect x="90" y="128" width="128" height="38" rx="8" fill="#10b981" />
            <text x="154" y="152" textAnchor="middle" fill="#052e16" fontSize="12.5" fontWeight="900" fontFamily="monospace">
              📨 Kirim Data
            </text>

            {/* Flying Submitted Data Packet */}
            <path d="M324 114 L462 114" stroke="#34d399" strokeWidth="3" className="jch-energy-dash" />
            <rect
              x={330 + cycle01 * 110}
              y="98"
              width="36"
              height="26"
              rx="5"
              fill="#fde047"
            />
            <rect x="456" y="74" width="58" height="80" rx="10" fill="#0f172a" stroke="#34d399" strokeWidth="2" />
            <text x="485" y="118" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="800" fontFamily="monospace">
              SERVER
            </text>
          </g>
        )}

        {/* 10. RENOVASI CAT RUMAH CSS (apa-itu-css) */}
        {activeKind === "CSS_PAINT_HOUSE" && (
          <g>
            {/* Unpainted Left Base */}
            <rect x="148" y="92" width="264" height="94" rx="8" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
            <polygon points="132,94 280,32 428,94" fill="#475569" />

            {/* Animated Sweeping Painted Clip Overlay */}
            <clipPath id="cssPaintSweep">
              <rect x="128" y="24" width={60 + wave01 * 280} height="180" />
            </clipPath>
            <g clipPath="url(#cssPaintSweep)">
              <rect x="148" y="92" width="264" height="94" rx="8" fill="#4f46e5" stroke="#38bdf8" strokeWidth="2.5" />
              <polygon points="132,94 280,32 428,94" fill="#ec4899" stroke="#fde68a" strokeWidth="2" />
              <rect x="178" y="114" width="56" height="40" rx="8" fill="#bae6fd" />
              <rect x="326" y="114" width="56" height="40" rx="8" fill="#bae6fd" />
              <rect x="260" y="122" width="40" height="64" rx="6" fill="#fde047" />
            </g>

            {/* Sweeping Neon Roller Line */}
            <line
              x1={188 + wave01 * 280}
              y1="26"
              x2={188 + wave01 * 280}
              y2="196"
              stroke="#38bdf8"
              strokeWidth="4"
            />
            <text x="280" y="212" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontWeight="800" fontFamily="monospace">
              🖌️ Sapuan CSS mengubah rumah abu-abu kaku menjadi berwarna &amp; estetis!
            </text>
          </g>
        )}

        {/* 11. LASER SELECTOR 3 RUMAH (tag vs .class vs #id) */}
        {activeKind === "CSS_SELECTOR_LASER" && (
          <g>
            {[
              { x: 95, label: "<rumah>", sub: "Tag Biasa", hit: stageNum === 1 },
              { x: 245, label: ".unggulan", sub: "Class Klub", hit: stageNum === 1 || stageNum === 2 },
              { x: 395, label: "#utama", sub: "ID Spesial", hit: stageNum === 1 || stageNum === 3 },
            ].map((h) => (
              <g key={h.label}>
                {h.hit && (
                  <line
                    x1="280"
                    y1="18"
                    x2={h.x + 35}
                    y2="86"
                    stroke={stageNum === 3 ? "#facc15" : "#38bdf8"}
                    strokeWidth="3"
                    className="jch-energy-dash"
                  />
                )}
                <polygon
                  points={`${h.x - 10},92 ${h.x + 35},56 ${h.x + 80},92`}
                  fill={h.hit ? "#8b5cf6" : "#334155"}
                />
                <rect
                  x={h.x}
                  y="92"
                  width="70"
                  height="68"
                  rx="6"
                  fill={h.hit ? "#1e1b4b" : "#1e293b"}
                  stroke={h.hit ? "#38bdf8" : "#475569"}
                  strokeWidth="2.5"
                />
                <text x={h.x + 35} y="130" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="800" fontFamily="monospace">
                  {h.label}
                </text>
                <text x={h.x + 35} y="180" textAnchor="middle" fill="#cbd5e1" fontSize="11">
                  {h.sub}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* 12. DENAH RUANGAN BOX MODEL 4 LAPIS MENGEMBANG LIVE */}
        {activeKind === "BOX_MODEL_ROOM" && (() => {
          const factor =
            boxPreset === "tight"
              ? 0.08
              : boxPreset === "medium"
                ? 0.52
                : boxPreset === "spacious"
                  ? 1
                  : wave01;
          return (
            <g>
              {/* Neighbor Blocks Pushed Outward by Margin */}
              <rect x={36 - factor * 18} y="76" width="44" height="76" rx="6" fill="#334155" />
              <rect x={480 + factor * 18} y="76" width="44" height="76" rx="6" fill="#334155" />

              {/* Margin Layer */}
              <rect
                x={118 - factor * 22}
                y={24 - factor * 8}
                width={324 + factor * 44}
                height={176 + factor * 16}
                rx="14"
                fill="rgba(249, 115, 22, 0.14)"
                stroke="#f97316"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <text x="280" y="42" textAnchor="middle" fill="#fdba74" fontSize="11" fontWeight="800" fontFamily="monospace">
                {`MARGIN: ${Math.round(8 + factor * 24)}px (Jarak Luar Antar Rumah)`}
              </text>

              {/* Border + Padding Layer */}
              <rect
                x={156 - factor * 12}
                y={52 - factor * 5}
                width={248 + factor * 24}
                height={122 + factor * 10}
                rx="10"
                fill="rgba(16, 185, 129, 0.2)"
                stroke="#38bdf8"
                strokeWidth="4"
              />
              <text x="280" y="72" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="800" fontFamily="monospace">
                {`PADDING: ${Math.round(6 + factor * 22)}px (Ruang Napas Dalam)`}
              </text>

              {/* Content Core */}
              <rect x="212" y="88" width="136" height="54" rx="8" fill="#312e81" stroke="#c084fc" strokeWidth="2" />
              <text x="280" y="120" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900" fontFamily="monospace">
                ISI CONTENT
              </text>
            </g>
          );
        })()}

        {/* 13. REL MAGNETIS FLEXBOX (display: flex + justify-content) */}
        {activeKind === "FLEXBOX_RAIL" && (() => {
          const getItemX = (idx: number): number => {
            if (flexMode === "flex-start") return 74 + idx * 96;
            if (flexMode === "center") return 140 + idx * 98;
            if (flexMode === "space-between") return 74 + idx * 162;
            if (flexMode === "space-around") return 98 + idx * 138;
            const compactX = 82 + idx * 96;
            const spreadX = 82 + idx * 154;
            return compactX + (spreadX - compactX) * wave01;
          };
          const activeLabel = flexMode === "auto" ? "space-between" : flexMode;
          return (
            <g>
              <rect x="54" y="48" width="452" height="132" rx="14" fill="#1e1b4b" stroke="#8b5cf6" strokeWidth="2.5" />
              <line x1="74" y1="114" x2="486" y2="114" stroke="#38bdf8" strokeWidth="3" className="jch-energy-dash" />

              {[0, 1, 2].map((idx) => (
                <g key={idx} transform={`translate(${getItemX(idx).toFixed(1)}, 78)`}>
                  <rect width="88" height="72" rx="10" fill="#6d28d9" stroke="#bae6fd" strokeWidth="2" />
                  <text x="44" y="41" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900" fontFamily="monospace">
                    {`Item ${idx + 1}`}
                  </text>
                </g>
              ))}
              <text x="280" y="204" textAnchor="middle" fill="#bae6fd" fontSize="11.5" fontWeight="800" fontFamily="monospace">
                {`🧲 display: flex; justify-content: ${activeLabel};`}
              </text>
            </g>
          );
        })()}

        {/* 14. LAYAR MORPHING RESPONSIF (Desktop 3 Kolom <-> Tablet 2 Kolom <-> HP 1 Kolom) */}
        {activeKind === "RESPONSIVE_VIEWPORT" && (() => {
          const frameW =
            viewportPreset === "desktop"
              ? 430
              : viewportPreset === "tablet"
                ? 304
                : viewportPreset === "mobile"
                  ? 184
                  : 180 + wave01 * 250;
          const frameX = 280 - frameW / 2;
          const isMobile = frameW < 245;
          const isTablet = frameW >= 245 && frameW < 355;
          return (
            <g>
              <rect
                x={frameX}
                y="24"
                width={frameW}
                height="174"
                rx="14"
                fill="#0f172a"
                stroke={isMobile ? "#34d399" : isTablet ? "#facc15" : "#38bdf8"}
                strokeWidth="3"
              />
              <text x="280" y="46" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="900" fontFamily="monospace">
                {isMobile
                  ? "📱 LAYAR HP (@media <= 768px: 1 Kolom)"
                  : isTablet
                    ? "📟 TABLET (2 Kolom + Wrap)"
                    : "🖥️ LAYAR DESKTOP (3 Kolom Sejajar)"}
              </text>

              {[0, 1, 2].map((idx) => {
                let cardW = (frameW - 48) / 3;
                let cardH = 112;
                let cardX = frameX + 12 + idx * (cardW + 12);
                let cardY = 62;
                if (isMobile) {
                  cardW = frameW - 32;
                  cardH = 34;
                  cardX = frameX + 16;
                  cardY = 58 + idx * 42;
                } else if (isTablet) {
                  cardW = idx < 2 ? (frameW - 36) / 2 : frameW - 24;
                  cardH = 54;
                  cardX = idx < 2 ? frameX + 12 + idx * (cardW + 12) : frameX + 12;
                  cardY = idx < 2 ? 60 : 126;
                }
                return (
                  <rect
                    key={idx}
                    x={cardX}
                    y={cardY}
                    width={cardW}
                    height={cardH}
                    rx="7"
                    fill="#4f46e5"
                    stroke="#bae6fd"
                    strokeWidth="1.5"
                  />
                );
              })}
            </g>
          );
        })()}

        {/* 15. BRANKAS CONST VS PAPAN SKOR LET (js-variabel) */}
        {activeKind === "JS_VAULT_SCORE" && (
          <g>
            {/* Left: Locked const Vault */}
            <rect x="64" y="44" width="192" height="140" rx="14" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
            <text x="160" y="74" textAnchor="middle" fill="#bae6fd" fontSize="13" fontWeight="900" fontFamily="monospace">
              🔒 const NAMA
            </text>
            <rect x="92" y="94" width="136" height="44" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="160" y="121" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800" fontFamily="monospace">
              &quot;Alya&quot; (Tetap)
            </text>

            {/* Right: Dynamic Ticking let Scoreboard */}
            <rect x="304" y="44" width="192" height="140" rx="14" fill="#1e293b" stroke="#facc15" strokeWidth="2.5" />
            <text x="400" y="74" textAnchor="middle" fill="#fde047" fontSize="13" fontWeight="900" fontFamily="monospace">
              🔄 let skor
            </text>
            <rect x="332" y="94" width="136" height="52" rx="8" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
            <text x="400" y="128" textAnchor="middle" fill="#fde047" fontSize="24" fontWeight="900" fontFamily="monospace">
              {10 + Math.floor(cycle01 * 9) * 10}
            </text>
          </g>
        )}

        {/* 16. MESIN PABRIK OTOMATIS FUNCTION (input -> proses -> return) */}
        {activeKind === "JS_FACTORY_MACHINE" && (
          <g>
            <line x1="48" y1="122" x2="512" y2="122" stroke="#475569" strokeWidth="6" />
            {/* Input Parameter Orb */}
            <circle cx={64 + cycle01 * 120} cy="108" r="14" fill="#38bdf8" />
            <text x="115" y="78" textAnchor="middle" fill="#bae6fd" fontSize="11.5" fontWeight="800" fontFamily="monospace">
              Parameter (Input)
            </text>

            {/* Central Spinning Function Reactor */}
            <rect x="204" y="54" width="152" height="122" rx="16" fill="#1e293b" stroke="#facc15" strokeWidth="3" />
            <circle
              cx="280"
              cy="115"
              r="28"
              fill="none"
              stroke="#facc15"
              strokeWidth="5"
              strokeDasharray="10 6"
              className="jch-aura-spin"
            />
            <text x="280" y="42" textAnchor="middle" fill="#fde047" fontSize="12" fontWeight="900" fontFamily="monospace">
              ⚙️ function hitung()
            </text>

            {/* Output Return Star/Box */}
            <rect x={374 + cycle01 * 105} y="92" width="32" height="32" rx="6" fill="#10b981" stroke="#fde68a" strokeWidth="2" />
            <text x="445" y="78" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="800" fontFamily="monospace">
              Hasil return ✨
            </text>
          </g>
        )}

        {/* 17. PALANG GERBANG PINTAR IF / ELSE (js-kondisi) */}
        {activeKind === "JS_RAIL_GATE" && (() => {
          const isTrueBranch = wave >= 0;
          return (
            <g>
              <line x1="56" y1="116" x2="240" y2="116" stroke="#94a3b8" strokeWidth="5" />
              <line x1="240" y1="116" x2="466" y2="62" stroke={isTrueBranch ? "#10b981" : "#334155"} strokeWidth="5" />
              <line x1="240" y1="116" x2="466" y2="172" stroke={!isTrueBranch ? "#f59e0b" : "#334155"} strokeWidth="5" />

              {/* Sensor Diamond */}
              <polygon points="240,86 272,116 240,146 208,116" fill="#1e293b" stroke="#facc15" strokeWidth="2.5" />
              <text x="240" y="120" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="900" fontFamily="monospace">
                &gt;= 80?
              </text>

              {/* Moving Pod */}
              <circle
                cx={70 + cycle01 * 380}
                cy={cycle01 < 0.45 ? 116 : isTrueBranch ? 116 - (cycle01 - 0.45) * 96 : 116 + (cycle01 - 0.45) * 96}
                r="11"
                fill={isTrueBranch ? "#34d399" : "#fbbf24"}
              />
              <text x="455" y="48" textAnchor="end" fill="#6ee7b7" fontSize="12" fontWeight="800" fontFamily="monospace">
                ✅ Jalur if (true)
              </text>
              <text x="455" y="198" textAnchor="end" fill="#fcd34d" fontSize="12" fontWeight="800" fontFamily="monospace">
                🔄 Jalur else (false)
              </text>
            </g>
          );
        })()}

        {/* 18. SABUK KONVEYOR ARRAY & SCANNER LOOP (js-perulangan-array) */}
        {activeKind === "JS_ARRAY_CONVEYOR" && (() => {
          const activeSlot = Math.floor(cycle01 * 4);
          return (
            <g>
              {/* Moving Robotic Scanner Head */}
              <g transform={`translate(${108 + activeSlot * 98}, 26)`}>
                <rect x="-24" y="0" width="48" height="22" rx="6" fill="#facc15" />
                <polygon points="-18,22 18,22 34,76 -34,76" fill="rgba(250, 204, 21, 0.18)" />
              </g>

              {["Tugas A", "Tugas B", "Tugas C", "Tugas D"].map((item, idx) => (
                <g key={item} transform={`translate(${68 + idx * 98}, 98)`}>
                  <rect
                    width="82"
                    height="74"
                    rx="10"
                    fill={activeSlot === idx ? "#1e3a8a" : "#1e293b"}
                    stroke={activeSlot === idx ? "#facc15" : "#475569"}
                    strokeWidth="2.5"
                  />
                  <text x="41" y="28" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="800" fontFamily="monospace">
                    {`[${idx}]`}
                  </text>
                  <text x="41" y="52" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="800">
                    {item}
                  </text>
                </g>
              ))}
              <text x="280" y="204" textAnchor="middle" fill="#fde047" fontSize="11.5" fontWeight="800" fontFamily="monospace">
                🔄 Perulangan for...of memindai Array mulai indeks [0] otomatis!
              </text>
            </g>
          );
        })()}

        {/* 19. RUMAH PINTAR INTERAKTIF DOM & EVENT (js-dom, js-event, proyek-logika) */}
        {activeKind === "JS_SMART_HOUSE" && (() => {
          const lightsOn = smartClicks > 0 ? smartClicks % 2 === 1 : wave01 > 0.35;
          return (
            <g>
              {/* Left: Interactive Trigger Button / Remote */}
              <g
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setSmartClicks((c) => c + 1);
                  fireSfx();
                }}
              >
                <rect x="46" y="72" width="136" height="92" rx="14" fill="#1e293b" stroke="#facc15" strokeWidth="2.5" />
                <text x="114" y="98" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="800" fontFamily="monospace">
                  SAKELAR EVENT
                </text>
                <rect
                  x="68"
                  y={lightsOn ? 114 : 110}
                  width="92"
                  height="34"
                  rx="8"
                  fill={lightsOn ? "#10b981" : "#334155"}
                />
                <text x="114" y={lightsOn ? 135 : 131} textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily="monospace">
                  {lightsOn ? "⚡ AKTIF!" : "KLIK TOMBOL"}
                </text>
              </g>

              {/* Wire Carrying Live Pulse to Smart House */}
              <path d="M182 122 L292 122" stroke="#facc15" strokeWidth="3.5" className="jch-energy-dash" />
              <circle cx={186 + cycle01 * 102} cy="122" r="6" fill="#fde047" />

              {/* Right: Smart Connected Digital House + Task Display */}
              <polygon points="282,92 396,38 510,92" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
              <rect x="296" y="92" width="200" height="94" rx="8" fill="#1e293b" stroke="#34d399" strokeWidth="2.5" />
              <rect
                x="316"
                y="110"
                width="68"
                height="42"
                rx="6"
                fill={lightsOn ? "#fde047" : "#0f172a"}
              />
              <rect x="400" y="108" width="80" height="62" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="440" y="132" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="800" fontFamily="monospace">
                {smartClicks > 0 ? `✓ Klik #${smartClicks}` : lightsOn ? "✓ Tugas Baru" : "• Siaga..."}
              </text>
              <text x="440" y="152" textAnchor="middle" fill="#bae6fd" fontSize="10" fontFamily="monospace">
                textContent
              </text>
            </g>
          );
        })()}
      </svg>

      {/* Interactive Hands-On Parameter Strip + Live Phase Explanation */}
      <div
        style={{
          padding: "7px 12px",
          background: "rgba(9, 13, 22, 0.94)",
          borderTop: "1px solid rgba(148, 163, 184, 0.16)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
          fontSize: "11.5px",
          color: "#cbd5e1",
        }}
      >
        {activeKind === "HOUSE_3_PILLARS" ? (
          <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => {
                setHouseHtmlOn((v) => !v);
                fireSfx();
              }}
              style={{
                padding: "2px 8px",
                borderRadius: "999px",
                border: houseHtmlOn ? "1px solid #f97316" : "1px solid #475569",
                background: houseHtmlOn ? "rgba(249,115,22,0.22)" : "transparent",
                color: houseHtmlOn ? "#fed7aa" : "#94a3b8",
                fontFamily: "var(--font-mono)",
                fontSize: "10.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              🧱 Rangka HTML: {houseHtmlOn ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => {
                setHouseCssOn((v) => !v);
                fireSfx();
              }}
              style={{
                padding: "2px 8px",
                borderRadius: "999px",
                border: houseCssOn ? "1px solid #a855f7" : "1px solid #475569",
                background: houseCssOn ? "rgba(168,85,247,0.22)" : "transparent",
                color: houseCssOn ? "#e9d5ff" : "#94a3b8",
                fontFamily: "var(--font-mono)",
                fontSize: "10.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              🎨 Cat CSS: {houseCssOn ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => {
                setHouseJsOn((v) => !v);
                fireSfx();
              }}
              style={{
                padding: "2px 8px",
                borderRadius: "999px",
                border: houseJsOn ? "1px solid #facc15" : "1px solid #475569",
                background: houseJsOn ? "rgba(250,204,21,0.18)" : "transparent",
                color: houseJsOn ? "#fef08a" : "#94a3b8",
                fontFamily: "var(--font-mono)",
                fontSize: "10.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ⚡ Listrik JS: {houseJsOn ? "ON" : "OFF"}
            </button>
          </div>
        ) : activeKind === "FLEXBOX_RAIL" ? (
          <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
            {(["auto", "flex-start", "center", "space-between", "space-around"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setFlexMode(m);
                  fireSfx();
                }}
                style={{
                  padding: "2px 7px",
                  borderRadius: "999px",
                  border: flexMode === m ? `1px solid ${palette.secondary}` : "1px solid #334155",
                  background: flexMode === m ? "rgba(56,189,248,0.2)" : "transparent",
                  color: flexMode === m ? "#ffffff" : "#94a3b8",
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {m}
              </button>
            ))}
          </div>
        ) : activeKind === "BOX_MODEL_ROOM" ? (
          <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
            {[
              { id: "auto", label: "Auto" },
              { id: "tight", label: "Sempit" },
              { id: "medium", label: "Sedang" },
              { id: "spacious", label: "Lega" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setBoxPreset(p.id as typeof boxPreset);
                  fireSfx();
                }}
                style={{
                  padding: "2px 8px",
                  borderRadius: "999px",
                  border: boxPreset === p.id ? `1px solid ${palette.primary}` : "1px solid #334155",
                  background: boxPreset === p.id ? palette.surfaceTint : "transparent",
                  color: boxPreset === p.id ? "#ffffff" : "#94a3b8",
                  fontFamily: "var(--font-mono)",
                  fontSize: "10.5px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : activeKind === "RESPONSIVE_VIEWPORT" ? (
          <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
            {[
              { id: "auto", label: "🔄 Auto" },
              { id: "desktop", label: "🖥️ Desktop" },
              { id: "tablet", label: "📟 Tablet" },
              { id: "mobile", label: "📱 HP" },
            ].map((vp) => (
              <button
                key={vp.id}
                type="button"
                onClick={() => {
                  setViewportPreset(vp.id as typeof viewportPreset);
                  fireSfx();
                }}
                style={{
                  padding: "2px 8px",
                  borderRadius: "999px",
                  border: viewportPreset === vp.id ? `1px solid ${palette.secondary}` : "1px solid #334155",
                  background: viewportPreset === vp.id ? "rgba(56,189,248,0.2)" : "transparent",
                  color: viewportPreset === vp.id ? "#ffffff" : "#94a3b8",
                  fontFamily: "var(--font-mono)",
                  fontSize: "10.5px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {vp.label}
              </button>
            ))}
          </div>
        ) : activeKind === "JS_SMART_HOUSE" ? (
          <button
            type="button"
            onClick={() => {
              setSmartClicks((c) => c + 1);
              fireSfx();
            }}
            style={{
              padding: "2px 10px",
              borderRadius: "999px",
              border: "1px solid #facc15",
              background: "rgba(250,204,21,0.18)",
              color: "#fef08a",
              fontFamily: "var(--font-mono)",
              fontSize: "10.5px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ⚡ Uji Klik Sakelar Event ({smartClicks})
          </button>
        ) : (
          <span>
            🎬 <strong style={{ color: "#fde68a" }}>{analogy.metaphorTitle}</strong>
          </span>
        )}

        <span style={{ fontFamily: "var(--font-mono)", color: palette.secondary, fontWeight: 700 }}>
          {animeMeta.shortHeroCall} · Tahap {stageNum}/3
        </span>
      </div>
    </div>
  );
}

/* ── 4. Canvas Procedural Motion Helper for .webm Video Export ────────── */

export function drawProceduralMotionOnCanvas(
  ctx: CanvasRenderingContext2D,
  currentTime: number,
  sceneKind: VideoSceneKind,
  visualFocus: number,
  primary: string,
  secondary: string
): void {
  if (sceneKind !== "INTRO" && sceneKind !== "ANALOGY") return;

  const wave01 = (Math.sin(currentTime * 3) + 1) * 0.5;
  const hx = sceneKind === "INTRO" ? 965 : 290;
  const hy = sceneKind === "INTRO" ? 210 : 395;

  // Draw animated "Rumah Web" miniature on exported .webm frames
  ctx.fillStyle = visualFocus === 1 && sceneKind === "INTRO" ? "#374151" : primary;
  ctx.fillRect(hx - 60, hy + 28, 120, 10);

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(hx - 50, hy - 18, 100, 46);
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2;
  ctx.strokeRect(hx - 50, hy - 18, 100, 46);

  // Illuminated pulsing windows
  ctx.fillStyle = wave01 > 0.4 ? "#fde047" : "#38bdf8";
  ctx.fillRect(hx - 36, hy - 6, 22, 18);
  ctx.fillRect(hx + 14, hy - 6, 22, 18);

  // Moving energy pulse bar connecting Hero -> House
  const pulseX = hx - 140 + Math.floor(wave01 * 75);
  ctx.fillStyle = "#fde68a";
  ctx.fillRect(pulseX, hy, 18, 5);
}
