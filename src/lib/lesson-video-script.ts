export type VideoSceneKind =
  | "INTRO"
  | "ANALOGY"
  | "CONCEPTS"
  | "ANATOMY"
  | "CODE_WALKTHROUGH"
  | "CHALLENGE";

export interface CinemaPalette {
  themeBadge: string;
  primary: string;
  secondary: string;
  glowPrimary: string;
  glowSecondary: string;
  surfaceTint: string;
}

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

export type WebTrioHeroId = "html-architect" | "css-stylist" | "js-spark" | "web-trio";

export interface AnimeEpisodeMeta {
  heroId: WebTrioHeroId;
  heroBadge: string;
  shortHeroCall: string;
  heroRole: string;
  heroArtworkUrl: string;
  sagaArcTitle: string;
  signatureMove: string;
  spokenMoveLabel: string;
  sceneActionBeat: string;
  cliffhangerTeaser: string;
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

export const TARGET_EPISODE_DURATION_SEC = 180;

export interface VideoNarrationCue {
  id: string;
  sceneId: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  visualFocus: number;
  captionText: string;
  spokenText: string;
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
  cues: VideoNarrationCue[];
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
  palette: CinemaPalette;
  animeMeta: AnimeEpisodeMeta;
  floatingTokens: string[];
  hookComparison: HookComparison;
  analogy: AnalogyData;
  previewMockup: LivePreviewMockup;
  defaultEditableCode: string;
  inVideoQuiz: InVideoQuizData;
  totalDurationSec: number;
  scenes: LessonVideoScene[];
  cues: VideoNarrationCue[];
}

export interface BuildStoryboardInput {
  lessonSlug?: string;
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

export function getCinemaPalette(courseSlug: string): CinemaPalette {
  const lower = courseSlug.toLowerCase();
  if (lower.includes("css")) {
    return {
      themeBadge: "ATELIER DESAIN CSS3",
      primary: "#a855f7",
      secondary: "#06b6d4",
      glowPrimary: "rgba(168, 85, 247, 0.24)",
      glowSecondary: "rgba(6, 182, 212, 0.18)",
      surfaceTint: "rgba(168, 85, 247, 0.15)",
    };
  }
  if (lower.includes("javascript") || lower.includes("js")) {
    return {
      themeBadge: "ENGINE LOGIKA JAVASCRIPT",
      primary: "#f59e0b",
      secondary: "#10b981",
      glowPrimary: "rgba(245, 158, 11, 0.22)",
      glowSecondary: "rgba(16, 185, 129, 0.18)",
      surfaceTint: "rgba(245, 158, 11, 0.15)",
    };
  }
  if (lower.includes("proyek")) {
    return {
      themeBadge: "STUDIO PROYEK INTEGRASI",
      primary: "#f43f5e",
      secondary: "#6366f1",
      glowPrimary: "rgba(244, 63, 94, 0.24)",
      glowSecondary: "rgba(99, 102, 241, 0.2)",
      surfaceTint: "rgba(244, 63, 94, 0.15)",
    };
  }
  return {
    themeBadge: "ARSITEKTUR HTML5 SEMANTIK",
    primary: "#f25c2a",
    secondary: "#38bdf8",
    glowPrimary: "rgba(242, 92, 42, 0.24)",
    glowSecondary: "rgba(56, 189, 248, 0.16)",
    surfaceTint: "rgba(242, 92, 42, 0.15)",
  };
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

/* ── "The Web Trio: Origin of the Digital Realm" Anime Saga Metadata (All 23 Lessons) ── */

export function buildAnimeEpisodeMeta(
  lessonSlug: string,
  lessonTitle: string,
  courseSlug: string
): AnimeEpisodeMeta {
  const key = `${lessonSlug} ${courseSlug} ${lessonTitle}`.toLowerCase();

  // ── PROYEK AKHIR WEB (THE WEB TRIO CO-OP FINALE — 3 LESSONS) ──
  if (courseSlug.toLowerCase().includes("proyek") || key.includes("proyek")) {
    const baseCoop = {
      heroId: "web-trio" as const,
      heroBadge: "THE WEB TRIO · MODE GABUNGAN",
      shortHeroCall: "Trio Pahlawan Web",
      heroRole: "HTML Arsitek × CSS Penyihir Gaya × JS Pengendali Petir",
      heroArtworkUrl: "/images/anime-trio/web-trio-unite.jpg",
    };

    if (key.includes("struktur")) {
      return {
        ...baseCoop,
        sagaArcTitle: "FINAL SAGA · BABAK 1: PONDASI PAPAN TUGAS",
        signatureMove: "CO-OP STAGE 1: SEMANTIC BOARD BLUEPRINT",
        spokenMoveLabel: "Cetak Biru Papan Tugas",
        sceneActionBeat:
          "Di jembatan langit benteng digital, Sang Arsitek memimpin peletakan kerangka <header>, <main>, <form>, dan wadah daftar <ul> aplikasi Papan Tugas.",
        cliffhangerTeaser:
          "Kerangka semantik Papan Tugas telah berdiri kokoh — berikutnya Sang Penyihir Gaya CSS siap membalutnya dengan tata letak Flexbox responsif!",
      };
    }

    if (key.includes("desain") || key.includes("responsif")) {
      return {
        ...baseCoop,
        sagaArcTitle: "FINAL SAGA · BABAK 2: ANTARMUKA KRISTAL",
        signatureMove: "CO-OP STAGE 2: FLEX CARD & VIEWPORT SHIELD",
        spokenMoveLabel: "Perisai Flexbox Responsif",
        sceneActionBeat:
          "Sang Penyihir Gaya menyelimuti kerangka Papan Tugas dengan pembatas max-width, baris input Flexbox, dan kartu tugas yang adaptif di segala layar.",
        cliffhangerTeaser:
          "Antarmuka Papan Tugas kini berkilau presisi — saatnya Sang Pengendali Petir JS menyalakan mesin State Array & render DOM anti-XSS!",
      };
    }

    return {
      ...baseCoop,
      sagaArcTitle: "FINAL SAGA · PUNCAK: PENYATUAN TIGA PILAR",
      signatureMove: "ULTIMATE TRI-FORCE: STATE → SAFE RENDER → EVENT",
      spokenMoveLabel: "Jurus Pamungkas Tiga Pilar Web",
      sceneActionBeat:
        "Ketiga pahlawan menyatukan energi penuh: mencegah reload form dengan preventDefault(), mengelola State Array, dan merender DOM secara aman memakai textContent!",
      cliffhangerTeaser:
        "Benteng Aplikasi Papan Tugas resmi tuntas — kamu telah menguasai kolaborasi utuh HTML, CSS, dan JavaScript modern!",
    };
  }

  // ── JAVASCRIPT DASAR (THE SPARK — 6 LESSONS) ──
  if (courseSlug.toLowerCase().includes("javascript") || key.includes("js-")) {
    const baseSpark = {
      heroId: "js-spark" as const,
      heroBadge: "JS · PENGENDALI PETIR",
      shortHeroCall: "Sang Pengendali Petir JS",
      heroRole: "The Spark — Penggerak Logika & Interaksi Kilat",
      heroArtworkUrl: "/images/anime-trio/js-spark.jpg",
    };

    if (key.includes("fungsi") || key.includes("function")) {
      return {
        ...baseSpark,
        sagaArcTitle: "SPARK ARC I · GULUNGAN JURUS PAKAI ULANG",
        signatureMove: "KINETIC SCROLL: function(param) => return",
        spokenMoveLabel: "Gulungan Fungsi Kilat",
        sceneActionBeat:
          "Sang Pengendali Petir menyegel rumus perhitungan ke dalam kapsul function berparameter yang siap ditembakkan kapan saja tanpa duplikasi kode.",
        cliffhangerTeaser:
          "Mesin fungsi siap dipanggil berulang kali — di misi berikutnya kita ajarkan percabangan keputusan cerdas if dan else!",
      };
    }

    if (key.includes("kondisi")) {
      return {
        ...baseSpark,
        sagaArcTitle: "SPARK ARC II · GERBANG KEPUTUSAN LOGIKA",
        signatureMove: "LIGHTNING CROSSROADS: if (syarat === true)",
        spokenMoveLabel: "Gerbang Keputusan Logika",
        sceneActionBeat:
          "Di persimpangan sirkuit benteng, Sang Pengendali Petir menguji syarat ketat === untuk membelokkan aliran aksi ke jalur yang paling tepat.",
        cliffhangerTeaser:
          "Satu syarat berhasil diputuskan — bagaimana jika ratusan data menyerbu bersamaan? Siapkan jurus Array dan Perulangan!",
      };
    }

    if (key.includes("perulangan") || key.includes("array")) {
      return {
        ...baseSpark,
        sagaArcTitle: "SPARK ARC III · SERIBU BAYANGAN DATA",
        signatureMove: "TURBO BARRAGE: Array · for...of · .filter()",
        spokenMoveLabel: "Sabuk Petir Array",
        sceneActionBeat:
          "Sang Pengendali Petir menyusun koleksi objek ke dalam rak Array berindeks nol lalu memproses seluruh isinya secepat kilat dengan for...of dan filter.",
        cliffhangerTeaser:
          "Ribuan data tuntas diolah di konsol — kini saatnya menghubungkan petir JavaScript langsung ke elemen layar lewat DOM!",
      };
    }

    if (key.includes("event")) {
      return {
        ...baseSpark,
        sagaArcTitle: "SPARK ARC IV · SENSOR REFLEKS INTERAKTIF",
        signatureMove: "REACTIVE SPARK: addEventListener('click')",
        spokenMoveLabel: "Sensor Klik Petir",
        sceneActionBeat:
          "Sang Pengendali Petir menanamkan segel sensor addEventListener pada tombol dan form sehingga antarmuka langsung merespons sentuhan pengguna tanpa reload!",
        cliffhangerTeaser:
          "Seluruh jurus JS Dasar telah bangkit — bersiaplah menyatukan HTML, CSS, dan JavaScript di Saga Proyek Akhir Web!",
      };
    }

    if (key.includes("dom")) {
      return {
        ...baseSpark,
        sagaArcTitle: "SPARK ARC IV · JEMBATAN SARAF POHON DOM",
        signatureMove: "NEURAL BEAM: querySelector() · textContent",
        spokenMoveLabel: "Sinar Kendali DOM",
        sceneActionBeat:
          "Sang Pengendali Petir membidik simpul elemen HTML menggunakan querySelector lalu menyuntikkan pembaruan teks aman melalui textContent.",
        cliffhangerTeaser:
          "Elemen halaman kini patuh pada perintah kode — satu langkah lagi untuk memasang pemicu klik interaktif addEventListener!",
      };
    }

    return {
      ...baseSpark,
      sagaArcTitle: "SPARK ARC I · KAPSUL ENERGI MEMORI",
      signatureMove: "CORE VESSEL BIND: const · let · Tipe Data",
      spokenMoveLabel: "Kapsul Memori Variabel",
      sceneActionBeat:
        "Sang Pengendali Petir mengunci energi informasi ke dalam wadah tetap const dan papan skor dinamis let agar data siap diolah kapan pun.",
      cliffhangerTeaser:
        "Kapsul memori variabel sudah aktif — selanjutnya kita rakit mesin logika pakai-ulang dengan Function!",
    };
  }

  // ── CSS DASAR (THE STYLIST — 5 LESSONS) ──
  if (courseSlug.toLowerCase().includes("css") || key.includes("css")) {
    const baseStylist = {
      heroId: "css-stylist" as const,
      heroBadge: "CSS · PENYIHIR GAYA",
      shortHeroCall: "Sang Penyihir Gaya CSS",
      heroRole: "The Stylist — Arsitek Spektrum Warna & Tata Ruang",
      heroArtworkUrl: "/images/anime-trio/css-stylist.jpg",
    };

    if (key.includes("selector")) {
      return {
        ...baseStylist,
        sagaArcTitle: "STYLIST ARC I · BIDIKAN RUNE PRESISI",
        signatureMove: "ARCANE TARGET LOCK: elemen · .class · #id",
        spokenMoveLabel: "Bidikan Selektor Presisi",
        sceneActionBeat:
          "Sang Penyihir Gaya mengayunkan kuas kristal untuk membidik komponen spesifik memakai kelompok .class dan segel unik #id tanpa salah sasaran.",
        cliffhangerTeaser:
          "Bidikan elemen sudah akurat — selanjutnya kita buka rahasia empat lapis pelindung ruang lewat CSS Box Model!",
      };
    }

    if (key.includes("box-model") || key.includes("box model")) {
      return {
        ...baseStylist,
        sagaArcTitle: "STYLIST ARC II · MEDAN EMPAT LAPIS RUANG",
        signatureMove: "QUAD AURA BARRIER: padding · border · margin",
        spokenMoveLabel: "Empat Lapis Box Model",
        sceneActionBeat:
          "Sang Penyihir Gaya membentangkan perisai padding, bingkai border, dan jarak luar margin agar setiap kartu memiliki ruang napas proporsional.",
        cliffhangerTeaser:
          "Setiap kotak elemen kini rapi dan lega — saatnya menerbangkan mereka ke barisan sejajar otomatis dengan Flexbox!",
      };
    }

    if (key.includes("flexbox")) {
      return {
        ...baseStylist,
        sagaArcTitle: "STYLIST ARC III · LEVITASI REL MAGNETIS",
        signatureMove: "MAGNETIC RAIL SPELL: display: flex · gap",
        spokenMoveLabel: "Formasi Magnetis Flexbox",
        sceneActionBeat:
          "Dengan satu jentikan kuas display: flex, Sang Penyihir Gaya menyusun kartu dan menu melayang sejajar sempurna di sumbu utama dan silang.",
        cliffhangerTeaser:
          "Barisan komponen tampil memukau di layar lebar — kini saatnya menaklukkan layar ponsel lewat Media Queries Responsif!",
      };
    }

    if (key.includes("responsif")) {
      return {
        ...baseStylist,
        sagaArcTitle: "STYLIST ARC IV · JUBAH ADAPTASI LAYAR",
        signatureMove: "SHAPESHIFT @MEDIA: (max-width: 768px)",
        spokenMoveLabel: "Mantra Adaptasi Responsif",
        sceneActionBeat:
          "Sang Penyihir Gaya merapalkan sensor @media sehingga istana web otomatis beradaptasi mulus dari tiga kolom desktop menjadi satu kolom ponsel.",
        cliffhangerTeaser:
          "Istana web telah indah dan responsif, namun masih membisu — Sang Pengendali Petir JavaScript siap menghidupkannya!",
      };
    }

    return {
      ...baseStylist,
      sagaArcTitle: "STYLIST ARC I · KEBANGKITAN SPEKTRUM NEON",
      signatureMove: "PRISM AWAKENING: selector { properti: nilai; }",
      spokenMoveLabel: "Kuas Spektrum CSS",
      sceneActionBeat:
        "Sang Penyihir Gaya menyulap kerangka wireframe polos menjadi istana kristal berwarna dengan tipografi tajam dan palet modern.",
      cliffhangerTeaser:
        "Warna pertama telah menyala — di misi berikutnya kita pelajari jurus membidik elemen secara presisi dengan Selector CSS!",
    };
  }

  // ── HTML DASAR (THE ARCHITECT — 9 LESSONS) ──
  const baseArchitect = {
    heroId: "html-architect" as const,
    heroBadge: "HTML · SANG ARSITEK",
    shortHeroCall: "Sang Arsitek HTML",
    heroRole: "The Architect — Penempa Kerangka Dunia Digital",
    heroArtworkUrl: "/images/anime-trio/html-architect.jpg",
  };

  if (key.includes("struktur-dasar")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC I · CETAK BIRU BENTENG RESMI",
      signatureMove: "TRIPLE PILLAR SEAL: <!DOCTYPE> · <head> · <body>",
      spokenMoveLabel: "Segel Tiga Pilar Dokumen",
      sceneActionBeat:
        "Sang Arsitek menancapkan segel standar <!DOCTYPE html>, ruang metadata <head>, dan panggung utama <body> agar struktur halaman berdiri sah.",
      cliffhangerTeaser:
        "Pondasi resmi dokumen telah terkunci — selanjutnya kita dirikan enam menara mahkota judul <h1> hingga <h6>!",
    };
  }

  if (key.includes("heading")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC II · ENAM MENARA MAHKOTA JUDUL",
      signatureMove: "CROWN PILLAR FORGE: HIERARKI <h1>–<h6>",
      spokenMoveLabel: "Menara Hierarki Heading",
      sceneActionBeat:
        "Sang Arsitek menempa satu menara utama <h1> yang menjulang tegas diikuti menara sub-bab <h2> dan <h3> agar alur informasi langsung terbaca.",
      cliffhangerTeaser:
        "Menara judul sudah berdiri megah — kini kita pahat alinea cerita yang nyaman dibaca lewat Paragraf dan Format Teks!",
    };
  }

