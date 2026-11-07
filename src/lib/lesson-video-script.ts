export type VideoSceneKind =
  | "INTRO"
  | "CONCEPTS"
  | "ANATOMY"
  | "CODE_WALKTHROUGH"
  | "CHALLENGE";

export interface ConceptCardItem {
  badge: string;
  title: string;
  detail: string;
}

export interface AnatomyCallout {
  token: string;
  role: string;
  desc: string;
  accent: string;
}

export interface AnnotatedCodeLine {
  text: string;
  explanation: string;
}

export interface LivePreviewMockup {
  mode: "BROWSER" | "CONSOLE";
  pageTitle: string;
  bgColor: string;
  accentColor: string;
  headingText: string;
  paragraphText: string;
  listItems: string[];
  buttonText: string | null;
  hasFormInput: boolean;
  hasTable: boolean;
  hasFlexLayout: boolean;
  consoleOutputs: string[];
}

export interface LessonVideoScene {
  id: string;
  kind: VideoSceneKind;
  chapterLabel: string;
  headline: string;
  bullets: string[];
  conceptCards: ConceptCardItem[];
  featuredSnippet: string;
  anatomyCallouts: AnatomyCallout[];
  codeLines: string[];
  annotatedLines: AnnotatedCodeLine[];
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
  floatingTokens: string[];
  previewMockup: LivePreviewMockup;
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
    .replace(/^\s*[-*+>]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtmlTags(raw: string): string {
  return raw.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function extractInlineTokens(markdown: string, courseSlug: string): string[] {
  const matches = Array.from(markdown.matchAll(/`([^`\n]{2,22})`/g)).map((m) => m[1]!.trim());
  const unique: string[] = [];
  for (const token of matches) {
    if (!unique.includes(token) && unique.length < 6) {
      unique.push(token);
    }
  }
  if (unique.length >= 3) return unique;

  if (courseSlug.includes("css")) {
    return ["selector", "color:", "display: flex", "padding", "border-radius"];
  }
  if (courseSlug.includes("javascript")) {
    return ["const", "let", "function()", "console.log()", "addEventListener"];
  }
  return ["<!DOCTYPE html>", "<html>", "<head>", "<body>", "<h1>"];
}

function extractConceptCards(
  markdown: string,
  fallbackObjective: string
): { bullets: string[]; cards: ConceptCardItem[] } {
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, "\n");
  const lines = withoutFences.split(/\r?\n/);

  const cards: ConceptCardItem[] = [];
  let currentHeading = "Intisari Materi";

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (/^#{2,3}\s+/.test(trimmed)) {
      currentHeading = stripMarkdownInline(trimmed);
      continue;
    }

    // Bullet with colon definition, e.g. - `<!DOCTYPE html>`: memberi tahu browser...
    if (/^[-*+]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const cleaned = stripMarkdownInline(trimmed);
      const colonIdx = cleaned.indexOf(":");
      if (colonIdx > 1 && colonIdx < 36 && cards.length < 3) {
        const term = cleaned.slice(0, colonIdx).trim();
        const desc = cleaned.slice(colonIdx + 1).trim();
        if (desc.length >= 8) {
          cards.push({
            badge: `KONSEP 0${cards.length + 1}`,
            title: term,
            detail: desc.length > 96 ? `${desc.slice(0, 93).trim()}...` : desc,
          });
          continue;
        }
      }
      if (cleaned.length >= 16 && cards.length < 3) {
        cards.push({
          badge: `KONSEP 0${cards.length + 1}`,
          title: currentHeading,
          detail: cleaned.length > 96 ? `${cleaned.slice(0, 93).trim()}...` : cleaned,
        });
      }
      continue;
    }

    if (!trimmed.startsWith("#") && !trimmed.startsWith("|")) {
      const cleanPara = stripMarkdownInline(trimmed);
      const firstSentence = cleanPara.split(/(?<=[.!?])\s+/)[0] ?? cleanPara;
      if (firstSentence.length >= 22 && cards.length < 3) {
        const alreadyHasHeading = cards.some((c) => c.title === currentHeading);
        if (!alreadyHasHeading || cards.length === 0) {
          cards.push({
            badge: `KONSEP 0${cards.length + 1}`,
            title: cards.length === 0 ? "Definisi Dasar" : currentHeading,
            detail:
              firstSentence.length > 100
                ? `${firstSentence.slice(0, 97).trim()}...`
                : firstSentence,
          });
        }
      }
    }
  }

  if (cards.length === 0) {
    cards.push({
      badge: "KONSEP 01",
      title: "Sasaran Utama",
      detail: fallbackObjective,
    });
  }

  const bullets = cards.map((c) => `${c.title}: ${c.detail}`);
  return { bullets, cards: cards.slice(0, 3) };
}

function extractAnatomyData(
  markdown: string,
  codeExample: string | null | undefined,
  courseSlug: string
): { snippet: string; callouts: AnatomyCallout[]; narration: string } {
  const fenceMatch = markdown.match(/```(?:html|css|javascript|js)?\s*([\s\S]*?)```/i);
  const rawFence = fenceMatch?.[1]?.trim() ?? (codeExample ?? "").trim();
  const nonEmptyLines = rawFence
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("//") && !l.startsWith("<!--") && !l.startsWith("/*"));

  const lowerSlug = courseSlug.toLowerCase();

  if (lowerSlug.includes("css")) {
    const ruleBlock = rawFence.match(/([.#a-zA-Z0-9_-]+)\s*\{\s*([a-zA-Z-]+)\s*:\s*([^;}\n]+);?/);
    const selector = ruleBlock?.[1] ?? "h1";
    const prop = ruleBlock?.[2] ?? "color";
    const val = (ruleBlock?.[3] ?? "#f25c2a").trim();
    const snippet = `${selector} {\n  ${prop}: ${val};\n}`;
    return {
      snippet,
      callouts: [
        {
          token: selector,
          role: "1. SELECTOR",
          desc: "Menentukan elemen HTML mana yang ditargetkan.",
          accent: "#f25c2a",
        },
        {
          token: prop,
          role: "2. PROPERTI",
          desc: "Aspek visual yang ingin diatur gayanya.",
          accent: "#38bdf8",
        },
        {
          token: val,
          role: "3. NILAI (VALUE)",
          desc: "Takaran atau warna spesifik yang diterapkan.",
          accent: "#10b981",
        },
      ],
      narration: `Mari kita bedah anatomi sintaks CSS ini. Pertama, selector ${selector} memilih elemen target. Kedua, properti ${prop} menentukan aspek tampilannya. Ketiga, nilai ${val} memberikan hasil visual yang presisi.`,
    };
  }

  if (lowerSlug.includes("javascript")) {
    const sampleLine =
      nonEmptyLines.find((l) => /^(const|let|function|if|for)\b/.test(l)) ??
      nonEmptyLines[0] ??
      'const pesan = "Halo Dunia";';
    const declMatch = sampleLine.match(/^(const|let)\s+([a-zA-Z0-9_$]+)\s*=\s*(.+?);?$/);
    if (declMatch) {
      const kw = declMatch[1]!;
      const ident = declMatch[2]!;
      const expr = declMatch[3]!.replace(/\/\/.*$/, "").trim();
      return {
        snippet: `${kw} ${ident} = ${expr};`,
        callouts: [
          {
            token: kw,
            role: "1. DEKLARASI",
            desc: kw === "const" ? "Mengunci referensi variabel tetap." : "Variabel yang nilainya bisa diperbarui.",
            accent: "#38bdf8",
          },
          {
            token: ident,
            role: "2. IDENTIFIER",
            desc: "Nama unik wadah data di memori program.",
            accent: "#f25c2a",
          },
          {
            token: expr.length > 22 ? `${expr.slice(0, 19)}...` : expr,
            role: "3. NILAI DATA",
            desc: "Isi atau ekspresi yang disimpan ke variabel.",
            accent: "#10b981",
          },
        ],
        narration: `Perhatikan anatomi baris JavaScript ini. Kata kunci ${kw} mendeklarasikan wadah bernama ${ident}, lalu tanda sama dengan mengisi nilainya secara jelas dan terstruktur.`,
      };
    }

    return {
      snippet: nonEmptyLines.slice(0, 3).join("\n") || 'console.log("Siap belajar JS!");',
      callouts: [
        {
          token: "Instruksi",
          role: "1. KATA KUNCI",
          desc: "Memulai aksi logika atau pemanggilan fungsi.",
          accent: "#38bdf8",
        },
        {
          token: "( parameter )",
          role: "2. ARGUMEN",
          desc: "Data masukan yang dikirim untuk diproses.",
          accent: "#f25c2a",
        },
        {
          token: "{ blok kode }",
          role: "3. EKSEKUSI",
          desc: "Rangkaian perintah yang dijalankan berurutan.",
          accent: "#10b981",
        },
      ],
      narration:
        "Perhatikan struktur sintaks JavaScript ini: setiap perintah memiliki kata kunci, tanda kurung argumen, dan alur eksekusi yang dibaca mesin dari atas ke bawah.",
    };
  }

  // HTML / Integrated Web Project
  const tagLine =
    nonEmptyLines.find((l) => /^<[a-zA-Z0-9]+[^>]*>.*<\/[a-zA-Z0-9]+>$/.test(l)) ??
    nonEmptyLines.find((l) => /^<[a-zA-Z0-9]+/.test(l)) ??
    "<h1>Halo, Dunia!</h1>";

  const pairedMatch = tagLine.match(/^(<([a-zA-Z0-9]+)[^>]*>)(.*)(<\/\2>)$/);
  if (pairedMatch) {
    const openTag = pairedMatch[1]!;
    const inner = pairedMatch[3]!.trim() || "Konten";
    const closeTag = pairedMatch[4]!;
    return {
      snippet: `${openTag}${inner}${closeTag}`,
      callouts: [
        {
          token: openTag.length > 22 ? `${openTag.slice(0, 19)}...>` : openTag,
          role: "1. TAG PEMBUKA",
          desc: "Menandai dimulainya elemen beserta atributnya.",
          accent: "#f25c2a",
        },
        {
          token: inner.length > 22 ? `${inner.slice(0, 19)}...` : inner,
          role: "2. ISI KONTEN",
          desc: "Teks atau elemen anak yang tampil di browser.",
          accent: "#38bdf8",
        },
        {
          token: closeTag,
          role: "3. TAG PENUTUP",
          desc: "Menutup elemen dengan garis miring (/) agar valid.",
          accent: "#10b981",
        },
      ],
      narration: `Mari kita amati anatomi elemen HTML ini. Dimulai dengan tag pembuka ${pairedMatch[2]}, diikuti isi konten di bagian tengah, dan diakhiri tag penutup bergaris miring agar struktur DOM tetap rapi.`,
    };
  }

  return {
    snippet: nonEmptyLines.slice(0, 3).join("\n") || "<h1>Halo, Dunia!</h1>",
    callouts: [
      {
        token: "<elemen>",
        role: "1. STRUKTUR TAG",
        desc: "Penanda peran semantik di dalam pohon dokumen.",
        accent: "#f25c2a",
      },
      {
        token: 'atribut="nilai"',
        role: "2. ATRIBUT",
        desc: "Informasi tambahan pengatur perilaku elemen.",
        accent: "#38bdf8",
      },
      {
        token: "Hierarki DOM",
        role: "3. KETERBACAAN",
        desc: "Indentasi rapi memudahkan browser & pembaca layar.",
        accent: "#10b981",
      },
    ],
    narration:
      "Perhatikan anatomi penulisan tag HTML ini: kombinasi elemen semantik, atribut yang tepat, dan indentasi bersarang membangun kerangka halaman web yang kokoh.",
  };
}

export function explainCodeLine(line: string, courseSlug: string): string {
  const t = line.trim();
  if (!t) return "Baris pemisah agar struktur kode lebih mudah dibaca";
  if (t.startsWith("//") || t.startsWith("/*") || t.startsWith("<!--")) {
    return "Komentar dokumentasi — diabaikan saat eksekusi browser";
  }
  if (/^<!doctype html>/i.test(t)) return "Mengaktifkan mode standar HTML5 modern di browser";
  if (/^<html/i.test(t)) return "Membuka elemen akar dokumen beserta atribut bahasa";
  if (/^<\/html>/i.test(t)) return "Menutup keseluruhan dokumen HTML";
  if (/^<head>/i.test(t) || /^<\/head>/i.test(t)) return "Bagian metadata kepala dokumen";
  if (/^<meta/i.test(t)) return "Mengatur pengodean karakter UTF-8 / responsivitas";
  if (/^<title>/i.test(t)) return "Menentukan teks judul pada tab browser";
  if (/^<style>/i.test(t) || /^<\/style>/i.test(t)) return "Blok penyisipan aturan gaya CSS internal";
  if (/^<body/i.test(t) || /^<\/body>/i.test(t)) return "Area utama seluruh konten visual halaman";
  if (/^<h[1-6]/i.test(t)) return "Menampilkan elemen heading / judul berhierarki";
  if (/^<p[\s>]/i.test(t)) return "Menampilkan paragraf teks di halaman";
  if (/^<a[\s>]/i.test(t)) return "Membuat tautan hyperlink menuju alamat tujuan";
  if (/^<img[\s>]/i.test(t)) return "Menampilkan gambar lengkap dengan atribut alt";
  if (/^<(ul|ol|li)/i.test(t)) return "Menyusun struktur item daftar (list)";
  if (/^<(table|thead|tbody|tr|th|td)/i.test(t)) return "Membangun struktur baris dan kolom tabel";
  if (/^<(form|label|input|textarea|select|button)/i.test(t)) {
    return "Menyediakan komponen formulir / tombol interaktif";
  }
  if (/display\s*:\s*flex/i.test(t)) return "Mengaktifkan tata letak Flexbox satu dimensi";
  if (/display\s*:\s*grid/i.test(t)) return "Mengaktifkan tata letak CSS Grid dua dimensi";
  if (/(padding|margin|border|gap)\s*:/i.test(t)) return "Mengatur jarak dan batas ruang Box Model";
  if (/(color|background|font-size|text-align)\s*:/i.test(t)) {
    return "Mengatur tipografi dan warna tampilan elemen";
  }
  if (/^@media/i.test(t)) return "Media query untuk adaptasi layar responsif";
  if (/^(const|let)\s+/i.test(t)) return "Mendeklarasikan variabel penyimpan nilai di memori";
  if (/^function\s+|=>/.test(t)) return "Mendefinisikan fungsi modular yang dapat dipanggil ulang";
  if (/^(if|else)\b/.test(t)) return "Percabangan logika berdasarkan evaluasi kondisi";
  if (/^(for|while)\b|\.(forEach|map|filter)\(/.test(t)) {
    return "Mengiterasi elemen koleksi secara otomatis";
  }
  if (/document\.(querySelector|getElementById|createElement)/.test(t)) {
    return "Mengakses atau memanipulasi simpul elemen DOM";
  }
  if (/addEventListener/.test(t)) return "Merespons interaksi klik atau ketikan pengguna";
  if (/console\.log/.test(t)) return "Mencetak nilai keluaran ke konsol pengembang";

  if (courseSlug.includes("css")) return "Menerapkan deklarasi gaya pada selektor CSS";
  if (courseSlug.includes("javascript")) return "Mengeksekusi pernyataan logika JavaScript";
  return "Menyusun elemen struktur dokumen web";
}

function normalizeCodeLines(
  codeExample: string | null | undefined,
  courseSlug: string
): AnnotatedCodeLine[] {
  const raw = (codeExample ?? "").trim();
  const fallbackLines = raw
    ? raw.split(/\r?\n/).slice(0, 12)
    : courseSlug.includes("css")
      ? [
          ".kartu-studio {",
          "  padding: 1.25rem;",
          "  border: 2px solid #f25c2a;",
          "  border-radius: 10px;",
          "}",
        ]
      : courseSlug.includes("javascript")
        ? [
            'const platform = "JCHRIMBA";',
            "console.log(`Belajar di ${platform}`);",
          ]
        : [
            '<section class="materi">',
            "  <h1>Belajar Web Modern</h1>",
            "  <p>Praktik langsung di browser.</p>",
            "</section>",
          ];

  return fallbackLines.map((rawLine) => {
    const clipped = rawLine.length > 56 ? `${rawLine.slice(0, 53)}...` : rawLine;
    return {
      text: clipped,
      explanation: explainCodeLine(rawLine, courseSlug),
    };
  });
}

function extractPreviewMockup(
  codeExample: string | null | undefined,
  courseSlug: string,
  lessonTitle: string
): LivePreviewMockup {
  const src = codeExample ?? "";
  const lowerSlug = courseSlug.toLowerCase();
  const isPureJs =
    lowerSlug.includes("javascript") && !/<(html|body|h1|div|button|p)\b/i.test(src);

  if (isPureJs) {
    // Collect simple variable bindings so template literals in console.log look realistic
    const bindings: Record<string, string> = {};
    for (const m of src.matchAll(/(?:const|let)\s+([a-zA-Z0-9_$]+)\s*=\s*["'`]([^"'`]+)["'`]/g)) {
      bindings[m[1]!] = m[2]!;
    }
    for (const m of src.matchAll(/(?:const|let)\s+([a-zA-Z0-9_$]+)\s*=\s*(\d+(?:\.\d+)?|true|false)/g)) {
      bindings[m[1]!] = m[2]!;
    }

    const outputs: string[] = [];
    for (const logMatch of src.matchAll(/console\.log\(([^)]+)\)/g)) {
      let expr = logMatch[1]!.trim();
      if ((expr.startsWith("`") && expr.endsWith("`")) || (expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
        expr = expr.slice(1, -1).replace(/\$\{([a-zA-Z0-9_$]+)\}/g, (_, k: string) => bindings[k] ?? k);
      } else if (expr.startsWith("typeof ")) {
        const target = expr.replace("typeof ", "").trim();
        const val = bindings[target];
        expr = val === "true" || val === "false" ? "boolean" : val && !Number.isNaN(Number(val)) ? "number" : "string";
      } else if (bindings[expr] !== undefined) {
        expr = bindings[expr]!;
      }
      if (outputs.length < 5) outputs.push(expr);
    }

    if (outputs.length === 0) {
      outputs.push("Program dieksekusi tanpa error ✓", `Materi: ${lessonTitle}`);
    }

    return {
      mode: "CONSOLE",
      pageTitle: "Konsol JavaScript",
      bgColor: "#0d1117",
      accentColor: "#10b981",
      headingText: lessonTitle,
      paragraphText: "Output eksekusi kode real-time",
      listItems: [],
      buttonText: null,
      hasFormInput: false,
      hasTable: false,
      hasFlexLayout: false,
      consoleOutputs: outputs,
    };
  }

  const titleMatch = src.match(/<title>([^<]+)<\/title>/i);
  const h1Match = src.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
  const pMatch = src.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const btnMatch =
    src.match(/<button[^>]*>([\s\S]*?)<\/button>/i) ??
    src.match(/<a[^>]*>([\s\S]*?)<\/a>/i);

  const listItems = Array.from(src.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi))
    .map((m) => stripHtmlTags(m[1]!))
    .filter(Boolean)
    .slice(0, 3);

  const bgMatch = src.match(/body\s*\{[^}]*background(?:-color)?\s*:\s*([^;}\n]+)/i);
  const colorMatch = src.match(/h1\s*\{[^}]*color\s*:\s*([^;}\n]+)/i);

  return {
    mode: "BROWSER",
    pageTitle: titleMatch?.[1]?.trim() ?? lessonTitle,
    bgColor: bgMatch?.[1]?.trim() ?? "#f8fafc",
    accentColor: colorMatch?.[1]?.trim() ?? "#f25c2a",
    headingText: h1Match ? stripHtmlTags(h1Match[1]!) : lessonTitle,
    paragraphText: pMatch
      ? stripHtmlTags(pMatch[1]!)
      : "Hasil render visual langsung di jendela pratinjau browser.",
    listItems,
    buttonText: btnMatch ? stripHtmlTags(btnMatch[1]!) : null,
    hasFormInput: /<(input|textarea|select)\b/i.test(src),
    hasTable: /<table\b/i.test(src),
    hasFlexLayout: /display\s*:\s*flex/i.test(src),
    consoleOutputs: [],
  };
}

