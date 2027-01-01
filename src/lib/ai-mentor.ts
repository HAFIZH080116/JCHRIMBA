import { CHEATSHEET_ENTRIES } from "@/lib/cheatsheet-data";

export interface MentorMessage {
  role: "user" | "assistant";
  content: string;
}

export interface MentorContextInput {
  question: string;
  lessonTitle?: string;
  lessonObjective?: string;
  lessonContent?: string;
  exerciseTitle?: string;
  exerciseInstructions?: string;
  codeHtml?: string;
  codeCss?: string;
  codeJs?: string;
  history?: MentorMessage[];
}

export interface MentorReplyResult {
  reply: string;
  mode: "gemini" | "local";
}

function summarizeCodeHints(input: MentorContextInput): string[] {
  const hints: string[] = [];
  const html = (input.codeHtml ?? "").trim();
  const css = (input.codeCss ?? "").trim();
  const js = (input.codeJs ?? "").trim();

  if (html) {
    const openTags = (html.match(/<[a-zA-Z0-9-]+(?:\s|>)/g) ?? []).length;
    const closeTags = (html.match(/<\/[a-zA-Z0-9-]+>/g) ?? []).length;
    if (openTags > closeTags + 2) {
      hints.push(
        "Di kode HTML Anda, pastikan setiap tag pembuka yang memiliki pasangan (seperti `<div>`, `<section>`, `<p>`) sudah ditutup dengan `</...>`."
      );
    }
  }

  if (css) {
    const openBraces = (css.match(/\{/g) ?? []).length;
    const closeBraces = (css.match(/\}/g) ?? []).length;
    if (openBraces !== closeBraces) {
      hints.push(
        `Di kode CSS Anda, jumlah kurung kurawal buka (${openBraces}) dan tutup (${closeBraces}) belum seimbang.`
      );
    }
  }

  if (js) {
    if (js.includes("document.write")) {
      hints.push(
        "Hindari `document.write()` di JavaScript modern; gunakan `textContent` atau `appendChild` agar DOM aman."
      );
    }
    if (js.includes("var ")) {
      hints.push(
        "Pertimbangkan mengganti `var` dengan `const` (nilai tetap) atau `let` (nilai berubah) agar cakupan variabel lebih aman."
      );
    }
  }

  return hints;
}

export function buildLocalMentorReply(input: MentorContextInput): string {
  const q = input.question.trim().toLowerCase();
  const parts: string[] = [];

  const topicTitle = input.exerciseTitle || input.lessonTitle || "Materi JCHRIMBA";
  parts.push(`**Diskusi Kontekstual (${topicTitle})**`);

  const codeHints = summarizeCodeHints(input);
  const asksCodeCheck =
    q.includes("kode") ||
    q.includes("error") ||
    q.includes("salah") ||
    q.includes("bug") ||
    q.includes("cek") ||
    q.includes("periksa");

  if (asksCodeCheck) {
    if (codeHints.length > 0) {
      parts.push("Hasil pemeriksaan cepat pada kode Anda:\n- " + codeHints.join("\n- "));
    } else if (input.codeHtml || input.codeCss || input.codeJs) {
      parts.push(
        "Struktur dasar kode Anda terlihat rapi (pasangan tag/kurung seimbang). Jika hasil belum sesuai target, bandingkan kembali dengan instruksi latihan dan cek tab **Konsol** di pratinjau."
      );
    } else {
      parts.push(
        "Belum ada kode yang ditulis di editor. Coba tulis kerangka awalnya terlebih dahulu lalu klik **Jalankan** atau tanyakan bagian spesifik yang membingungkan."
      );
    }
  }

  if (input.lessonObjective) {
    parts.push(`**Tujuan Materi:** ${input.lessonObjective}`);
  }

  if (input.exerciseInstructions && (q.includes("latihan") || q.includes("soal") || q.includes("tugas") || asksCodeCheck)) {
    const shortInstr = input.exerciseInstructions.slice(0, 260).replace(/\s+/g, " ").trim();
    parts.push(`**Ringkasan Target Praktikum:** ${shortInstr}${input.exerciseInstructions.length > 260 ? "..." : ""}`);
  }

  // Match relevant cheatsheet entry
  const words = q
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const matchedEntry = CHEATSHEET_ENTRIES.find((entry) => {
    const haystack = `${entry.title} ${entry.topic} ${entry.summary}`.toLowerCase();
    return words.some((w) => haystack.includes(w));
  });

  if (matchedEntry) {
    parts.push(
      `**Referensi Terkait (${matchedEntry.title}):**\n${matchedEntry.summary}\n\`\`\`\n${matchedEntry.syntax}\n\`\`\``
    );
  } else if (!asksCodeCheck && input.lessonContent) {
    const snippet = input.lessonContent
      .replace(/[#`*]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 280);
    if (snippet) {
      parts.push(`**Inti Materi:** ${snippet}...`);
    }
  }

  parts.push(
    "_Mode Lokal aktif (tanpa batas kuota). Anda bisa terus bertanya tentang langkah berikutnya, kuis, atau potongan kode Anda._"
  );

  return parts.join("\n\n");
}

export async function askHybridMentor(
  input: MentorContextInput
): Promise<MentorReplyResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return { reply: buildLocalMentorReply(input), mode: "local" };
  }

  const systemInstruction = [
    "Anda adalah Mentor AI JCHRIMBA yang ramah pemula, sabar, dan akurat secara teknis.",
    "Jawab dalam bahasa Indonesia yang jelas, ringkas, dan praktis.",
    "Jika pengguna bertanya tentang kode praktikumnya, berikan petunjuk bertahap tanpa langsung membocorkan seluruh jawaban jika tidak diminta.",
    input.lessonTitle ? `Judul Materi: ${input.lessonTitle}` : "",
    input.lessonObjective ? `Tujuan Materi: ${input.lessonObjective}` : "",
    input.exerciseTitle ? `Judul Praktikum: ${input.exerciseTitle}` : "",
    input.exerciseInstructions
      ? `Instruksi Praktikum: ${input.exerciseInstructions.slice(0, 800)}`
      : "",
    input.codeHtml ? `Kode HTML pengguna:\n${input.codeHtml.slice(0, 1500)}` : "",
    input.codeCss ? `Kode CSS pengguna:\n${input.codeCss.slice(0, 1500)}` : "",
    input.codeJs ? `Kode JS pengguna:\n${input.codeJs.slice(0, 1500)}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const recentHistory = (input.history ?? []).slice(-8).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content.slice(0, 1000) }],
  }));

  const contents = [
    ...recentHistory,
    { role: "user", parts: [{ text: input.question.slice(0, 1500) }] },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700,
          },
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      return { reply: buildLocalMentorReply(input), mode: "local" };
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      return { reply: buildLocalMentorReply(input), mode: "local" };
    }

    return { reply: text, mode: "gemini" };
  } catch {
    return { reply: buildLocalMentorReply(input), mode: "local" };
  } finally {
    clearTimeout(timer);
  }
}