  if (key.includes("paragraf")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC II · PRASASTI ALINEA & PENEKANAN",
      signatureMove: "SEMANTIC ENGRAVE: <p> · <strong> · <em>",
      spokenMoveLabel: "Prasasti Semantik Teks",
      sceneActionBeat:
        "Sang Arsitek membelah dinding kalimat rapat menjadi blok alinea <p> yang lega serta menyalakan kristal penekanan makna <strong> dan <em>.",
      cliffhangerTeaser:
        "Prasasti teks kini jernih bermakna — saatnya membuka gerbang teleportasi antar-halaman memakai Tautan Hyperlink!",
    };
  }

  if (key.includes("tautan")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC III · PORTAL JARING ANTAR-HALAMAN",
      signatureMove: 'DIMENSIONAL ANCHOR: <a href="..." rel="noopener">',
      spokenMoveLabel: "Portal Jangkar Hyperlink",
      sceneActionBeat:
        "Sang Arsitek menembakkan jangkar cahaya <a href> yang menghubungkan satu halaman ke dimensi halaman lain dengan pengaman tab baru.",
      cliffhangerTeaser:
        "Jaringan portal navigasi telah aktif — berikutnya kita pasang bingkai proyeksi visual inklusif dengan elemen Gambar!",
    };
  }

  if (key.includes("gambar")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC III · PROYEKSI KRISTAL VISUAL",
      signatureMove: "VISION PRISM FRAME: <img src alt />",
      spokenMoveLabel: "Bingkai Proyeksi Gambar",
      sceneActionBeat:
        "Sang Arsitek merakit bingkai mandiri <img> yang memancarkan visual lewat src sekaligus menyuarakan deskripsi inklusif lewat atribut alt.",
      cliffhangerTeaser:
        "Galeri visual benteng sudah menyala — mari kita tata deretan butir informasi menggunakan Daftar List HTML!",
    };
  }

  if (key.includes("list")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC IV · FORMASI GULUNGAN DAFTAR",
      signatureMove: "TACTICAL SCROLL: <ul> · <ol> · <li>",
      spokenMoveLabel: "Formasi Daftar Semantik",
      sceneActionBeat:
        "Sang Arsitek menertibkan deretan item acak ke dalam formasi poin bebas <ul> dan urutan langkah presisi <ol> berlapis kapsul <li>.",
      cliffhangerTeaser:
        "Daftar satu dimensi sudah rapi — bagaimana jika datanya memiliki banyak baris dan kolom? Saatnya menempa Tabel HTML!",
    };
  }

  if (key.includes("tabel")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC IV · MATRIKS DATA BARIS & KOLOM",
      signatureMove: "GRID MATRIX ANVIL: <thead> · <tr> · <th> · <td>",
      spokenMoveLabel: "Matriks Tabel Presisi",
      sceneActionBeat:
        "Sang Arsitek menempa kisi matriks jadwal dengan kepala kolom <th> dan sel nilai <td> agar perbandingan data terbaca seketika.",
      cliffhangerTeaser:
        "Matriks tabel sudah presisi — kini tinggal gerbang terakhir kerajaan HTML: merakit terminal input pengguna <form>!",
    };
  }

  if (key.includes("formulir")) {
    return {
      ...baseArchitect,
      sagaArcTitle: "ARCHITECT ARC V · GERBANG TERMINAL PETUALANG",
      signatureMove: "GATEWAY TERMINAL: <form> · <label> · <input>",
      spokenMoveLabel: "Gerbang Formulir Interaktif",
      sceneActionBeat:
        "Sang Arsitek membangun gerbang komunikasi dua arah lengkap dengan pasangan <label for>, kolom <input>, dan tombol pengiriman.",
      cliffhangerTeaser:
        "Kerangka megah HTML selesai ditempa, namun warnanya masih polos — nantikan kedatangan Sang Penyihir Gaya CSS!",
    };
  }

  return {
    ...baseArchitect,
    sagaArcTitle: "ORIGIN OF THE DIGITAL REALM · EPISODE PEMBUKA",
    signatureMove: "FOUNDATION HAMMER: WIREFRAME AWAKENING",
    spokenMoveLabel: "Palu Fondasi HTML",
    sceneActionBeat:
      "Sang Arsitek menghantam lantai kehampaan digital dengan Palu Fondasi Oranye, membangkitkan pilar kerangka semantik HTML pertama!",
    cliffhangerTeaser:
      "Kerangka pertama telah bangkit di dunia digital — selanjutnya kita kunci cetak biru resmi <!DOCTYPE>, <head>, dan <body>!",
  };
}

/* ── Topic-Specific Hooks, Examples & Real-World Analogies for All 23 Lessons ── */

