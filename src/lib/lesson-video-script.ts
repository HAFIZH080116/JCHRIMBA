export type VideoSceneKind = "INTRO" | "CONCEPTS" | "CODE_WALKTHROUGH" | "CHALLENGE";

export interface LessonVideoScene {
  id: string;
  kind: VideoSceneKind;
  chapterLabel: string;
  headline: string;
  bullets: string[];
  codeLines: string[];
  narration: string;
  durationSec: number;
  startSec: number;
  endSec: number;
}

export interface LessonVideoStoryboard {
  lessonTitle: string;
  courseTitle: string;
  moduleTitle: string;
  disciplineTag: string;
  lessonNumberLabel: string;
  totalDurationSec: number;
  scenes: LessonVideoScene[];
}

export interface BuildStoryboardInput {
  lessonTitle: string;
  objective: string;
  markdownContent: string;
  codeExample?: string | null;
  courseSlug: string;
  courseTitle: string;
  moduleTitle: string;
  lessonIndex: number;
}

function stripMarkdownInline(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractConceptPoints(markdown: string, fallbackObjective: string): string[] {
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, "\n");
  const lines = withoutFences.split(/\r?\n/);

  const headings: string[] = [];
  const keySentences: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (/^#{2,3}\s+/.test(trimmed)) {
      const cleanHeading = stripMarkdownInline(trimmed);
      if (cleanHeading.length >= 4 && headings.length < 4) {
        headings.push(cleanHeading);
      }
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const cleanBullet = stripMarkdownInline(trimmed);
      if (cleanBullet.length >= 12 && cleanBullet.length <= 130 && keySentences.length < 4) {
        keySentences.push(cleanBullet);
      }
      continue;
    }

    if (!trimmed.startsWith("#") && !trimmed.startsWith(">") && !trimmed.startsWith("|")) {
      const cleanPara = stripMarkdownInline(trimmed);
      const firstSentence = cleanPara.split(/(?<=[.!?])\s+/)[0] ?? cleanPara;
      if (firstSentence.length >= 20 && firstSentence.length <= 140 && keySentences.length < 4) {
        keySentences.push(firstSentence);
      }
    }
  }

  const combined: string[] = [];
  for (const item of [...keySentences, ...headings]) {
    if (combined.length >= 3) break;
    const clipped = item.length > 110 ? `${item.slice(0, 107).trim()}...` : item;
    if (!combined.includes(clipped)) {
      combined.push(clipped);
    }
  }

  if (combined.length === 0) {
    combined.push(stripMarkdownInline(fallbackObjective));
  }

  return combined;
}

function normalizeCodeLines(codeExample: string | null | undefined, courseSlug: string): string[] {
  const raw = (codeExample ?? "").trim();
  if (!raw) {
    if (courseSlug.includes("css")) {
      return [
        ".kartu-studio {",
        "  padding: 1.25rem;",
        "  border: 1px solid #f25c2a;",
        "  border-radius: 8px;",
        "}",
      ];
    }
    if (courseSlug.includes("javascript")) {
      return [
        "const pesan = 'Halo Studio JCHRIMBA!';",
        "console.log(pesan);",
      ];
    }
    return [
      "<section class=\"materi\">",
      "  <h1>Belajar Web Modern</h1>",
      "  <p>Praktik langsung di browser.</p>",
      "</section>",
    ];
  }

  return raw
    .split(/\r?\n/)
    .slice(0, 12)
    .map((line) => (line.length > 66 ? `${line.slice(0, 63)}...` : line));
}

function getDisciplineLabel(courseSlug: string): string {
  const lower = courseSlug.toLowerCase();
  if (lower.includes("css")) return "CSS3 LAYOUT & STYLING";
  if (lower.includes("javascript")) return "JAVASCRIPT INTERAKTIF";
  if (lower.includes("proyek")) return "PROYEK INTEGRASI WEB";
  return "HTML5 SEMANTIK";
}