function getDisciplineLabel(courseSlug: string): string {
  const lower = courseSlug.toLowerCase();
  if (lower.includes("css")) return "CSS3 LAYOUT & STYLING";
  if (lower.includes("javascript")) return "JAVASCRIPT INTERAKTIF";
  if (lower.includes("proyek")) return "PROYEK INTEGRASI WEB";
  return "HTML5 SEMANTIK";
}

function estimateNarrationDuration(narration: string, minSec: number): number {
  const wordCount = narration.trim().split(/\s+/).filter(Boolean).length;
  // Indonesian instructional cadence is ~2.15 words/sec + 2.2s visual transition buffer
  return Math.max(minSec, Math.min(22, Math.ceil(wordCount / 2.15) + 2));
}

export function buildLessonVideoStoryboard(
  input: BuildStoryboardInput
): LessonVideoStoryboard {
  const cleanObjective = stripMarkdownInline(input.objective);
  const { bullets: conceptBullets, cards: conceptCards } = extractConceptCards(
    input.markdownContent,
    cleanObjective
  );
  const anatomy = extractAnatomyData(
    input.markdownContent,
    input.codeExample,
    input.courseSlug
  );
  const annotatedLines = normalizeCodeLines(input.codeExample, input.courseSlug);
  const codeLines = annotatedLines.map((l) => l.text);
  const previewMockup = extractPreviewMockup(
    input.codeExample,
    input.courseSlug,
    input.lessonTitle
  );
  const floatingTokens = extractInlineTokens(input.markdownContent, input.courseSlug);
  const disciplineTag = getDisciplineLabel(input.courseSlug);
  const lessonNumberLabel = `MATERI ${String(input.lessonIndex + 1).padStart(2, "0")}`;

  const codeExplain =
    input.courseSlug.includes("css")
      ? "Perhatikan di sisi kiri saat aturan CSS diketik, pratinjau halaman di sisi kanan langsung berubah warna dan tata letaknya secara real-time."
      : input.courseSlug.includes("javascript")
        ? "Perhatikan di sisi kiri saat variabel dan instruksi JavaScript diketik, hasil eksekusinya langsung muncul di konsol sebelah kanan."
        : "Perhatikan bagaimana setiap tag HTML yang diketik di editor kiri langsung membentuk tampilan halaman web nyata di jendela browser kanan.";

  const introNarration = `Selamat datang di Studio JCHRIMBA! Bersama saya, kita akan mempelajari ${input.lessonTitle}. Fokus utama kita adalah ${cleanObjective}`;
  const conceptsNarration = `Ada ${conceptCards.length} konsep kunci pada materi ini. ${conceptCards
    .map((c, i) => `Pertama, ${i === 1 ? "Kedua," : i === 2 ? "Ketiga," : ""} ${c.title}, yaitu ${c.detail}`.replace("Pertama, Kedua,", "Kedua,").replace("Pertama, Ketiga,", "Ketiga,"))
    .join(" ")}`;
  const codeNarration = `Sekarang perhatikan demonstrasi penulisan kode berikut. ${codeExplain}`;
  const challengeNarration =
    "Setelah menonton penjelasan ini, langsung coba ubah contoh kode di Live Playground di bawah, jawab kuis konsepnya, lalu taklukkan tantangan praktiknya!";

  const rawScenes: Array<Omit<LessonVideoScene, "startSec" | "endSec">> = [
    {
      id: "intro",
      kind: "INTRO",
      chapterLabel: "01 Pengantar",
      headline: input.lessonTitle,
      bullets: [cleanObjective],
      conceptCards: [],
      featuredSnippet: "",
      anatomyCallouts: [],
      codeLines: [],
      annotatedLines: [],
      narration: introNarration,
      durationSec: estimateNarrationDuration(introNarration, 10),
    },
    {
      id: "concepts",
      kind: "CONCEPTS",
      chapterLabel: "02 Konsep Inti",
      headline: "Peta Konsep yang Wajib Dikuasai",
      bullets: conceptBullets,
      conceptCards,
      featuredSnippet: "",
      anatomyCallouts: [],
      codeLines: [],
      annotatedLines: [],
      narration: conceptsNarration,
      durationSec: estimateNarrationDuration(conceptsNarration, 13),
    },
    {
      id: "anatomy",
      kind: "ANATOMY",
      chapterLabel: "03 Anatomi",
      headline: "Membedah Struktur & Peran Sintaks",
      bullets: anatomy.callouts.map((c) => `${c.token}: ${c.desc}`),
      conceptCards: [],
      featuredSnippet: anatomy.snippet,
      anatomyCallouts: anatomy.callouts,
      codeLines: [],
      annotatedLines: [],
      narration: anatomy.narration,
      durationSec: estimateNarrationDuration(anatomy.narration, 12),
    },
    {
      id: "code",
      kind: "CODE_WALKTHROUGH",
      chapterLabel: "04 Bedah Kode",
      headline: "Simulasi Live Coding & Pratinjau Hasil",
      bullets: [codeExplain],
      conceptCards: [],
      featuredSnippet: "",
      anatomyCallouts: [],
      codeLines,
      annotatedLines,
      narration: codeNarration,
      durationSec: Math.max(15, estimateNarrationDuration(codeNarration, 15)),
    },
    {
      id: "challenge",
      kind: "CHALLENGE",
      chapterLabel: "05 Praktik",
      headline: "Saatnya Eksperimen di Workbench!",
      bullets: [
        "Uji & modifikasi kode secara bebas di Live Playground.",
        "Jawab Kuis Konsep interaktif untuk mengunci pemahaman.",
        "Selesaikan Tantangan Praktik untuk meraih XP & sertifikat.",
      ],
      conceptCards: [],
      featuredSnippet: "",
      anatomyCallouts: [],
      codeLines: [],
      annotatedLines: [],
      narration: challengeNarration,
      durationSec: estimateNarrationDuration(challengeNarration, 10),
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
    floatingTokens,
    previewMockup,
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