function buildHookAndAnalogy(
  lessonSlug: string,
  lessonTitle: string,
  courseSlug: string,
  cleanObjective: string
): { hook: HookComparison; analogy: AnalogyData; introNarration: string; analogyNarration: string } {
  const key = `${lessonSlug} ${courseSlug} ${lessonTitle}`.toLowerCase();

  // 0. Proyek Akhir Web — 3 Materi Spesifik Sesuai Tahapan Aplikasi Papan Tugas
  if (courseSlug.toLowerCase().includes("proyek") || lessonSlug.toLowerCase().startsWith("proyek-")) {
    if (key.includes("struktur")) {
      return {
        hook: {
          hookBadge: "KERANGKA APLIKASI PAPAN TUGAS",
          hookQuestion: "Bagaimana merancang kerangka HTML aplikasi agar siap menerima tata letak CSS dan logika JS?",
          beforeTitle: "DIV TANPA MAKNA SEMANTIK",
          beforePreview: "Tumpukan <div> acak tanpa <label> dan tanpa ID pengait sehingga sulit dijangkau skrip.",
          afterTitle: "ARSITEKTUR DOM SEMANTIK",
          afterHeadline: "<header> + <main> + <form> + <ul>",
          afterSubtext: "Formulir aksesibel berlabel jelas dan wadah daftar ber-ID siap dirender dinamis.",
          afterPill: "<main> · <label for> · <ul id>",
        },
        analogy: {
          emoji: "🏗️",
          metaphorTitle: "Analogi Pondasi Gedung Pusat Komando",
          metaphorBody:
            "Sebelum memasang panel kontrol dan layar pintar, arsitek menyiapkan ruang lobi (<header>), ruang kerja utama (<main>), loket input (<form>), dan papan pengumuman (<ul>)!",
          activePillar: "FULLSTACK",
          steps: [
            { icon: "🏛️", label: "Landmark Semantik", desc: "Memisahkan <header> dan <main> dengan jelas." },
            { icon: "✍️", label: "Form Aksesibel", desc: "Menghubungkan <label for> ke <input id>." },
            { icon: "📋", label: "Wadah Daftar <ul>", desc: "Menyiapkan kontainer target untuk item tugas." },
          ],
        },
        introNarration: `Selamat datang di babak pembuka Proyek Akhir! Lewat ${lessonTitle}, kita rancang kerangka semantik aplikasi Papan Tugas!`,
        analogyNarration:
          "Bayangkan merancang ruang komando: header menjadi papan nama, form menjadi loket masukan, dan ul menjadi papan daftar tugasnya!",
      };
    }

    if (key.includes("desain") || key.includes("responsif")) {
      return {
        hook: {
          hookBadge: "TATA LETAK KARTU PAPAN TUGAS",
          hookQuestion: "Bagaimana menata baris input dan kartu tugas agar rapi di monitor lebar sekaligus nyaman di ponsel?",
          beforeTitle: "FORM & DAFTAR MELEBAR KAKU",
          beforePreview: "Kotak input terlalu panjang di monitor besar dan tombol terpotong di layar ponsel.",
          afterTitle: "MAX-WIDTH + FLEXBOX KARTU",
          afterHeadline: "Kartu Tugas Proporsional & Responsif ✨",
          afterSubtext: "Kontainer terpusat max-width dengan baris Flexbox yang luwes di segala ukuran layar.",
          afterPill: "max-width · display: flex · @media",
        },
        analogy: {
          emoji: "🎨",
          metaphorTitle: "Analogi Meja Kerja Modular Ergonomis",
          metaphorBody:
            "Papan tugas yang nyaman membatasi lebar mejanya dengan max-width agar mata fokus di tengah, lalu menata kotak input dan tombol sejajar memakai rel Flexbox!",
          activePillar: "FULLSTACK",
          steps: [
            { icon: "📐", label: "Pembatas max-width", desc: "Menjaga lebar aplikasi tetap fokus di tengah." },
            { icon: "🧲", label: "Baris Flexbox", desc: "Menyejajarkan kolom input dengan tombol tambah." },
            { icon: "📱", label: "Adaptasi Seluler", desc: "Menyesuaikan susunan kartu pada layar sempit." },
          ],
        },
        introNarration: `Kerangka Papan Tugas sudah berdiri! Di materi ${lessonTitle}, Sang Penyihir Gaya CSS menata kartu tugas yang responsif!`,
        analogyNarration:
          "Layaknya meja kerja ergonomis, max-width menjaga fokus di tengah layar, sementara Flexbox merapikan baris input dan setiap kartu tugas!",
      };
    }

    return {
      hook: {
        hookBadge: "INTEGRASI STATE & RENDER AMAN",
        hookQuestion: "Bagaimana menghubungkan State Array JavaScript ke layar DOM tanpa reload dan bebas celah XSS?",
        beforeTitle: "RELOAD PENUH & RAWAN XSS",
        beforePreview: "Submit form me-refresh halaman sehingga data hilang, sementara innerHTML rawan injeksi skrip.",
        afterTitle: "POLA STATE → RENDER → EVENT",
        afterHeadline: "Aplikasi Papan Tugas Interaktif 🚀",
        afterSubtext: "Cegah reload lewat preventDefault(), kelola Array, dan render aman dengan textContent.",
        afterPill: "preventDefault() · createElement · textContent",
      },
      analogy: {
        emoji: "⚡",
        metaphorTitle: "Analogi Orkestra Tiga Instrumen Web",
        metaphorBody:
          "Di puncak proyek ini, tiga pilar berpadu serempak: kerangka HTML menangkap input, gaya CSS mempertegas status kartu, dan State JavaScript merender ulang daftar secara aman!",
        activePillar: "FULLSTACK",
        steps: [
          { icon: "🛑", label: "preventDefault()", desc: "Menahan reload bawaan saat form dikirim." },
          { icon: "📦", label: "State Array", desc: "Menyimpan koleksi objek tugas sebagai sumber data." },
          { icon: "🛡️", label: "Safe DOM Render", desc: "Membangun elemen dengan createElement & textContent." },
        ],
      },
      introNarration: `Inilah puncak kolaborasi The Web Trio! Lewat ${lessonTitle}, kita hidupkan aplikasi Papan Tugas utuh berstandar industri!`,
      analogyNarration:
        "Layaknya orkestra tiga instrumen, HTML, CSS, dan mesin State JavaScript bersatu menghidupkan aplikasi Papan Tugas yang aman!",
    };
  }

  // 1. HTML: Struktur Dasar Dokumen
  if (key.includes("struktur-dasar")) {
    return {
      hook: {
        hookBadge: "CETAK BIRU DOKUMEN RESMI",
        hookQuestion: "Mengapa browser butuh <head> dan <body> terpisah sebelum menampilkan halaman?",
        beforeTitle: "TAG TANPA STRUKTUR RESMI",
        beforePreview: "Judul tab kosong, karakter simbol rusak, browser masuk ke Quirks Mode lawas.",
        afterTitle: "DOKUMEN HTML5 STANDAR",
        afterHeadline: "<!DOCTYPE> + <head> + <body>",
        afterSubtext: "Metadata UTF-8 rapi di balik layar, konten visual tampil bersih di jendela utama.",
        afterPill: "<!DOCTYPE html> · lang=\"id\"",
      },
      analogy: {
        emoji: "🛂",
        metaphorTitle: "Analogi Surat Resmi & Amplop Pengiriman",
        metaphorBody:
          "Bayangkan mengirim paket ekspres: bagian <head> adalah label informasi di luar paket untuk kurir dan mesin pencari, sedangkan <body> adalah isi hadiah nyata yang dilihat penerima saat paket dibuka!",
        activePillar: "HTML",
        steps: [
          { icon: "📜", label: "<!DOCTYPE html>", desc: "Segel resmi penanda standar HTML5 modern." },
          { icon: "🧠", label: "Elemen <head>", desc: "Menyimpan pengaturan UTF-8 dan judul tab." },
          { icon: "🖥️", label: "Elemen <body>", desc: "Memuat seluruh elemen yang tampil di layar." },
        ],
      },
      introNarration: `Pernahkah kamu memperhatikan teks di tab atas browser? Itu diatur di tempat khusus yang tidak muncul di badan halaman! Yuk kuasai ${lessonTitle}!`,
      analogyNarration:
        "Bayangkan sepucuk paket resmi: bagian head adalah label informasi untuk browser, sedangkan body adalah isi visual yang benar-benar dinikmati pengunjung!",
    };
  }

  // 2. HTML: Heading
  if (key.includes("heading")) {
    return {
      hook: {
        hookBadge: "HIERARKI VISUAL & SEO",
        hookQuestion: "Mengapa pembaca web hanya butuh 3 detik untuk menangkap isi halaman yang rapi?",
        beforeTitle: "SEMUA TEKS UKURAN SAMA",
        beforePreview: "Berita Utama Hari Ini Cuaca Cerah Olahraga Nasional Teknologi...",
        afterTitle: "HIERARKI <h1> SAMPAI <h6>",
        afterHeadline: "Judul Tegas & Mudah Dipindai",
        afterSubtext: "Satu <h1> untuk topik utama, diikuti <h2> dan <h3> untuk sub-bagian terstruktur.",
        afterPill: "<h1> · <h2> · <h3>",
      },
      analogy: {
        emoji: "📰",
        metaphorTitle: "Analogi Tajuk Utama Surat Kabar",
        metaphorBody:
          "Di halaman depan koran, berita terpenting selalu dicetak paling besar sebagai <h1>, rubrik kategori sebagai <h2>, dan sub-topik sebagai <h3> agar pembaca langsung paham urutannya!",
        activePillar: "HTML",
        steps: [
          { icon: "👑", label: "<h1> Utama", desc: "Hanya satu judul induk per halaman web." },
          { icon: "📑", label: "<h2> Sub-Bab", desc: "Membagi topik besar menjadi bagian rapi." },
          { icon: "🔍", label: "<h3> Rincian", desc: "Menjelaskan sub-poin di bawah bagian <h2>." },
        ],
      },
      introNarration: `Kenapa artikel web yang bagus tidak pernah menulis semua judul dengan ukuran seragam? Di materi ${lessonTitle}, kita akan menata hierarki informasi layaknya editor profesional!`,
      analogyNarration:
        "Bayangkan halaman depan koran: h1 adalah berita utama terbesar, h2 adalah judul rubrik, dan h3 adalah sub-topik pendukung di bawahnya!",
    };
  }

  // 3. HTML: Paragraf & Format Teks
  if (key.includes("paragraf")) {
    return {
      hook: {
        hookBadge: "TIPOGRAFI & PENEKANAN MAKNA",
        hookQuestion: "Apa bedanya menebalkan teks biasa dengan memberi penekanan makna lewat <strong>?",
        beforeTitle: "DINDING TEKS TANPA JEDA",
        beforePreview: "Kalimat panjang menyatu tanpa paragraf dan kata penting tenggelam begitu saja.",
        afterTitle: "PARAGRAF & SEMANTIK TEKS",
        afterHeadline: "Nyaman Dibaca & Bermakna",
        afterSubtext: "Tag <p> memberi jeda napas antar alinea, <strong> dan <em> menyorot kata kunci.",
        afterPill: "<p> · <strong> · <em>",
      },
      analogy: {
        emoji: "📖",
        metaphorTitle: "Analogi Stabilo & Intonasi Buku",
        metaphorBody:
          "Saat membaca buku, paragraf <p> memberi jeda istirahat mata, sementara <strong> seperti stabilo tebal untuk hal penting dan <em> memberi intonasi penekanan suara!",
        activePillar: "HTML",
        steps: [
          { icon: "📝", label: "Paragraf <p>", desc: "Memisahkan blok kalimat dengan jarak rapi." },
          { icon: "💪", label: "Tag <strong>", desc: "Menandai informasi bernilai sangat penting." },
          { icon: "✨", label: "Tag <em>", desc: "Memberi penekanan miring berintonasi khusus." },
        ],
      },
      introNarration: `Teks web yang menumpuk tanpa paragraf bikin pembaca cepat lelah! Lewat ${lessonTitle}, kita akan merapikan alinea sekaligus memberi penekanan makna yang tepat!`,
      analogyNarration:
        "Anggap tag p sebagai jeda alinea buku, strong sebagai stabilo penanda kalimat penting, dan em sebagai intonasi khusus saat berbicara!",
    };
  }

  // 4. HTML: Tautan (Link)
  if (key.includes("tautan")) {
    return {
      hook: {
        hookBadge: "JARING PENGHUBUNG WEB",
        hookQuestion: "Tanpa satu tag ini, kita harus mengetik ulang URL secara manual setiap pindah halaman!",
        beforeTitle: "DOKUMEN TERISOLASI",
        beforePreview: "Pengguna terjebak di satu halaman tanpa tombol navigasi ke halaman lain.",
        afterTitle: "HYPERLINK <a href=\"...\">",
        afterHeadline: "Satu Klik Pindah Tujuan 🌐",
        afterSubtext: "Menghubungkan halaman internal, situs eksternal, hingga bagian spesifik di halaman.",
        afterPill: "<a href> · rel=\"noopener\"",
      },
      analogy: {
        emoji: "🚪",
        metaphorTitle: "Analogi Pintu Portal Berpetunjuk Arah",
        metaphorBody:
          "Tag <a> adalah pintu portal di dunia web, sedangkan atribut href adalah alamat koordinat tujuannya. Begitu diklik, pengunjung langsung diteleportasi ke halaman sasaran!",
        activePillar: "HTML",
        steps: [
          { icon: "🧭", label: "Atribut href", desc: "Menentukan URL atau ID seksi tujuan." },
          { icon: "🏷️", label: "Teks Tautan", desc: "Kalimat jelas yang diklik oleh pengguna." },
          { icon: "🛡️", label: "rel=\"noopener\"", desc: "Pengaman wajib saat membuka tab baru." },
        ],
      },
      introNarration: `Huruf H pada HTML berarti HyperText — artinya teks yang saling terhubung! Pada materi ${lessonTitle}, kita akan merakit pintu navigasi antar-halaman web!`,
      analogyNarration:
        "Bayangkan tag anchor a sebagai pintu portal, dan atribut href sebagai alamat tujuannya. Sekali klik, pengguna langsung berpindah ke halaman tujuan!",
    };
  }

  // 5. HTML: Gambar
  if (key.includes("gambar")) {
    return {
      hook: {
        hookBadge: "VISUAL & AKSESIBILITAS",
        hookQuestion: "Apa yang dibaca oleh pengguna tunanetra atau saat koneksi lambat ketika gambar gagal dimuat?",
        beforeTitle: "GAMBAR TANPA ATRIBUT ALT",
        beforePreview: "[Ikon Gambar Rusak] — Pembaca layar hanya mengeja nama file acak IMG_9921.jpg.",
        afterTitle: "ELEMEN <img src alt />",
        afterHeadline: "Visual Tajam & Inklusif 🖼️",
        afterSubtext: "Gambar tampil proporsional dan tetap bermakna berkat deskripsi teks alternatif alt.",
        afterPill: "<img src=\"...\" alt=\"...\" />",
      },
      analogy: {
        emoji: "🖼️",
        metaphorTitle: "Analogi Bingkai Foto & Kartu Keterangan Museum",
        metaphorBody:
          "Di museum, setiap lukisan memiliki kartu deskripsi di sampingnya. Di HTML, src memajang fotonya, sedangkan alt adalah narator setia yang menjelaskan isi foto saat gambar tak terlihat!",
        activePillar: "HTML",
        steps: [
          { icon: "🔗", label: "Atribut src", desc: "Alamat sumber berkas atau URL gambar." },
          { icon: "♿", label: "Atribut alt", desc: "Deskripsi wajib untuk pembaca layar & SEO." },
          { icon: "📐", label: "Self-Closing", desc: "Elemen mandiri tanpa tag penutup </img>." },
        ],
      },
      introNarration: `Sebuah gambar bernilai seribu kata, tetapi bagaimana jika gambar gagal dimuat? Di materi ${lessonTitle}, kita belajar menampilkan visual yang tajam sekaligus ramah aksesibilitas!`,
      analogyNarration:
        "Bayangkan memajang foto di galeri museum: atribut src menampilkan gambarnya, sedangkan atribut alt adalah teks keterangan bagi pengunjung difabel maupun koneksi lambat!",
    };
  }

  // 6. HTML: List
  if (lessonSlug.toLowerCase().includes("list") || /\blist\b/.test(key)) {
    return {
      hook: {
        hookBadge: "ORGANISASI BUTIR DATA",
        hookQuestion: "Kapan kita memakai daftar peluru <ul> dan kapan wajib memakai nomor urut <ol>?",
        beforeTitle: "DAFTAR MANUAL BERANTAKAN",
        beforePreview: "- Kopi - Teh - Gula (menyatu dalam satu baris dan sulit dirapikan CSS).",
        afterTitle: "DAFTAR SEMANTIK <ul> & <ol>",
        afterHeadline: "Butir Rapi & Mudah Diatur",
        afterSubtext: "Gunakan <ul> untuk menu atau fitur, dan <ol> untuk langkah resep berurutan.",
        afterPill: "<ul> · <ol> · <li>",
      },
      analogy: {
        emoji: "📋",
        metaphorTitle: "Analogi Daftar Belanja vs Resep Masakan",
        metaphorBody:
          "Daftar belanja tidak peduli urutan barang yang diambil dulu — itulah <ul>! Sebaliknya, langkah memasak mie harus berurutan dari 1 sampai selesai — itulah peran <ol>!",
        activePillar: "HTML",
        steps: [
          { icon: "•", label: "Unordered <ul>", desc: "Daftar poin tanpa urutan prioritas." },
          { icon: "1️⃣", label: "Ordered <ol>", desc: "Daftar langkah bernomor urut otomatis." },
          { icon: "📌", label: "List Item <li>", desc: "Membungkus masing-masing butir di dalamnya." },
        ],
      },
      introNarration: `Mulai dari daftar belanja hingga bilah navigasi situs modern, semuanya dibangun dari elemen daftar! Yuk pelajari ${lessonTitle} dengan cepat dan praktis!`,
      analogyNarration:
        "Ingat perbedaan mudah ini: daftar belanja bebas urutan memakai ul, sedangkan langkah resep berurutan memakai ol, dan tiap butirnya dibungkus tag li!",
    };
  }

  // 7. HTML: Tabel
  if (key.includes("tabel")) {
    return {
      hook: {
        hookBadge: "DATA BARIS & KOLOM PRESISI",
        hookQuestion: "Bagaimana menyajikan jadwal, daftar harga, atau laporan nilai agar mudah dibandingkan?",
        beforeTitle: "ANGKA TANPA KOLOM SEJAJAR",
        beforePreview: "Senin Matematika 08:00 Selasa Fisika 09:30 — mata bingung mencocokkan baris!",
        afterTitle: "TABEL DATA <table> SEMANTIK",
        afterHeadline: "Matriks Data Super Jelas 📊",
        afterSubtext: "Kepala kolom <th> memperjelas kategori, sel <td> menyusun nilai sejajar presisi.",
        afterPill: "<thead> · <tr> · <th> · <td>",
      },
      analogy: {
        emoji: "🛫",
        metaphorTitle: "Analogi Papan Jadwal Keberangkatan Bandara",
        metaphorBody:
          "Papan informasi bandara selalu punya baris judul kolom di bagian atas (<thead> & <th>) dan deretan baris penerbangan (<tr> & <td>) agar ribuan penumpang bisa membaca jadwal dalam sekejap!",
        activePillar: "HTML",
        steps: [
          { icon: "🗂️", label: "<thead> & <th>", desc: "Judul kolom tebal pemberi konteks data." },
          { icon: "↔️", label: "Table Row <tr>", desc: "Mendefinisikan satu baris mendatar." },
          { icon: "🔢", label: "Table Data <td>", desc: "Sel penyimpan nilai pada tiap kolom." },
        ],
      },
      introNarration: `Saat berhadapan dengan jadwal atau laporan angka, paragraf biasa tidak akan sanggup merapikannya! Mari kita rakit matriks informasi lewat ${lessonTitle}!`,
      analogyNarration:
        "Bayangkan papan jadwal di bandara: th menjadi kepala kolom penunjuk kategori, tr membentuk baris mendatar, dan td mengisi setiap kotak datanya!",
    };
  }

  // 8. HTML: Formulir
  if (key.includes("formulir")) {
    return {
      hook: {
        hookBadge: "KOMUNIKASI DUA ARAH",
        hookQuestion: "Bagaimana halaman login, pencarian, dan checkout menerima ketikan dari pengguna?",
        beforeTitle: "INPUT TANPA LABEL JELAS",
        beforePreview: "Kotak kosong membingungkan tanpa keterangan dan sulit diklik di layar ponsel.",
        afterTitle: "FORMULIR TERSTRUKTUR <form>",
        afterHeadline: "Input Ramah Pengguna ✍️",
        afterSubtext: "Pasangan <label for> dan <input id> memperluas area klik dan memvalidasi data.",
        afterPill: "<form> · <label> · <input>",
      },
      analogy: {
        emoji: "🛎️",
        metaphorTitle: "Analogi Formulir Meja Resepsionis Hotel",
        metaphorBody:
          "Formulir HTML seperti lembar registrasi tamu: <label> adalah keterangan nama kolomnya, <input> adalah kotak tempat menulis sesuai jenis datanya, dan <button> menyerahkannya ke petugas!",
        activePillar: "HTML",
        steps: [
          { icon: "🏷️", label: "<label for>", desc: "Menghubungkan keterangan dengan kotak input." },
          { icon: "⌨️", label: "<input type>", desc: "Menyesuaikan papan ketik email, teks, atau sandi." },
          { icon: "📨", label: "Submit Button", desc: "Mengirimkan seluruh isian formulir." },
        ],
      },
      introNarration: `Tanpa formulir, kita tidak akan bisa login, mencari video, atau memesan makanan secara online! Yuk bangun gerbang interaksi pengguna di ${lessonTitle}!`,
      analogyNarration:
        "Anggap formulir web seperti meja resepsionis digital: label memberi petunjuk kolom, input menerima ketikan tamu, dan tombol submit mengirimkan datanya!",
    };
  }

  // 9. CSS: Selector Dasar
  if (key.includes("selector")) {
    return {
      hook: {
        hookBadge: "PENARGETAN ELEMEN PRESISI",
        hookQuestion: "Bagaimana mewarnai satu tombol spesial tanpa ikut mengubah puluhan tombol lain di halaman?",
        beforeTitle: "SEMUA PARAGRAF IKUT BERUBAH",
        beforePreview: "Menulis p { color: red } membuat seluruh teks halaman ikut memerah semua!",
        afterTitle: "SELECTOR .class & #id",
        afterHeadline: "Target Tepat Sasaran 🎯",
        afterSubtext: "Gunakan tag untuk gaya dasar, .class untuk komponen berulang, dan #id yang unik.",
        afterPill: "elemen · .kartu · #utama",
      },
      analogy: {
        emoji: "🎯",
        metaphorTitle: "Analogi Panggilan Pengumuman di Kelas",
        metaphorBody:
          "Selector tag seperti memanggil 'Semua Siswa!', selector .class seperti memanggil 'Tim Basket!', sedangkan selector #id seperti memanggil satu Nomor Induk Siswa yang unik!",
        activePillar: "CSS",
        steps: [
          { icon: "🌐", label: "Tag Selector", desc: "Mengatur seluruh elemen bertipe sama (p, h1)." },
          { icon: "🎨", label: ".class Selector", desc: "Gaya fleksibel yang bisa dipakai berulang kali." },
          { icon: "🔑", label: "#id Selector", desc: "Target spesifik berefek prioritas tinggi." },
        ],
      },
      introNarration: `Bayangkan ingin mengecat satu pintu kamar tapi seluruh tembok rumah ikut berubah warna! Di materi ${lessonTitle}, kamu akan belajar membidik elemen dengan akurasi tinggi!`,
      analogyNarration:
        "Selector CSS ibarat cara memanggil orang di ruangan: tag memanggil semua orang, titik class memanggil kelompok tertentu, dan pagar id menunjuk satu individu unik!",
    };
  }

  // 10. CSS: Box Model
  if (key.includes("box model") || key.includes("box-model")) {
    return {
      hook: {
        hookBadge: "RAHASIA RUANG TATA LETAK",
        hookQuestion: "Kenapa elemen web sering tampak terlalu sempit atau saling menabrak?",
        beforeTitle: "TANPA BOX MODEL",
        beforePreview: "Teks menempel ke garis tepi, kartu berhimpitan tanpa ruang napas.",
        afterTitle: "DENGAN BOX MODEL PRESISI",
        afterHeadline: "Ruang Lega & Proporsional",
        afterSubtext: "Padding memberi ruang dalam, border mempertegas tepi, margin menjaga jarak.",
        afterPill: "padding · border · margin",
      },
      analogy: {
        emoji: "🖼️",
        metaphorTitle: "Analogi Bingkai Lukisan Berlapis",
        metaphorBody:
          "Setiap elemen HTML adalah kotak berlapis: kanvas lukisan adalah Content, jarak putih di dalam kaca adalah Padding, kayu bingkainya adalah Border, dan jarak antar lukisan di dinding adalah Margin!",
        activePillar: "CSS",
        steps: [
          { icon: "🎨", label: "Padding", desc: "Ruang lega di antara teks dan garis batas." },
          { icon: "🪵", label: "Border", desc: "Garis bingkai pembungkus kotak elemen." },
          { icon: "📏", label: "Margin & box-sizing", desc: "Jarak luar antar elemen agar tidak bertabrakan." },
        ],
      },
      introNarration: `Pernah bingung kenapa kartu web buatanmu terasa sesak dan saling menempel? Di materi ${lessonTitle}, kita bongkar rahasia empat lapis kotak yang dipakai semua desainer UI!`,
      analogyNarration:
        "Bayangkan lukisan di dinding galeri: ada kanvas utama, ruang dalam padding, bingkai border, serta jarak luar margin terhadap lukisan di sebelahnya!",
    };
  }

  // 11. CSS: Responsif & Media Queries
  if (key.includes("responsif")) {
    return {
      hook: {
        hookBadge: "ADAPTASI MULTI-LAYAR",
        hookQuestion: "Mengapa situs profesional otomatis menyusun ulang kolomnya saat dibuka di layar ponsel?",
        beforeTitle: "DESAIN KAKU DESKTOP-ONLY",
        beforePreview: "Pengguna HP terpaksa menggeser layar ke samping dan memperbesar teks kecil.",
        afterTitle: "MEDIA QUERIES RESPONSIF",
        afterHeadline: "Nyaman di Laptop & Ponsel 📱",
        afterSubtext: "Aturan @media mendeteksi lebar layar dan mengubah arah kolom secara mulus.",
        afterPill: "@media (max-width: 768px)",
      },
      analogy: {
        emoji: "🦎",
        metaphorTitle: "Analogi Air di Dalam Wadah Berbeda",
        metaphorBody:
          "Desain responsif seperti air jernih: saat dituang ke mangkuk lebar (monitor) ia melebar tiga kolom, dan saat dituang ke gelas ramping (ponsel) ia otomatis menyesuaikan diri menjadi satu kolom rapi!",
        activePillar: "CSS",
        steps: [
          { icon: "📐", label: "Satuan Luwes", desc: "Memakai %, rem, dan max-width yang elastis." },
          { icon: "🔀", label: "flex-wrap", desc: "Mengizinkan kartu turun ke baris berikutnya." },
          { icon: "📡", label: "@media Query", desc: "Mengaktifkan gaya khusus pada batas lebar layar." },
        ],
      },
      introNarration: `Lebih dari separuh pengunjung internet membuka web lewat ponsel genggam! Lewat ${lessonTitle}, halaman buatanmu akan tampil memukau di ukuran layar apa pun!`,
      analogyNarration:
        "Desain responsif bekerja layaknya air yang mengikuti bentuk wadahnya: melebar anggun di layar laptop, dan menyusun satu kolom nyaman di layar ponsel!",
    };
  }

  // 12. CSS: Flexbox
  if (key.includes("flexbox")) {
    return {
      hook: {
        hookBadge: "SISTEM BARIS & KOLOM ELASTIS",
        hookQuestion: "Bagaimana meratakan logo di kiri dan menu navigasi di kanan hanya dengan dua baris CSS?",
        beforeTitle: "POSISI MANUAL RUMIT",
        beforePreview: "Menu jatuh ke baris bawah dan sulit diratakan tepat di tengah vertikal.",
        afterTitle: "DENGAN DISPLAY: FLEX",
        afterHeadline: "Sejajar Instan & Presisi ⚡",
        afterSubtext: "justify-content dan align-items mengatur distribusi ruang dalam sekejap.",
        afterPill: "display: flex · space-between",
      },
      analogy: {
        emoji: "🧲",
        metaphorTitle: "Analogi Rel Magnetis Pintar",
        metaphorBody:
          "Begitu kontainer induk diberi display: flex, ia berubah menjadi rel magnetis pintar: semua elemen anak langsung berbaris rapi, rata tengah, atau berbagi jarak sama rata secara otomatis!",
        activePillar: "CSS",
        steps: [
          { icon: "📦", label: "display: flex", desc: "Mengubah elemen induk menjadi flex container." },
          { icon: "↔️", label: "justify-content", desc: "Mengatur perataan sepanjang sumbu utama." },
          { icon: "↕️", label: "align-items & gap", desc: "Meratakan sumbu silang dan celah antar item." },
        ],
      },
      introNarration: `Dulu meratakan elemen tepat di tengah layar adalah mimpi buruk developer web! Dengan ${lessonTitle}, kamu bisa menata navigasi dan kartu hanya dalam hitungan detik!`,
      analogyNarration:
        "Bayangkan Flexbox seperti rel magnetis pintar: cukup pasang pada elemen induk, maka seluruh item di dalamnya langsung berbaris sejajar dan rapi!",
    };
  }

  // 13. CSS: Apa Itu CSS
  if (key.includes("css")) {
    return {
      hook: {
        hookBadge: "TRANSFORMASI ESTETIKA WEB",
        hookQuestion: "Tahukah kamu? Tanpa CSS, seluruh situs modern akan tampak seperti dokumen hitam-putih tahun 1995!",
        beforeTitle: "HTML POLOS TANPA GAYA",
        beforePreview: "Judul Hitam Kaku. Teks polos tanpa warna, tanpa jarak, tanpa kepribadian.",
        afterTitle: "DISULAP DENGAN CSS3",
        afterHeadline: "Antarmuka Studio Modern ✨",
        afterSubtext: "Tipografi bersih, palet warna memikat, dan tata ruang yang nyaman dipandang.",
        afterPill: "selector { properti: nilai; }",
      },
      analogy: {
        emoji: "🎨",
        metaphorTitle: "Analogi Arsitek Interior & Tata Cahaya",
        metaphorBody:
          "Jika HTML adalah dinding bata rumah, maka CSS adalah desainer interiornya! CSS yang menentukan warna cat, jenis huruf, pencahayaan, dan suasana ruangannya.",
        activePillar: "CSS",
        steps: [
          { icon: "🎯", label: "Selector", desc: "Menunjuk elemen HTML yang ingin dihias." },
          { icon: "🖌️", label: "Properti", desc: "Memilih aspek seperti color atau font-size." },
          { icon: "✨", label: "External CSS", desc: "Praktik terbaik memisahkan file style.css." },
        ],
      },
      introNarration: `Coba bayangkan jika aplikasi favoritmu tampil hitam putih seperti kertas fotokopi! Di materi ${lessonTitle}, kita akan menghidupkan warna dan gaya pada struktur HTML!`,
      analogyNarration:
        "Jika HTML adalah kerangka bangunan, maka CSS adalah desainer interiornya yang memilihkan warna, tipografi, dan keindahan ruangannya!",
    };
  }

  // 14. JS: Fungsi
  if (key.includes("fungsi") || key.includes("function")) {
    return {
      hook: {
        hookBadge: "BLOK LOGIKA PAKAI ULANG",
        hookQuestion: "Mengapa programmer profesional pantang menyalin-tempel rumus yang sama berulang kali?",
        beforeTitle: "KODE DUPLIKAT BERULANG",
        beforePreview: "Menulis ulang rumus panjang 10 kali — sekali salah rumus, harus perbaiki di 10 tempat!",
        afterTitle: "DIBUNGKUS DALAM FUNCTION",
        afterHeadline: "Tulis Sekali, Panggil Kapan Saja ⚡",
        afterSubtext: "Kirimkan argumen lewat parameter, dan terima hasilnya secara bersih lewat return.",
        afterPill: "function(param) · return",
      },
      analogy: {
        emoji: "☕",
        metaphorTitle: "Analogi Mesin Espresso Otomatis",
        metaphorBody:
          "Fungsi ibarat mesin kopi otomatis: biji kopi dan susu yang kamu masukkan adalah Parameter, proses seduh di dalamnya adalah Blok Kode, dan secangkir kopi hangat yang keluar adalah nilai Return!",
        activePillar: "JS",
        steps: [
          { icon: "🫘", label: "Parameter", desc: "Bahan masukan dinamis yang diterima fungsi." },
          { icon: "⚙️", label: "Badan Fungsi", desc: "Resep perhitungan yang diproses di dalam { }." },
          { icon: "🎁", label: "Return Value", desc: "Hasil matang yang dikirim balik ke pemanggil." },
        ],
      },
      introNarration: `Menyalin kode yang sama berulang-ulang adalah resep munculnya bug! Lewat ${lessonTitle}, kita akan merakit mesin logika pintar yang cukup ditulis satu kali saja!`,
      analogyNarration:
        "Bayangkan fungsi seperti mesin kopi otomatis: masukkan bahan lewat parameter, biarkan mesin memprosesnya, lalu ambil hasilnya lewat perintah return!",
    };
  }

  // 15. JS: Kondisi (if/else)
  if (key.includes("kondisi")) {
    return {
      hook: {
        hookBadge: "KEPUTUSAN CERDAS OTOMATIS",
        hookQuestion: "Bagaimana aplikasi tahu kapan harus menyapa 'Selamat Pagi' atau menolak kata sandi salah?",
        beforeTitle: "PROGRAM KAKU SATU JALUR",
        beforePreview: "Menampilkan pesan yang sama terus-menerus tanpa peduli situasi pengguna.",
        afterTitle: "PERCABANGAN IF / ELSE IF / ELSE",
        afterHeadline: "Pintar Mengambil Keputusan 🧠",
        afterSubtext: "Mengevaluasi perbandingan ketat (===) untuk memilih jalur aksi yang tepat.",
        afterPill: "if (skor >= 80) · ===",
      },
      analogy: {
        emoji: "🚦",
        metaphorTitle: "Analogi Persimpangan & Penjaga Gerbang",
        metaphorBody:
          "Kondisi if/else bekerja seperti penjaga gerbang taman bermain: JIKA tinggi badan memenuhi syarat maka silakan naik wahana, JIKA TIDAK maka diarahkan ke jalur wahana keluarga yang aman!",
        activePillar: "JS",
        steps: [
          { icon: "🔍", label: "Uji Kondisi", desc: "Mengecek ekspresi bernilai true atau false." },
          { icon: "⚖️", label: "Operator ===", desc: "Membandingkan nilai sekaligus tipe datanya." },
          { icon: "🔀", label: "Jalur Alternatif", desc: "Menangani kondisi lain lewat else if dan else." },
        ],
      },
      introNarration: `Bagaimana program bisa berpikir dan memilih tindakan sesuai waktu atau skor pengguna? Di materi ${lessonTitle}, kita ajarkan logika pengambilan keputusan pada kode kita!`,
      analogyNarration:
        "Anggap if dan else seperti persimpangan jalan pintar: program memeriksa syaratnya terlebih dahulu, lalu memilih jalur eksekusi yang paling tepat!",
    };
  }

  // 16. JS: Array & Perulangan
  if (key.includes("perulangan") || key.includes("array")) {
    return {
      hook: {
        hookBadge: "PENGOLAHAN KOLEKSI DATA",
        hookQuestion: "Bagaimana marketplace menampilkan 1.000 produk tanpa menulis 1.000 variabel satu per satu?",
        beforeTitle: "VARIABEL MANUAL SATU-SATU",
        beforePreview: "const tugas1, const tugas2, const tugas3... tidak mungkin dikelola saat data bertambah!",
        afterTitle: "ARRAY + LOOP & FILTER",
        afterHeadline: "Ratusan Data Selesai Sekejap 🚀",
        afterSubtext: "Simpan koleksi di Array [ ], saring dengan .filter(), dan proses lewat for...of.",
        afterPill: "Array · for...of · .filter()",
      },
      analogy: {
        emoji: "🏭",
        metaphorTitle: "Analogi Rak Gudang Bernomor & Sabuk Konveyor",
        metaphorBody:
          "Array adalah rak panjang bernomor urut mulai dari indeks 0, sedangkan perulangan for...of adalah sabuk konveyor otomatis yang memeriksa setiap kotak di rak dari awal sampai akhir tanpa lelah!",
        activePillar: "JS",
        steps: [
          { icon: "📚", label: "Indeks Mulai 0", desc: "Elemen pertama selalu diakses lewat [0]." },
          { icon: "🔄", label: "for...of Loop", desc: "Membaca setiap item koleksi secara berurutan." },
          { icon: "✨", label: ".map & .filter", desc: "Menyaring dan membentuk Array baru secara bersih." },
        ],
      },
      introNarration: `Tidak mungkin kita membuat seratus variabel berbeda untuk seratus daftar tugas! Di materi ${lessonTitle}, kita olah ribuan data cukup dengan beberapa baris kode elegan!`,
      analogyNarration:
        "Bayangkan Array sebagai rak berlaci mulai dari nomor nol, dan perulangan sebagai sabuk konveyor yang memproses setiap isinya secara otomatis!",
    };
  }

  // 17. JS: Manipulasi DOM & Event
  if (key.includes("dom") || key.includes("event")) {
    const isEvent = key.includes("event");
    return {
      hook: {
        hookBadge: isEvent ? "REAKSI INTERAKTIF REAL-TIME" : "JEMBATAN JS KE LAYAR HTML",
        hookQuestion: isEvent
          ? "Bagaimana halaman web bisa langsung bereaksi detik itu juga saat tombol diklik atau diketik?"
          : "Bagaimana kode JavaScript bisa menjangkau dan mengubah teks <h1> yang sudah tampil di layar?",
        beforeTitle: "HALAMAN PASIF MEMBISU",
        beforePreview: "Tombol ditekan berkali-kali tetapi teks dan tampilan layar tidak bergeming.",
        afterTitle: isEvent ? "EVENT LISTENER AKTIF" : "DOM QUERY & TEXTCONTENT",
        afterHeadline: isEvent ? "Respons Instan Tanpa Reload ⚡" : "Teks & Gaya Berubah Dinamis ✨",
        afterSubtext: isEvent
          ? "addEventListener menangkap klik dan ketikan pengguna secara langsung."
          : "document.querySelector memilih elemen dan textContent memperbaruinya dengan aman.",
        afterPill: isEvent ? "addEventListener('click')" : "querySelector · textContent",
      },
      analogy: {
        emoji: isEvent ? "🔔" : "🕹️",
        metaphorTitle: isEvent
          ? "Analogi Sensor Bel Pintu Pintar"
          : "Analogi Remot Kontrol Layar Televisi",
        metaphorBody: isEvent
          ? "addEventListener seperti memasang sensor bel pintar pada tombol: ia siaga mendengarkan, dan begitu jari pengunjung menekan tombol, fungsi balasan langsung dijalankan!"
          : "DOM adalah pohon objek dari halaman HTML, dan querySelector adalah sinar inframerah remot kontrol untuk memilih elemen mana yang ingin diubah teks atau warnanya!",
        activePillar: "JS",
        steps: [
          { icon: "🎯", label: "querySelector", desc: "Memilih elemen HTML memakai selector CSS." },
          { icon: "🛡️", label: "textContent", desc: "Mengubah isi teks dengan aman dari celah XSS." },
          { icon: "⚡", label: "Event Handler", desc: "Menjalankan aksi saat pengguna berinteraksi." },
        ],
      },
      introNarration: `Inilah momen paling seru dalam pemrograman web: saat kode JavaScript menyentuh halaman HTML dan membuatnya hidup! Yuk kuasai ${lessonTitle}!`,
      analogyNarration: isEvent
        ? "Bayangkan Event Listener seperti sensor bel pintar yang langsung menjalankan fungsi begitu pengguna mengklik tombol atau mengetik sesuatu!"
        : "Bayangkan querySelector sebagai remot kontrol presisi untuk memilih elemen di layar lalu mengubah isinya secara instan lewat textContent!",
    };
  }

  // 18. JS: Variabel
  if (key.includes("variabel") || key.includes("javascript")) {
    return {
      hook: {
        hookBadge: "MEMORI & TIPE DATA",
        hookQuestion: "Bagaimana aplikasi mengingat nama pengguna, jumlah saldo, dan status login setiap saat?",
        beforeTitle: "DATA MENGUAP TANPA WADAH",
        beforePreview: "Nilai perhitungan langsung hilang karena tidak disimpan ke dalam pengenal memori.",
        afterTitle: "DEKLARASI CONST & LET",
        afterHeadline: "Data Tersimpan Aman & Jelas 📦",
        afterSubtext: "Gunakan const sebagai pilihan utama, dan let khusus nilai yang berubah.",
        afterPill: "const · let · `Template ${}`",
      },
      analogy: {
        emoji: "🗄️",
        metaphorTitle: "Analogi Kotak Brankas vs Papan Skor",
        metaphorBody:
          "Variabel adalah kotak penyimpanan berlabel nama. Kata kunci const seperti kotak bersegel tetap yang aman dari penimpaan, sedangkan let seperti papan skor pertandingan yang angkanya bisa diperbarui!",
        activePillar: "JS",
        steps: [
          { icon: "🔒", label: "const (Default)", desc: "Referensi tetap — mencegah perubahan tak sengaja." },
          { icon: "🔄", label: "let (Dinamis)", desc: "Dipakai saat nilai memang perlu dihitung ulang." },
          { icon: "🏷️", label: "Tipe Data", desc: "String teks, Number angka, dan Boolean true/false." },
        ],
      },
      introNarration: `Setiap aplikasi hebat berawal dari kemampuan menyimpan dan mengelola informasi! Pada materi ${lessonTitle}, kita bangun fondasi memori JavaScript modern!`,
      analogyNarration:
        "Bayangkan const sebagai kotak bersegel tetap yang aman, sedangkan let sebagai papan skor yang nilainya boleh diperbarui seiring jalannya program!",
    };
  }

  // 20. HTML: Apa Itu HTML (Default)
  return {
    hook: {
      hookBadge: "FONDASI UTAMA DUNIA WEB",
      hookQuestion: "Pernah penasaran apa yang sebenarnya dibaca browser saat kamu membuka situs web modern?",
      beforeTitle: "TEKS MENTAH BERANTAKAN",
      beforePreview: "Judul Artikel Selamat datang klik tautan ini daftar menu hubungi kami...",
      afterTitle: "DENGAN ELEMEN HTML SEMANTIK",
      afterHeadline: lessonTitle,
      afterSubtext: cleanObjective,
      afterPill: "<!DOCTYPE html> · <body> · <h1>",
    },
    analogy: {
      emoji: "🏗️",
      metaphorTitle: "Analogi Cetak Biru & Kerangka Arsitektur",
      metaphorBody:
        "Sebelum sebuah gedung pencakar langit dipasangi kaca berkilau dan lift otomatis, insinyur wajib merakit kerangka baja utamanya. Di dunia web, HTML adalah kerangka fondasi tempat semuanya berdiri!",
      activePillar: "HTML",
      steps: [
        { icon: "🏷️", label: "Tag Pembuka & Penutup", desc: "Memberi tahu browser peran pasti setiap konten." },
        { icon: "🌳", label: "Hierarki Bersarang", desc: "Menyusun elemen induk dan anak secara rapi." },
        { icon: "♿", label: "Standar Semantik", desc: "Ramah mesin pencari dan alat bantu baca layar." },
      ],
    },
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
      const sepMatch = cleaned.match(/^([^:—–-]{2,36})\s*(?::|—|–|-)\s*(.{8,})$/);
      if (sepMatch && cards.length < 3) {
        const term = sepMatch[1]!.trim();
        const desc = sepMatch[2]!.trim();
        cards.push({
          badge: `POIN 0${cards.length + 1}`,
          title: term,
          detail: desc.length > 96 ? `${desc.slice(0, 93).trim()}...` : desc,
        });
        continue;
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

  if (cards.length === 1) {
    cards.push({
      badge: "POIN 02",
      title: "Struktur & Praktik Rapi",
      detail: fallbackObjective,
    });
  }

  if (cards.length === 2) {
    cards.push({
      badge: "POIN 03",
      title: "Kesiapan Eksperimen Live",
      detail: "Uji langsung perubahan sintaks pada pratinjau sandbox agar pemahaman melekat kuat.",
    });
  }

  const bullets = cards.map((c) => `${c.title}: ${c.detail}`);
  return { bullets, cards: cards.slice(0, 3) };
}

function extractAnatomyData(
  markdown: string,
  codeExample: string | null | undefined,
  courseSlug: string,
  lessonSlug = ""
): { snippet: string; callouts: AnatomyCallout[]; narration: string } {
  const fenceMatch = markdown.match(/```(?:html|css|javascript|js)?\s*([\s\S]*?)```/i);
  let rawFence = fenceMatch?.[1]?.trim() ?? (codeExample ?? "").trim();

  const lowerSlug = courseSlug.toLowerCase();
  const lowerLesson = lessonSlug.toLowerCase();
  const isProyekCss = lowerSlug.includes("proyek") && lowerLesson.includes("desain");
  const isProyekJs = lowerSlug.includes("proyek") && lowerLesson.includes("logika");

  if (isProyekCss && codeExample) {
    const styleMatch = codeExample.match(/<style>([\s\S]*?)<\/style>/i);
    if (styleMatch?.[1]) rawFence = styleMatch[1].trim();
  } else if (isProyekJs && codeExample) {
    const scriptMatch = codeExample.match(/<script>([\s\S]*?)<\/script>/i);
    if (scriptMatch?.[1]) rawFence = scriptMatch[1].trim();
  }

  const nonEmptyLines = rawFence
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("//") && !l.startsWith("/*") && !l.startsWith("<!--"));

  if (lowerSlug.includes("css") || isProyekCss) {
    const ruleBlock = rawFence.match(/([.#a-zA-Z0-9_-]+)\s*\{\s*([a-zA-Z-]+)\s*:\s*([^;}\n]+);?/);
    const selector = ruleBlock?.[1] ?? "h1";
    const prop = ruleBlock?.[2] ?? "color";
    const val = (ruleBlock?.[3] ?? "#a855f7").trim();
    const snippet = `${selector} {\n  ${prop}: ${val};\n}`;
    return {
      snippet,
      callouts: [
        {
          token: selector,
          role: "1. SELECTOR",
          desc: "Menentukan elemen HTML mana yang ditargetkan.",
          accent: "#a855f7",
        },
        {
          token: prop,
          role: "2. PROPERTI",
          desc: "Aspek visual yang ingin diatur gayanya.",
          accent: "#06b6d4",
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

  if (lowerSlug.includes("javascript") || isProyekJs) {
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
            accent: "#f59e0b",
          },
          {
            token: ident,
            role: "2. IDENTIFIER",
            desc: "Nama unik wadah data di memori program.",
            accent: "#38bdf8",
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
      snippet: nonEmptyLines.slice(0, 4).join("\n") || 'console.log("Siap belajar JS!");',
      callouts: [
        {
          token: "function / if",
          role: "1. KATA KUNCI",
          desc: "Memulai deklarasi fungsi atau kontrol alur.",
          accent: "#f59e0b",
        },
        {
          token: "( parameter )",
          role: "2. PARAMETER / UJI",
          desc: "Data masukan atau syarat kondisi yang diuji.",
          accent: "#38bdf8",
        },
        {
          token: "{ return ... }",
          role: "3. BLOK AKSI",
          desc: "Rangkaian perintah yang dijalankan mesin JS.",
          accent: "#10b981",
        },
      ],
      narration:
        "Lewat lensa X-Ray ini terlihat jelas: setiap blok logika JavaScript memiliki kata kunci pemicu, tanda kurung parameter, dan blok aksi yang dieksekusi berurutan!",
    };
  }

  const tagLine =
    nonEmptyLines.find((l) => /^<[a-zA-Z0-9]+[^>]*>.*<\/[a-zA-Z0-9]+>$/.test(l)) ??
    nonEmptyLines.find((l) => /^<img\b[^>]*\/?>$/i.test(l)) ??
    nonEmptyLines.find((l) => /^<[a-zA-Z0-9]+/.test(l)) ??
    "<h1>Halo, Dunia!</h1>";

  if (/^<img\b/i.test(tagLine)) {
    return {
      snippet: tagLine.length > 68 ? `${tagLine.slice(0, 65)}... />` : tagLine,
      callouts: [
        {
          token: "<img",
          role: "1. VOID ELEMENT",
          desc: "Tag gambar mandiri tanpa penutup </img>.",
          accent: "#f25c2a",
        },
        {
          token: 'src="..."',
          role: "2. SUMBER GAMBAR",
          desc: "Lokasi URL atau path berkas visual.",
          accent: "#38bdf8",
        },
        {
          token: 'alt="..."',
          role: "3. TEKS ALTERNATIF",
          desc: "Deskripsi wajib bagi pembaca layar & SEO.",
          accent: "#10b981",
        },
      ],
      narration:
        "Mari kita pindai tag gambar ini: elemen img berdiri mandiri tanpa penutup, atribut src mengambil sumber gambarnya, dan alt menjelaskan maknanya secara inklusif!",
    };
  }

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
    snippet: nonEmptyLines.slice(0, 4).join("\n") || "<h1>Halo, Dunia!</h1>",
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
  if (/^<script>/i.test(t) || /^<\/script>/i.test(t)) return "Blok eksekusi logika interaktif JavaScript";
  if (/^<body/i.test(t) || /^<\/body>/i.test(t)) return "Panggung utama seluruh konten visual halaman";
  if (/^<h[1-6]/i.test(t)) return "Menampilkan judul utama dengan hierarki tegas";
  if (/^<p[\s>]/i.test(t)) return "Menyusun paragraf teks yang nyaman dibaca";
  if (/^<a[\s>]/i.test(t)) return "Membuat tautan interaktif menuju halaman tujuan";
  if (/^<(img|figure|figcaption)[\s>]/i.test(t)) return "Menampilkan media gambar beserta keterangan aksesibel";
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
  if (/^return\b/.test(t)) return "Mengembalikan hasil olahan fungsi ke pemanggilnya";
  if (/^(if|else|}\s*else)\b/.test(t)) return "Mengambil keputusan berdasarkan kondisi logika";
  if (/^(for|while)\b|\.(forEach|map|filter)\(/.test(t)) {
    return "Memproses kumpulan data sekaligus dengan perulangan";
  }
  if (/preventDefault/.test(t)) return "Mencegah reload halaman penuh saat formulir dikirim";
  if (/textContent/.test(t)) return "Menulis teks murni ke DOM dengan aman (anti-XSS)";
  if (/document\.(querySelector|getElementById|createElement)/.test(t)) {
    return "Menjangkau atau membuat simpul elemen DOM dari JavaScript";
  }
  if (/addEventListener/.test(t)) return "Memasang sensor klik atau submit interaktif";
  if (/console\.log/.test(t)) return "Mencetak hasil eksekusi langsung ke panel konsol";

  if (courseSlug.includes("css")) return "Menerapkan deklarasi gaya pada selektor CSS";
  if (courseSlug.includes("javascript")) return "Mengeksekusi instruksi logika JavaScript";
  return "Menyusun blok struktur dokumen web";
}

/**
 * Extracts the most relevant 20-24 lines of code for the animated typewriter IDE
 * so long multi-part examples (e.g. 100-line project files) spotlight the actual
 * lesson focus instead of cutting off inside boilerplate headers!
 */
function extractSpotlightCodeLines(
  codeExample: string | null | undefined,
  courseSlug: string,
  lessonTitle: string
): AnnotatedCodeLine[] {
  const raw = (codeExample ?? "").trim();
  if (!raw) {
    const fallback = courseSlug.includes("css")
      ? [".kartu-studio {", "  padding: 1.25rem;", "  border: 2px solid #a855f7;", "  border-radius: 12px;", "}"]
      : courseSlug.includes("javascript")
        ? ['const platform = "JCHRIMBA";', "console.log(`Belajar seru di ${platform}!`);"]
        : ['<section class="materi">', "  <h1>Belajar Web Modern</h1>", "  <p>Praktik langsung di dalam video!</p>", "</section>"];
    return fallback.map((l) => ({ text: l, explanation: explainCodeLine(l, courseSlug) }));
  }

  let allLines = raw.split(/\r?\n/);
  const key = `${courseSlug} ${lessonTitle}`.toLowerCase();

  // If very long multi-section file (> 24 lines), focus on the discipline's core section
  if (allLines.length > 24) {
    if (key.includes("logika") || key.includes("state") || key.includes("dom") || key.includes("event")) {
      const scriptMatch = raw.match(/<script>([\s\S]*?)<\/script>/i);
      if (scriptMatch?.[1]) {
        allLines = scriptMatch[1].trim().split(/\r?\n/);
      }
    } else if (key.includes("desain") || key.includes("responsif") || key.includes("css")) {
      const styleMatch = raw.match(/<style>([\s\S]*?)<\/style>/i);
      if (styleMatch?.[1]) {
        allLines = styleMatch[1].trim().split(/\r?\n/);
      }
    } else {
      // Keep semantic HTML markup before <style>
      const beforeStyle = raw.split(/<style>/i)[0]?.trim();
      if (beforeStyle) {
        allLines = beforeStyle.split(/\r?\n/);
      }
    }
  }

  return allLines.slice(0, 22).map((rawLine) => {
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
    lowerSlug.includes("javascript") && !/<(html|body|h1|div|button|p|section|main|nav)\b/i.test(src);

  if (isPureJs) {
    const bindings: Record<string, string> = {};
    for (const m of src.matchAll(/(?:const|let)\s+([a-zA-Z0-9_$]+)\s*=\s*["'`]([^"'`]+)["'`]/g)) {
      bindings[m[1]!] = m[2]!;
    }
    for (const m of src.matchAll(/(?:const|let)\s+([a-zA-Z0-9_$]+)\s*=\s*(\d+(?:\.\d+)?|true|false)/g)) {
      bindings[m[1]!] = m[2]!;
    }

    const outputs: string[] = [];
    const lines = src.split(/\r?\n/);
    for (const ln of lines) {
      // 1. Prefer explicit inline expected output comments if present, e.g. console.log(kuadrat(7)); // 49
      const inlineExpected = ln.match(/console\.log\(.+\);\s*\/\/\s*(.+)$/);
      if (inlineExpected?.[1]) {
        const cleanedComment = inlineExpected[1].trim().replace(/^["']|["']$/g, "");
        if (outputs.length < 6) outputs.push(cleanedComment);
        continue;
      }

      const logMatch = ln.match(/console\.log\((.+)\)\s*;?\s*(?:\/\/.*)?$/);
      if (!logMatch) continue;
      let expr = logMatch[1]!.trim();

      if (
        (expr.startsWith("`") && expr.endsWith("`")) ||
        (expr.startsWith('"') && expr.endsWith('"')) ||
        (expr.startsWith("'") && expr.endsWith("'"))
      ) {
        expr = expr
          .slice(1, -1)
          .replace(/\$\{([^}]+)\}/g, (_, k: string) => bindings[k.trim()] ?? k.trim());
      } else if (expr.startsWith("typeof ")) {
        const target = expr.replace("typeof ", "").trim();
        const val = bindings[target];
        expr =
          val === "true" || val === "false"
            ? "boolean"
            : val && !Number.isNaN(Number(val))
              ? "number"
              : "string";
      } else if (/salam\s*\+\s*["']!["']/.test(expr)) {
        expr = "Selamat Siang!";
      } else if (bindings[expr] !== undefined) {
        expr = bindings[expr]!;
      }

      if (outputs.length < 6) outputs.push(expr);
    }

    // Specific rich fallback for array/object loops like js-perulangan-array
    if (src.includes("modul.filter") && outputs.some((o) => o.includes("sudahSelesai.length"))) {
      outputs.splice(
        0,
        outputs.length,
        "Selesai: 2 dari 3 modul",
        "[LULUS] HTML Semantik",
        "[LULUS] CSS Flexbox",
        "[BELUM] JS Array & Loop"
      );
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

function summarizePhrase(raw: string, maxWords: number): string {
  const cleaned = raw
    .replace(/\s+/g, " ")
    .replace(/\.\.\.+$/g, "")
    .trim();
  if (!cleaned) return "";

  // Prefer the first complete sentence if multiple sentences exist
  const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] ?? cleaned;
  const words = firstSentence.split(" ").filter(Boolean);
  if (words.length <= maxWords) {
    return firstSentence.replace(/[,:;—–-]+$/, "");
  }

  // If sentence has a natural clause boundary (", " or " — " or "; ") within range, stop cleanly there
  const clauseParts = firstSentence.split(/\s*(?:,|;|—|–|\()\s*/).filter(Boolean);
  if (clauseParts.length > 1) {
    let acc = "";
    for (const part of clauseParts) {
      const candidate = acc ? `${acc}, ${part}` : part;
      const count = candidate.split(/\s+/).length;
      if (count <= maxWords) {
        acc = candidate;
      } else {
        break;
      }
    }
    const accWords = acc.split(/\s+/).filter(Boolean);
    if (
      accWords.length >= 5 &&
      !/^(sebelum|ketika|saat|jika|apabila|meskipun|walaupun|tanpa)\b/i.test(acc)
    ) {
      return acc.replace(/[,:;—–-]+$/, "");
    }
  }

  let sliced = words.slice(0, maxWords);
  const dangling = new Set([
    "yang",
    "dan",
    "atau",
    "di",
    "ke",
    "dari",
    "untuk",
    "dengan",
    "pada",
    "dalam",
    "agar",
    "sebagai",
    "oleh",
    "saat",
    "tanpa",
    "secara",
    "dipasangi",
    "memiliki",
    "menjadi",
    "adalah",
    "merupakan",
  ]);
  while (
    sliced.length > 5 &&
    dangling.has(sliced[sliced.length - 1]!.toLowerCase().replace(/[^a-z]/g, ""))
  ) {
    sliced = sliced.slice(0, -1);
  }
  return sliced.join(" ").replace(/[,:;—–-]+$/, "");
}

function cleanRoleLabel(role: string): string {
  return role.replace(/^\d+\.\s*/, "").trim();
}

/**
 * Converts readable Indonesian technical subtitles into phonetic-friendly speech
 * for `id-ID` SpeechSynthesis so TTS never stumbles on `<tags>`, `===`, `=>`, or emojis.
 */
export function toIndonesianSpokenText(raw: string): string {
  return raw
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    .replace(/<!doctype[^>]*>/gi, " deklarasi doctype HTML lima ")
    .replace(/<\/h([1-6])>/gi, " tag penutup H $1 ")
    .replace(/<h([1-6])(?:\s[^>]*)?>/gi, " tag H $1 ")
    .replace(/<\/([a-zA-Z0-9-]+)>/g, " tag penutup $1 ")
    .replace(/<img(?:\s[^>]*)?\/?>/gi, " tag gambar img ")
    .replace(/<a(?:\s[^>]*)?>/gi, " tag tautan A ")
    .replace(/<p(?:\s[^>]*)?>/gi, " tag paragraf P ")
    .replace(/<([a-zA-Z0-9-]+)(?:\s[^>]*)?\/?>/g, " elemen $1 ")
    .replace(/===/g, " tiga sama dengan ")
    .replace(/!==/g, " tidak identik ")
    .replace(/=>/g, " operator panah ")
    .replace(/<=/g, " kurang dari sama dengan ")
    .replace(/>=/g, " lebih dari sama dengan ")
    .replace(/console\.log\s*\(\s*\)/gi, " konsol titik log ")
    .replace(/console\.log/gi, " konsol titik log ")
    .replace(/addEventListener/g, " add event listener ")
    .replace(/querySelector/g, " query selector ")
    .replace(/preventDefault\s*\(\s*\)/g, " prevent default ")
    .replace(/preventDefault/g, " prevent default ")
    .replace(/textContent/g, " text content ")
    .replace(/innerHTML/g, " inner HTML ")
    .replace(/\bHTML5\b/gi, "H T M L lima")
    .replace(/\bCSS3\b/gi, "C S S tiga")
    .replace(/\bHTML\b/g, "H T M L")
    .replace(/\bCSS\b/g, "C S S")
    .replace(/\bJS\b/g, "J S")
    .replace(/\bDOM\b/g, "D O M")
    .replace(/\bAPI\b/g, "A P I")
    .replace(/\bURL\b/g, "U R L")
    .replace(/\bUI\b/g, "U I")
    .replace(/\bDOCTYPE\b/gi, "doktipe")
    .replace(/\bRGB\b/g, "R G B")
    .replace(/\bRGBA\b/g, "R G B A")
    .replace(/\bSVG\b/g, "S V G")
    .replace(/\bhref\b/gi, "H ref")
    .replace(/\bsrc\b/gi, "source")
    .replace(/\bNaN\b/g, "not a number")
    .replace(/\bJSON\b/g, "JAY-son")
    .replace(/\bHTTP\b/g, "H T T P")
    .replace(/\bHTTPS\b/g, "H T T P S")
    .replace(/\bflexbox\b/gi, "fleksboks")
    .replace(/\bfrontend\b/gi, "front-end")
    .replace(/\bbackend\b/gi, "back-end")
    .replace(/\bUTF-8\b/gi, "U T F delapan")
    .replace(/\b1D\b/g, "satu dimensi")
    .replace(/\b2D\b/g, "dua dimensi")
    .replace(/(\d+)px\b/gi, "$1 piksel")
    .replace(/(\d+)rem\b/gi, "$1 rem")
    .replace(/cm²/g, "sentimeter persegi")
    .replace(/[`"“”'‘’{}[\]]/g, " ")
    .replace(/\s*\/\s*/g, " atau ")
    .replace(/[•—–]/g, ", ")
    .replace(/[<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildTimedCue(params: {
  id: string;
  sceneId: string;
  startSec: number;
  durationSec: number;
  visualFocus: number;
  rawText: string;
}): VideoNarrationCue {
  // Use 1.85 words/sec for comfortable listening pace (was 2.05/2.25 — too fast)
  const maxWords = Math.max(10, Math.floor((params.durationSec - 0.7) * 1.85));
  let caption = summarizePhrase(params.rawText, maxWords);
  // Safety: if summarize aggressively truncated, use the full raw text trimmed to maxWords manually
  if (caption.length < 12) {
    const rawWords = params.rawText.split(/\s+/).filter(Boolean);
    caption = rawWords.slice(0, maxWords).join(" ").replace(/[,:;—–-]+$/, "");
  }
  if (caption && !/[.!?]$/.test(caption)) {
    caption = `${caption}.`;
  }

  let spoken = toIndonesianSpokenText(caption);
  // Allow slightly more spoken words than caption words to avoid abrupt cuts
  const maxSpokenWords = Math.max(10, Math.floor((params.durationSec - 0.45) * 1.85));
  const spokenWords = spoken.split(/\s+/).filter(Boolean);
  if (spokenWords.length > maxSpokenWords) {
    spoken = `${summarizePhrase(spokenWords.join(" "), maxSpokenWords)}.`;
  }
  // Safety: ensure spoken text is always meaningful length (avoid < 11 chars from over-truncation)
  if (spoken.trim().length < 11) {
    spoken = toIndonesianSpokenText(params.rawText.split(/\s+/).slice(0, maxSpokenWords).join(" "));
    if (spoken.trim().length < 11) {
      spoken = toIndonesianSpokenText(params.rawText);
    }
  }

  return {
    id: params.id,
    sceneId: params.sceneId,
    startSec: params.startSec,
    endSec: params.startSec + params.durationSec,
    durationSec: params.durationSec,
    visualFocus: params.visualFocus,
    captionText: caption,
    spokenText: spoken,
  };
}

export function buildLessonVideoStoryboard(
  input: BuildStoryboardInput
): LessonVideoStoryboard {
  const cleanObjective = stripMarkdownInline(input.objective);
  const slugKey = input.lessonSlug ?? input.lessonTitle.toLowerCase().replace(/\s+/g, "-");
  const palette = getCinemaPalette(input.courseSlug);
  const animeMeta = buildAnimeEpisodeMeta(slugKey, input.lessonTitle, input.courseSlug);

  const { hook, analogy } = buildHookAndAnalogy(
    slugKey,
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
    input.courseSlug,
    slugKey
  );
  const annotatedLines = extractSpotlightCodeLines(
    input.codeExample,
    input.courseSlug,
    input.lessonTitle
  );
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
        answerIndex: input.quizQuestion.answerIndex < 3 ? input.quizQuestion.answerIndex : 0,
        explanation: stripMarkdownInline(input.quizQuestion.explanation),
      }
    : buildFallbackQuiz(input.courseSlug, anatomy.callouts);

  // Extract 3 distinct code stage explanations for Act 5 Live Coding
  const nonTrivialAnnotations = annotatedLines.filter(
    (item) =>
      item.text.trim().length > 1 &&
      !item.explanation.startsWith("Baris pemisah") &&
      !item.explanation.startsWith("Catatan komentar")
  );
  const stagePool = nonTrivialAnnotations.length > 0 ? nonTrivialAnnotations : annotatedLines;
  const stage1Explain =
    stagePool[0]?.explanation ?? "Menyiapkan kerangka awal kode contoh materi";
  const stage2Explain =
    stagePool[Math.floor(stagePool.length / 2)]?.explanation ??
    "Menuliskan bagian utama sesuai aturan sintaks materi";
  const stage3Explain =
    stagePool[stagePool.length - 1]?.explanation ??
    "Menuntaskan penulisan struktur kode hingga siap dijalankan";

  // ── EXACT 180-SECOND (03:00) CUE-SYNCHRONIZED BROADCAST TIMELINE ──
  // Act 1: 00:00 - 00:28 (28s)
  const introCues: VideoNarrationCue[] = [
    buildTimedCue({
      id: "intro-0",
      sceneId: "intro",
      startSec: 0,
      durationSec: 9,
      visualFocus: 0,
      rawText: `Hai! Di ${lessonNumberLabel} ini, kita bahas ${summarizePhrase(input.lessonTitle, 7)}. ${summarizePhrase(hook.hookQuestion, 8)}`,
    }),
    buildTimedCue({
      id: "intro-1",
      sceneId: "intro",
      startSec: 9,
      durationSec: 9,
      visualFocus: 1,
      rawText: `Sebelum menguasai ini, kode kita masih ${summarizePhrase(hook.beforeTitle, 7)}. Mari kita ubah itu bersama.`,
    }),
    buildTimedCue({
      id: "intro-2",
      sceneId: "intro",
      startSec: 18,
      durationSec: 10,
      visualFocus: 2,
      rawText: `Dengan ${animeMeta.spokenMoveLabel}, kamu akan bisa ${summarizePhrase(cleanObjective, 10)}.`,
    }),
  ];

  // Act 2: 00:28 - 00:58 (30s)
  const step0 = analogy.steps[0] ?? { label: "Pondasi", desc: "Menyiapkan dasar struktur" };
  const step1 = analogy.steps[1] ?? { label: "Aturan", desc: "Menerapkan sintaks yang tepat" };
  const step2 = analogy.steps[2] ?? { label: "Hasil", desc: "Menghasilkan tampilan rapi" };

  const analogyCues: VideoNarrationCue[] = [
    buildTimedCue({
      id: "analogy-0",
      sceneId: "analogy",
      startSec: 28,
      durationSec: 9,
      visualFocus: 0,
      rawText: `Bayangkan ${summarizePhrase(analogy.metaphorTitle, 7)}. Analogi ini akan membuat konsepnya mudah dipahami.`,
    }),
    buildTimedCue({
      id: "analogy-1",
      sceneId: "analogy",
      startSec: 37,
      durationSec: 7,
      visualFocus: 1,
      rawText: `Langkah pertama: ${summarizePhrase(step0.label, 3)}, yaitu ${summarizePhrase(step0.desc, 9)}.`,
    }),
    buildTimedCue({
      id: "analogy-2",
      sceneId: "analogy",
      startSec: 44,
      durationSec: 7,
      visualFocus: 2,
      rawText: `Langkah berikutnya: ${summarizePhrase(step1.label, 3)}, kita ${summarizePhrase(step1.desc, 9)}.`,
    }),
    buildTimedCue({
      id: "analogy-3",
      sceneId: "analogy",
      startSec: 51,
      durationSec: 7,
      visualFocus: 3,
      rawText: `Langkah terakhir: ${summarizePhrase(step2.label, 3)}, hasilnya ${summarizePhrase(step2.desc, 8)}.`,
    }),
  ];

  // Act 3: 00:58 - 01:32 (34s)
  const card0 = conceptCards[0]!;
  const card1 = conceptCards[1] ?? card0;
  const card2 = conceptCards[2] ?? card1;

  const conceptsCues: VideoNarrationCue[] = [
    buildTimedCue({
      id: "concepts-0",
      sceneId: "concepts",
      startSec: 58,
      durationSec: 7,
      visualFocus: -1,
      rawText: `Ada tiga konsep kunci dari materi ${summarizePhrase(input.lessonTitle, 5)} yang wajib kamu kuasai.`,
    }),
    buildTimedCue({
      id: "concepts-1",
      sceneId: "concepts",
      startSec: 65,
      durationSec: 9,
      visualFocus: 0,
      rawText: `Pertama, tentang ${summarizePhrase(card0.title, 5)}: ${summarizePhrase(card0.detail, 11)}.`,
    }),
    buildTimedCue({
      id: "concepts-2",
      sceneId: "concepts",
      startSec: 74,
      durationSec: 9,
      visualFocus: 1,
      rawText: `Kedua, soal ${summarizePhrase(card1.title, 5)}: ${summarizePhrase(card1.detail, 11)}.`,
    }),
    buildTimedCue({
      id: "concepts-3",
      sceneId: "concepts",
      startSec: 83,
      durationSec: 9,
      visualFocus: 2,
      rawText: `Ketiga, mengenai ${summarizePhrase(card2.title, 5)}: ${summarizePhrase(card2.detail, 11)}.`,
    }),
  ];

  // Act 4: 01:32 - 02:02 (30s)
  const cal0 = anatomy.callouts[0]!;
  const cal1 = anatomy.callouts[1] ?? cal0;
  const cal2 = anatomy.callouts[2] ?? cal1;

  const anatomyCues: VideoNarrationCue[] = [
    buildTimedCue({
      id: "anatomy-0",
      sceneId: "anatomy",
      startSec: 92,
      durationSec: 7,
      visualFocus: -1,
      rawText: `Sekarang kita bedah sintaksnya. Perhatikan bagian-bagian kode berikut secara seksama.`,
    }),
    buildTimedCue({
      id: "anatomy-1",
      sceneId: "anatomy",
      startSec: 99,
      durationSec: 7,
      visualFocus: 0,
      rawText: `Bagian ${cleanRoleLabel(cal0.role)} berfungsi untuk ${summarizePhrase(cal0.desc, 10)}. Ini penting karena ${summarizePhrase(cal0.desc, 6)}.`,
    }),
    buildTimedCue({
      id: "anatomy-2",
      sceneId: "anatomy",
      startSec: 106,
      durationSec: 8,
      visualFocus: 1,
      rawText: `Lalu ${cleanRoleLabel(cal1.role)}: ${summarizePhrase(cal1.desc, 11)}. Tanpa ini, kode tidak akan bekerja dengan benar.`,
    }),
    buildTimedCue({
      id: "anatomy-3",
      sceneId: "anatomy",
      startSec: 114,
      durationSec: 8,
      visualFocus: 2,
      rawText: `Terakhir ${cleanRoleLabel(cal2.role)}: ${summarizePhrase(cal2.desc, 11)}. Kuasai ini dan kode kamu jadi jauh lebih rapi.`,
    }),
  ];

  // Act 5: 02:02 - 02:40 (38s)
  const previewResultNote =
    previewMockup.mode === "CONSOLE"
      ? `Lihat terminal kanan: hasil eksekusi konsol langsung muncul! Klik Edit Kode di Video untuk mencoba.`
      : `Lihat pratinjau kanan: tampilan ${summarizePhrase(previewMockup.headingText, 4)} langsung aktif! Klik Edit Kode di Video untuk mencoba.`;

  const codeCues: VideoNarrationCue[] = [
    buildTimedCue({
      id: "code-0",
      sceneId: "code",
      startSec: 122,
      durationSec: 9,
      visualFocus: 0,
      rawText: `Oke, sekarang kita tulis kodenya langsung. Kita mulai dengan ${summarizePhrase(stage1Explain.toLowerCase(), 10)}.`,
    }),
    buildTimedCue({
      id: "code-1",
      sceneId: "code",
      startSec: 131,
      durationSec: 10,
      visualFocus: 1,
      rawText: `Bagus! Lanjut ke bagian utama: ${summarizePhrase(stage2Explain.toLowerCase(), 12)}.`,
    }),
    buildTimedCue({
      id: "code-2",
      sceneId: "code",
      startSec: 141,
      durationSec: 10,
      visualFocus: 2,
      rawText: `Hampir selesai! Kita tutup dengan ${summarizePhrase(stage3Explain.toLowerCase(), 12)}.`,
    }),
    buildTimedCue({
      id: "code-3",
      sceneId: "code",
      startSec: 151,
      durationSec: 9,
      visualFocus: 3,
      rawText: previewResultNote,
    }),
  ];

  // Act 6: 02:40 - 03:00 (20s)
  const challengeCues: VideoNarrationCue[] = [
    buildTimedCue({
      id: "challenge-0",
      sceneId: "challenge",
      startSec: 160,
      durationSec: 9,
      visualFocus: 0,
      rawText: `Waktunya uji diri! ${summarizePhrase(inVideoQuiz.question, 15)}`,
    }),
    buildTimedCue({
      id: "challenge-1",
      sceneId: "challenge",
      startSec: 169,
      durationSec: 6,
      visualFocus: 1,
      rawText: `Pilih jawabanmu berdasarkan apa yang baru kamu pelajari. Percayai instingmu!`,
    }),
    buildTimedCue({
      id: "challenge-2",
      sceneId: "challenge",
      startSec: 175,
      durationSec: 5,
      visualFocus: 2,
      rawText: `${summarizePhrase(animeMeta.cliffhangerTeaser, 14)}. Sampai di episode berikutnya!`,
    }),
  ];

  const scenes: LessonVideoScene[] = [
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
      narration: introCues.map((c) => c.captionText).join(" "),
      cues: introCues,
      durationSec: 28,
      startSec: 0,
      endSec: 28,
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
      narration: analogyCues.map((c) => c.captionText).join(" "),
      cues: analogyCues,
      durationSec: 30,
      startSec: 28,
      endSec: 58,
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
      narration: conceptsCues.map((c) => c.captionText).join(" "),
      cues: conceptsCues,
      durationSec: 34,
      startSec: 58,
      endSec: 92,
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
      narration: anatomyCues.map((c) => c.captionText).join(" "),
      cues: anatomyCues,
      durationSec: 30,
      startSec: 92,
      endSec: 122,
    },
    {
      id: "code",
      kind: "CODE_WALKTHROUGH",
      chapterLabel: "05 Live Coding",
      emotionEmoji: "🚀",
      headline: "Live Coding & Pratinjau Nyata di Dalam Video",
      bullets: codeCues.map((c) => c.captionText),
      conceptCards: [],
      featuredSnippet: "",
      anatomyCallouts: [],
      codeLines,
      annotatedLines,
      narration: codeCues.map((c) => c.captionText).join(" "),
      cues: codeCues,
      durationSec: 38,
      startSec: 122,
      endSec: 160,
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
      narration: challengeCues.map((c) => c.captionText).join(" "),
      cues: challengeCues,
      durationSec: 20,
      startSec: 160,
      endSec: TARGET_EPISODE_DURATION_SEC,
    },
  ];

  const allCues = scenes.flatMap((sc) => sc.cues);

  return {
    lessonTitle: input.lessonTitle,
    courseTitle: input.courseTitle,
    moduleTitle: input.moduleTitle,
    disciplineTag,
    lessonNumberLabel,
    palette,
    animeMeta,
    floatingTokens,
    hookComparison: hook,
    analogy,
    previewMockup,
    defaultEditableCode,
    inVideoQuiz,
    totalDurationSec: TARGET_EPISODE_DURATION_SEC,
    scenes,
    cues: allCues,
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

export function findSceneAndCueAtTime(
  storyboard: LessonVideoStoryboard,
  currentTimeSec: number
): {
  scene: LessonVideoScene;
  sceneIndex: number;
  sceneProgress: number;
  cue: VideoNarrationCue;
  cueIndex: number;
  cueProgress: number;
} {
  const { scene, sceneIndex, sceneProgress } = findSceneAtTime(storyboard, currentTimeSec);
  const clamped = Math.max(0, Math.min(storyboard.totalDurationSec, currentTimeSec));

  for (let i = 0; i < storyboard.cues.length; i++) {
    const cue = storyboard.cues[i];
    if (!cue) continue;
    const isLast = i === storyboard.cues.length - 1;
    if (clamped < cue.endSec || isLast) {
      const span = Math.max(0.1, cue.endSec - cue.startSec);
      const cueProgress = Math.max(0, Math.min(1, (clamped - cue.startSec) / span));
      return { scene, sceneIndex, sceneProgress, cue, cueIndex: i, cueProgress };
    }
  }

  const fallbackCue = scene.cues[0] ?? storyboard.cues[0]!;
  return {
    scene,
    sceneIndex,
    sceneProgress,
    cue: fallbackCue,
    cueIndex: 0,
    cueProgress: 0,
  };
}

export function formatVideoTimecode(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