export function buildLessonVideoStoryboard(
  input: BuildStoryboardInput
): LessonVideoStoryboard {
  const cleanObjective = stripMarkdownInline(input.objective);
  const conceptPoints = extractConceptPoints(input.markdownContent, cleanObjective);
  const codeLines = normalizeCodeLines(input.codeExample, input.courseSlug);
  const disciplineTag = getDisciplineLabel(input.courseSlug);
  const lessonNumberLabel = `MATERI ${String(input.lessonIndex + 1).padStart(2, "0")}`;

  const codeExplain =
    input.courseSlug.includes("css")
      ? "Perhatikan selektor, properti, dan nilai gaya yang mengatur tampilan elemen secara presisi."
      : input.courseSlug.includes("javascript")
        ? "Perhatikan bagaimana variabel, logika, dan perintah dieksekusi berurutan oleh mesin JavaScript."
        : "Perhatikan struktur tag pembuka, atribut, dan hierarki elemen semantik pada contoh kode berikut.";

  const rawScenes: Array<Omit<LessonVideoScene, "startSec" | "endSec">> = [
    {
      id: "intro",
      kind: "INTRO",
      chapterLabel: "01 Pengantar",
      headline: input.lessonTitle,
      bullets: [cleanObjective],
      codeLines: [],
      narration: `Selamat datang di Studio JCHRIMBA. Pada materi ${input.lessonTitle}, sasaran utama kita adalah: ${cleanObjective}`,
      durationSec: 9,
    },
    {
      id: "concepts",
      kind: "CONCEPTS",
      chapterLabel: "02 Konsep Inti",
      headline: "Poin Penting yang Wajib Dipahami",
      bullets: conceptPoints,
      codeLines: [],
      narration: `Mari kita pahami konsep intinya. ${conceptPoints.join(". ")}`,
      durationSec: 12,
    },
    {
      id: "code",
      kind: "CODE_WALKTHROUGH",
      chapterLabel: "03 Bedah Kode",
      headline: "Demonstrasi Kode Baris demi Baris",
      bullets: [codeExplain],
      codeLines,
      narration: `Sekarang perhatikan demonstrasi penulisan kode berikut. ${codeExplain}`,
      durationSec: 15,
    },
    {
      id: "challenge",
      kind: "CHALLENGE",
      chapterLabel: "04 Praktik",
      headline: "Saatnya Uji di Editor & Tantangan!",
      bullets: [
        "Eksperimenkan contoh kode di panel Live Playground di bawah.",
        "Jawab Kuis Konsep untuk menguji pemahamanmu.",
        "Selesaikan Tantangan Praktik untuk meraih poin XP & sertifikat.",
      ],
      codeLines: [],
      narration:
        "Setelah menonton penjelasan ini, cobalah memodifikasi contoh kode di Live Playground di bawah, lalu taklukkan tantangan praktiknya!",
      durationSec: 8,
    },
  ];

  let cursor = 0;
  const scenes: LessonVideoScene[] = rawScenes.map((s) => {
    const startSec = cursor;
    const endSec = cursor + s.durationSec;
    cursor = endSec;
    return {
      ...s,
      startSec,
      endSec,
    };
  });

  return {
    lessonTitle: input.lessonTitle,
    courseTitle: input.courseTitle,
    moduleTitle: input.moduleTitle,
    disciplineTag,
    lessonNumberLabel,
    totalDurationSec: cursor,
    scenes,
  };
}

export function findSceneAtTime(
  storyboard: LessonVideoStoryboard,
  currentTimeSec: number
): { scene: LessonVideoScene; sceneIndex: number; sceneProgress: number } {
  const clamped = Math.max(0, Math.min(storyboard.totalDurationSec, currentTimeSec));
  for (let i = 0; i < storyboard.scenes.length; i++) {
    const sc = storyboard.scenes[i];
    if (!sc) continue;
    const isLast = i === storyboard.scenes.length - 1;
    if (clamped < sc.endSec || isLast) {
      const span = Math.max(0.1, sc.endSec - sc.startSec);
      const sceneProgress = Math.max(0, Math.min(1, (clamped - sc.startSec) / span));
      return { scene: sc, sceneIndex: i, sceneProgress };
    }
  }

  const fallback = storyboard.scenes[0]!;
  return { scene: fallback, sceneIndex: 0, sceneProgress: 0 };
}

export function formatVideoTimecode(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

