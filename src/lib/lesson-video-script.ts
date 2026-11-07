export type VideoSceneKind =
  | "INTRO"
  | "ANALOGY"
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

export interface HookComparison {
  hookBadge: string;
  hookQuestion: string;
  beforeTitle: string;
  beforePreview: string;
  afterTitle: string;
  afterHeadline: string;
  afterSubtext: string;
  afterPill: string;
}

export interface AnalogyData {
  emoji: string;
  metaphorTitle: string;
  metaphorBody: string;
  activePillar: "HTML" | "CSS" | "JS" | "FULLSTACK";
  steps: Array<{ icon: string; label: string; desc: string }>;
}

export interface InVideoQuizData {
  question: string;
  options: string[];
  answerIndex: number;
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
  emotionEmoji: string;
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
  hookComparison: HookComparison;
  analogy: AnalogyData;
  previewMockup: LivePreviewMockup;
  defaultEditableCode: string;
  inVideoQuiz: InVideoQuizData;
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
  quizQuestion?: {
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
  } | null;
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

function buildHookAndAnalogy(
  lessonTitle: string,
  courseSlug: string,
  cleanObjective: string
): { hook: HookComparison; analogy: AnalogyData; introNarration: string; analogyNarration: string } {
  const key = `${courseSlug} ${lessonTitle}`.toLowerCase();

  if (key.includes("box model") || key.includes("box-model")) {
    const hook: HookComparison = {
      hookBadge: "RAHASIA TATA LETAK WEB",
      hookQuestion: "Kenapa elemen web sering tampak terlalu sempit atau saling menabrak?",
      beforeTitle: "TANPA BOX MODEL",
      beforePreview: "Teks menempel ke garis tepi, tombol berhimpitan tanpa ruang napas.",
      afterTitle: "DENGAN BOX MODEL PRESISI",
      afterHeadline: "Ruang Lega & Proporsional",
      afterSubtext: "Padding memberi ruang dalam, border mempertegas tepi, margin menjaga jarak.",
      afterPill: "padding: 20px · margin: 16px",
    };
    const analogy: AnalogyData = {
      emoji: "🖼️",
      metaphorTitle: "Analogi Bingkai Lukisan di Galeri",
      metaphorBody:
        "Bayangkan setiap elemen HTML adalah lukisan berbingkai. Kanvas lukisan adalah Content, jarak putih di dalam kaca adalah Padding, kayu bingkainya adalah Border, dan jarak antar lukisan di dinding adalah Margin!",
      activePillar: "CSS",
      steps: [
        { icon: "🎨", label: "Content & Padding", desc: "Isi utama beserta ruang napas di bagian dalam." },
        { icon: "🪵", label: "Border", desc: "Garis pembatas tegas yang membungkus elemen." },
        { icon: "📏", label: "Margin", desc: "Jarak aman di luar kotak terhadap elemen tetangga." },
      ],
    };
    return {
      hook,
      analogy,
      introNarration: `Pernah bingung kenapa tampilan web buatanmu terasa sesak dan saling menempel? Di materi ${lessonTitle} ini, kamu akan menguasai rahasia ruang tak kasatmata yang dipakai semua desainer web profesional!`,
      analogyNarration:
        "Bayangkan elemen web seperti lukisan di galeri. Ada isi lukisan, ruang lega padding di bagian dalam, bingkai border, hingga jarak margin antar lukisan di dinding!",
    };
  }

  if (key.includes("flexbox") || key.includes("responsif")) {
    const hook: HookComparison = {
      hookBadge: "LAYOUT MODERN ELASTIS",
      hookQuestion: "Bagaimana satu halaman web bisa rapi di monitor besar sekaligus pas di layar HP?",
      beforeTitle: "TATA LETAK KAKU",
      beforePreview: "Kartu menumpuk ke bawah atau terpotong keluar layar perangkat.",
      afterTitle: "DENGAN FLEXBOX & RESPONSIF",
      afterHeadline: "Baris Kartu Otomatis Rapi",
      afterSubtext: "Elemen berbaris sejajar, berbagi ruang adil, dan adaptif di segala ukuran layar.",
      afterPill: "display: flex · gap: 1rem",
    };
    const analogy: AnalogyData = {
      emoji: "🧲",
      metaphorTitle: "Analogi Rak Magnetis Pintar",
      metaphorBody:
        "Saat kamu menaruh kotak di rak biasa, posisinya kaku. Namun dengan Flexbox, rak tersebut menjadi magnetis: item otomatis sejajar ke tengah, merenggang rapi, atau melipat ke baris baru saat layar menyempit!",
      activePillar: "CSS",
      steps: [
        { icon: "📦", label: "Flex Container", desc: "Elemen induk pengatur arah baris atau kolom." },
        { icon: "⚖️", label: "Justify & Align", desc: "Meratakan posisi horizontal dan vertikal instan." },
        { icon: "📱", label: "Media Query", desc: "Menyesuaikan tampilan saat dibuka di ponsel." },
      ],
    };
    return {
      hook,
      analogy,
      introNarration: `Bagaimana situs modern bisa tampak sejajar sempurna di laptop dan tetap nyaman di ponsel? Lewat ${lessonTitle}, kamu akan menaklukkan teknik tata letak paling populer di dunia web!`,
      analogyNarration:
        "Bayangkan Flexbox seperti rak magnetis pintar. Begitu fitur ini aktif pada kontainer induk, seluruh elemen di dalamnya langsung berbaris rapi secara otomatis!",
    };
  }

  if (key.includes("css")) {
    const hook: HookComparison = {
      hookBadge: "TRANSFORMASI VISUAL INSTAN",
      hookQuestion: "Tahukah kamu? Tanpa CSS, seluruh internet akan tampak seperti dokumen kaku tahun 1995!",
      beforeTitle: "HTML POLOS TANPA GAYA",
      beforePreview: "Judul Hitam Kaku. Teks polos tanpa warna, tanpa jarak, tanpa estetika.",
      afterTitle: "DISULAP DENGAN CSS3",
      afterHeadline: "Antarmuka Studio Modern ✨",
      afterSubtext: "Tipografi tajam, kontras warna memikat, dan hierarki visual yang memanjakan mata.",
      afterPill: "color · background · font",
    };
    const analogy: AnalogyData = {
      emoji: "🎨",
      metaphorTitle: "Analogi Arsitek Interior & Tata Cahaya",
      metaphorBody:
        "Jika HTML adalah dinding bata dan kerangka rumah, maka CSS adalah desainer interiornya! CSS yang menentukan warna cat, tekstur furnitur, pencahayaan hangat, dan gaya ruangan.",
      activePillar: "CSS",
      steps: [
        { icon: "🎯", label: "Selector", desc: "Menunjuk ruangan atau elemen mana yang ingin dihias." },
        { icon: "🖌️", label: "Properti", desc: "Memilih aspek tampilan seperti warna atau ukuran." },
        { icon: "✨", label: "Nilai Gaya", desc: "Memberikan takaran warna atau ukuran yang presisi." },
      ],
    };
    return {
      hook,
      analogy,
      introNarration: `Coba bayangkan jika seluruh aplikasi favoritmu tampil hitam putih tanpa warna! Di materi ${lessonTitle} ini, kita akan menyulap kerangka HTML polos menjadi tampilan modern yang memikat!`,
      analogyNarration:
        "Jika HTML adalah kerangka bangunan, maka CSS adalah desainer interiornya. Kamu cukup menunjuk elemennya lewat selector, lalu menghias warna dan ukurannya!",
    };
  }

  if (key.includes("javascript") || key.includes("js-") || key.includes("logika")) {
    const isDom = key.includes("dom") || key.includes("event") || key.includes("proyek");
    const hook: HookComparison = {
      hookBadge: isDom ? "INTERAKSI REAL-TIME" : "OTAK & LOGIKA PROGRAM",
      hookQuestion: isDom
        ? "Apa yang membuat tombol 'Suka' atau keranjang belanja bereaksi instan saat kamu klik?"
        : "Bagaimana aplikasi web bisa mengingat data pengguna, berhitung, dan mengambil keputusan sendiri?",
      beforeTitle: "HALAMAN STATIS MATI",
      beforePreview: "Tombol diklik berkali-kali tetapi angka tetap 0 dan layar membisu.",
      afterTitle: "DIHIDUPKAN OLEH JAVASCRIPT",
      afterHeadline: isDom ? "Klik Langsung Merespons ⚡" : "Data & Logika Dinamis 🧠",
      afterSubtext: isDom
        ? "Event listener menangkap aksi pengguna dan memperbarui elemen DOM seketika."
        : "Variabel, fungsi, dan kontrol alur memproses data secara cerdas dalam milidetik.",
      afterPill: isDom ? "addEventListener('click')" : "const · function · console",
    };
    const analogy: AnalogyData = {
      emoji: "⚡",
      metaphorTitle: isDom
        ? "Analogi Sistem Saraf & Sensor Pintar"
        : "Analogi Mesin Otomatis & Memori Pintar",
      metaphorBody: isDom
        ? "HTML adalah tubuh, CSS adalah pakaian, dan JavaScript adalah sistem sarafnya! Begitu jari pengguna menyentuh tombol, sensor Event mengirim sinyal untuk mengubah tampilan layar seketika."
        : "Bayangkan JavaScript seperti barista pintar di kafe: variabel adalah wadah bahan bertanda nama, kondisi memilihkan pesanan, dan fungsi meracik hasilnya secara instan!",
      activePillar: isDom && key.includes("proyek") ? "FULLSTACK" : "JS",
      steps: [
        { icon: "📥", label: "Simpan Data", desc: "Menampung informasi di variabel yang terstruktur." },
        { icon: "⚙️", label: "Proses Logika", desc: "Menjalankan fungsi, kondisi, atau perulangan." },
        { icon: "🚀", label: "Hasil Aksi", desc: "Menampilkan keluaran ke konsol atau layar pengguna." },
      ],
    };
    return {
      hook,
      analogy,
      introNarration: `Tampilan web yang cantik tidak akan cukup kalau tombolnya mati saat diklik! Pada materi ${lessonTitle} ini, kita akan menghidupkan otak pintar di balik halaman web interaktif!`,
      analogyNarration:
        "Jika HTML adalah kerangka dan CSS adalah busananya, maka JavaScript adalah mesin dan sistem sarafnya yang memproses data serta merespons setiap klik pengguna!",
    };
  }

  // HTML & Proyek Struktur Default
  const hook: HookComparison = {
    hookBadge: "FONDASI UTAMA DUNIA WEB",
    hookQuestion: "Pernah penasaran apa yang sebenarnya dibaca browser saat kamu membuka situs web modern?",
    beforeTitle: "TEKS MENTAH BERANTAKAN",
    beforePreview: "Judul Artikel Selamat datang klik tautan ini daftar menu hubungi kami...",
    afterTitle: "DENGAN ELEMEN HTML SEMANTIK",
    afterHeadline: lessonTitle,
    afterSubtext: cleanObjective,
    afterPill: "<header> · <main> · <h1>",
  };
  const analogy: AnalogyData = {
    emoji: "🏗️",
    metaphorTitle: "Analogi Cetak Biru & Kerangka Arsitektur",
    metaphorBody:
      "Sebelum sebuah gedung pencakar langit dipasangi kaca berkilau dan lift otomatis, insinyur wajib merakit kerangka baja utamanya. Di dunia web, HTML adalah kerangka fondasi tempat semuanya berdiri!",
    activePillar: key.includes("proyek") ? "FULLSTACK" : "HTML",
    steps: [
      { icon: "🏷️", label: "Tag Semantik", desc: "Memberi tahu browser peran pasti setiap konten." },
      { icon: "🌳", label: "Pohon DOM", desc: "Menyusun elemen induk dan anak secara rapi." },
      { icon: "♿", label: "Aksesibilitas", desc: "Ramah mesin pencari dan alat bantu baca layar." },
    ],
  };

  return {
    hook,
    analogy,
    introNarration: `Pernah penasaran rahasia di balik layar setiap situs keren yang kamu buka setiap hari? Yuk kita bongkar lewat materi ${lessonTitle}! Fokus kita hari ini: ${cleanObjective}`,
    analogyNarration:
      "Bayangkan membangun sebuah gedung modern. Sebelum mengecat dinding atau memasang lampu pintar, kita wajib menyusun kerangka utamanya terlebih dahulu menggunakan HTML!",
  };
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

    if (/^[-*+]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const cleaned = stripMarkdownInline(trimmed);
      const colonIdx = cleaned.indexOf(":");
      if (colonIdx > 1 && colonIdx < 36 && cards.length < 3) {
        const term = cleaned.slice(0, colonIdx).trim();
        const desc = cleaned.slice(colonIdx + 1).trim();
        if (desc.length >= 8) {
          cards.push({
            badge: `POIN 0${cards.length + 1}`,
            title: term,
            detail: desc.length > 96 ? `${desc.slice(0, 93).trim()}...` : desc,
          });
          continue;
        }
      }
      if (cleaned.length >= 16 && cards.length < 3) {
        cards.push({
          badge: `POIN 0${cards.length + 1}`,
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
            badge: `POIN 0${cards.length + 1}`,
            title: cards.length === 0 ? "Konsep Utama" : currentHeading,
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
      badge: "POIN 01",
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
    .filter((l) => l.length > 0 && !l.startsWith("//") && !l.startsWith("/*") && !l.startsWith("<!--"));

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
      narration: `Mari kita pindai dengan lensa X-Ray! Selector ${selector} mengunci target elemen, properti ${prop} memilih aspek visualnya, dan nilai ${val} langsung mengubah tampilannya!`,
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
        narration: `Perhatikan anatomi baris JavaScript ini! Kata kunci ${kw} menyiapkan kotak memori bernama ${ident}, lalu operator sama dengan mengisi nilainya dengan presisi.`,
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
        "Lewat lensa X-Ray ini terlihat jelas: setiap perintah JavaScript terdiri atas kata kunci pemicu, tanda kurung parameter, dan blok aksi yang dieksekusi mesin!",
    };
  }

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
      narration: `Mari kita amati anatomi elemen HTML ini! Dimulai dengan tag pembuka ${pairedMatch[2]}, diikuti isi konten di tengah, lalu dikunci dengan tag penutup bergaris miring!`,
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
      "Mari kita amati anatomi elemen HTML ini: kombinasi tag semantik, atribut tambahan, dan susunan bersarang membentuk kerangka halaman yang kokoh!",
  };
}

export function explainCodeLine(line: string, courseSlug: string): string {
  const t = line.trim();
  if (!t) return "Baris pemisah agar struktur kode lega dan mudah dipindai";
  if (t.startsWith("//") || t.startsWith("/*") || t.startsWith("<!--")) {
    return "Catatan komentar untuk developer — tidak ikut tampil di layar";
  }
  if (/^<!doctype html>/i.test(t)) return "Mengaktifkan standar HTML5 modern pada browser";
  if (/^<html/i.test(t)) return "Membuka elemen akar dokumen berbahasa Indonesia";
  if (/^<\/html>/i.test(t)) return "Menutup keseluruhan dokumen HTML";
  if (/^<head>/i.test(t) || /^<\/head>/i.test(t)) return "Ruang metadata kepala dokumen";
  if (/^<meta/i.test(t)) return "Mengatur karakter UTF-8 agar simbol & emoji tampil sempurna";
  if (/^<title>/i.test(t)) return "Menetapkan judul yang muncul di tab atas browser";
  if (/^<style>/i.test(t) || /^<\/style>/i.test(t)) return "Blok aturan gaya CSS untuk mempercantik elemen";
  if (/^<body/i.test(t) || /^<\/body>/i.test(t)) return "Panggung utama seluruh konten visual halaman";
  if (/^<h[1-6]/i.test(t)) return "Menampilkan judul utama dengan hierarki tegas";
  if (/^<p[\s>]/i.test(t)) return "Menyusun paragraf teks yang nyaman dibaca";
  if (/^<a[\s>]/i.test(t)) return "Membuat tautan interaktif menuju halaman tujuan";
  if (/^<img[\s>]/i.test(t)) return "Menampilkan gambar visual beserta teks alternatif alt";
  if (/^<(ul|ol|li)/i.test(t)) return "Menyusun butir daftar secara rapi dan terstruktur";
  if (/^<(table|thead|tbody|tr|th|td)/i.test(t)) return "Merakit struktur baris dan sel data tabel";
  if (/^<(form|label|input|textarea|select|button)/i.test(t)) {
    return "Menghadirkan kolom masukan atau tombol aksi pengguna";
  }
  if (/display\s*:\s*flex/i.test(t)) return "Mengaktifkan Flexbox agar item berbaris elastis";
  if (/display\s*:\s*grid/i.test(t)) return "Mengaktifkan CSS Grid dua dimensi";
  if (/(padding|margin|border|gap)\s*:/i.test(t)) return "Mengatur ruang napas Box Model elemen";
  if (/(color|background|font-size|text-align)\s*:/i.test(t)) {
    return "Memberi sentuhan warna dan tipografi pada elemen";
  }
  if (/^@media/i.test(t)) return "Aturan responsif khusus ukuran layar tertentu";
  if (/^(const|let)\s+/i.test(t)) return "Menyimpan nilai ke dalam wadah variabel memori";
  if (/^function\s+|=>/.test(t)) return "Merakit blok fungsi yang siap dipanggil kapan saja";
  if (/^(if|else)\b/.test(t)) return "Mengambil keputusan berdasarkan kondisi logika";
  if (/^(for|while)\b|\.(forEach|map|filter)\(/.test(t)) {
    return "Memproses banyak data sekaligus dengan perulangan";
  }
  if (/document\.(querySelector|getElementById|createElement)/.test(t)) {
    return "Menjangkau elemen HTML langsung dari JavaScript";
  }
  if (/addEventListener/.test(t)) return "Memasang sensor klik atau ketikan interaktif";
  if (/console\.log/.test(t)) return "Mencetak hasil eksekusi langsung ke panel konsol";

  if (courseSlug.includes("css")) return "Menerapkan deklarasi gaya pada selektor CSS";
  if (courseSlug.includes("javascript")) return "Mengeksekusi instruksi logika JavaScript";
  return "Menyusun blok struktur dokumen web";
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
          "  border-radius: 12px;",
          "}",
        ]
      : courseSlug.includes("javascript")
        ? [
            'const platform = "JCHRIMBA";',
            "console.log(`Belajar seru di ${platform}!`);",
          ]
        : [
            '<section class="materi">',
            "  <h1>Belajar Web Modern</h1>",
            "  <p>Praktik langsung di dalam video!</p>",
            "</section>",
          ];

  return fallbackLines.map((rawLine) => {
    const clipped = rawLine.length > 58 ? `${rawLine.slice(0, 55)}...` : rawLine;
    return {
      text: clipped,
      explanation: explainCodeLine(rawLine, courseSlug),
    };
  });
}

export function extractPreviewMockup(
  codeExample: string | null | undefined,
  courseSlug: string,
  lessonTitle: string
): LivePreviewMockup {
  const src = codeExample ?? "";
  const lowerSlug = courseSlug.toLowerCase();
  const isPureJs =
    lowerSlug.includes("javascript") && !/<(html|body|h1|div|button|p|section)\b/i.test(src);

  if (isPureJs) {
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
      if (
        (expr.startsWith("`") && expr.endsWith("`")) ||
        (expr.startsWith('"') && expr.endsWith('"')) ||
        (expr.startsWith("'") && expr.endsWith("'"))
      ) {
        expr = expr
          .slice(1, -1)
          .replace(/\$\{([a-zA-Z0-9_$]+)\}/g, (_, k: string) => bindings[k] ?? k);
      } else if (expr.startsWith("typeof ")) {
        const target = expr.replace("typeof ", "").trim();
        const val = bindings[target];
        expr =
          val === "true" || val === "false"
            ? "boolean"
            : val && !Number.isNaN(Number(val))
              ? "number"
              : "string";
      } else if (bindings[expr] !== undefined) {
        expr = bindings[expr]!;
      }
      if (outputs.length < 5) outputs.push(expr);
    }

    if (outputs.length === 0) {
      outputs.push("Program dieksekusi tanpa error ✓", `Materi aktif: ${lessonTitle}`);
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
  const colorMatch = src.match(/(?:h1|h2|\.kartu-studio)\s*\{[^}]*color\s*:\s*([^;}\n]+)/i);

  return {
    mode: "BROWSER",
    pageTitle: titleMatch?.[1]?.trim() ?? lessonTitle,
    bgColor: bgMatch?.[1]?.trim() ?? "#f8fafc",
    accentColor: colorMatch?.[1]?.trim() ?? "#f25c2a",
    headingText: h1Match ? stripHtmlTags(h1Match[1]!) : lessonTitle,
    paragraphText: pMatch
      ? stripHtmlTags(pMatch[1]!)
      : "Pratinjau halaman langsung berubah saat kode diketik!",
    listItems,
    buttonText: btnMatch ? stripHtmlTags(btnMatch[1]!) : null,
    hasFormInput: /<(input|textarea|select)\b/i.test(src),
    hasTable: /<table\b/i.test(src),
    hasFlexLayout: /display\s*:\s*flex/i.test(src),
    consoleOutputs: [],
  };
}

function buildFallbackQuiz(
  courseSlug: string,
  anatomyCallouts: AnatomyCallout[]
): InVideoQuizData {
  const first = anatomyCallouts[0];
  if (courseSlug.includes("css")) {
    return {
      question: `Pada sintaks CSS di atas, bagian "${first?.token ?? "h1"}" berperan sebagai apa?`,
      options: [
        "Selector penarget elemen HTML",
        "Tag penutup dokumen",
        "Fungsi perulangan database",
      ],
      answerIndex: 0,
      explanation: "Tepat sekali! Selector menentukan elemen HTML mana yang akan diberi aturan gaya CSS.",
    };
  }
  if (courseSlug.includes("javascript")) {
    return {
      question: "Kata kunci manakah yang direkomendasikan untuk mendeklarasikan variabel bernilai tetap?",
      options: ["<style>", "const", "<!DOCTYPE>"],
      answerIndex: 1,
      explanation: "Mantap! Gunakan const secara default agar referensi data aman dari penimpaan tak sengaja.",
    };
  }
  return {
    question: "Bagian dokumen HTML manakah yang menampung elemen visual yang tampil langsung di layar pengguna?",
    options: ["<head>", "<body>", "<meta>"],
    answerIndex: 1,
    explanation: "Luar biasa! Seluruh judul, paragraf, gambar, dan tombol yang terlihat pengguna berada di dalam <body>.",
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
  return Math.max(minSec, Math.min(20, Math.ceil(wordCount / 2.2) + 2));
}

export function buildLessonVideoStoryboard(
  input: BuildStoryboardInput
): LessonVideoStoryboard {
  const cleanObjective = stripMarkdownInline(input.objective);
  const { hook, analogy, introNarration, analogyNarration } = buildHookAndAnalogy(
    input.lessonTitle,
    input.courseSlug,
    cleanObjective
  );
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
  const defaultEditableCode = (input.codeExample ?? "").trim() || codeLines.join("\n");
  const previewMockup = extractPreviewMockup(
    defaultEditableCode,
    input.courseSlug,
    input.lessonTitle
  );
  const floatingTokens = extractInlineTokens(input.markdownContent, input.courseSlug);
  const disciplineTag = getDisciplineLabel(input.courseSlug);
  const lessonNumberLabel = `EPISODE ${String(input.lessonIndex + 1).padStart(2, "0")}`;

  const inVideoQuiz: InVideoQuizData = input.quizQuestion
    ? {
        question: stripMarkdownInline(input.quizQuestion.question),
        options: input.quizQuestion.options.slice(0, 3),
        answerIndex: input.quizQuestion.answerIndex,
        explanation: stripMarkdownInline(input.quizQuestion.explanation),
      }
    : buildFallbackQuiz(input.courseSlug, anatomy.callouts);

  const conceptsNarration = `Sekarang catat ${conceptCards.length} poin emas ini! ${conceptCards
    .map((c, idx) => `${idx === 0 ? "Pertama" : idx === 1 ? "Kedua" : "Ketiga"}, ${c.title}: ${c.detail}`)
    .join(" ")}`;

  const codeNarration =
    "Sekarang perhatikan demonstrasi penulisan kode berikut! Di sebelah kiri kode diketik baris demi baris, dan di sebelah kanan hasilnya langsung hidup! Kamu juga bisa menekan tombol Edit Kode di dalam video ini untuk mencobanya sendiri!";

  const challengeNarration =
    "Sebelum lanjut ke editor utama di bawah, yuk uji fokusmu lewat Tantangan Kilat langsung di layar video ini! Klik jawaban yang paling tepat ya!";

  const rawScenes: Array<Omit<LessonVideoScene, "startSec" | "endSec">> = [
    {
      id: "intro",
      kind: "INTRO",
      chapterLabel: "01 Hook Visual",
      emotionEmoji: "🔥",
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
      id: "analogy",
      kind: "ANALOGY",
      chapterLabel: "02 Analogi",
      emotionEmoji: "💡",
      headline: analogy.metaphorTitle,
      bullets: analogy.steps.map((s) => `${s.label}: ${s.desc}`),
      conceptCards: [],
      featuredSnippet: "",
      anatomyCallouts: [],
      codeLines: [],
      annotatedLines: [],
      narration: analogyNarration,
      durationSec: estimateNarrationDuration(analogyNarration, 10),
    },
    {
      id: "concepts",
      kind: "CONCEPTS",
      chapterLabel: "03 Konsep Inti",
      emotionEmoji: "⚡",
      headline: "Tiga Kunci Utama yang Wajib Dikuasai",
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
      chapterLabel: "04 X-Ray Kode",
      emotionEmoji: "🔬",
      headline: "Membedah Anatomi Sintaks dengan X-Ray",
      bullets: anatomy.callouts.map((c) => `${c.token}: ${c.desc}`),
      conceptCards: [],
      featuredSnippet: anatomy.snippet,
      anatomyCallouts: anatomy.callouts,
      codeLines: [],
      annotatedLines: [],
      narration: anatomy.narration,
      durationSec: estimateNarrationDuration(anatomy.narration, 11),
    },
    {
      id: "code",
      kind: "CODE_WALKTHROUGH",
      chapterLabel: "05 Live Coding",
      emotionEmoji: "🚀",
      headline: "Live Coding & Eksperimen Langsung di Video",
      bullets: [codeNarration],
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
      chapterLabel: "06 Kuis Kilat",
      emotionEmoji: "🏆",
      headline: "Tantangan Interaktif Langsung di Layar Video!",
      bullets: inVideoQuiz.options,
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
    hookComparison: hook,
    analogy,
    previewMockup,
    defaultEditableCode,
    inVideoQuiz,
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
