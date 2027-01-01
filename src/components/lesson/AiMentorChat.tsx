"use client";

import { useState, useRef } from "react";
import { IconCompass, IconReset } from "@/components/ui/Icons";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "gemini" | "local";
}

export interface AiMentorChatProps {
  lessonTitle?: string;
  lessonObjective?: string;
  lessonContent?: string;
  exerciseTitle?: string;
  exerciseInstructions?: string;
  codeHtml?: string;
  codeCss?: string;
  codeJs?: string;
}

const QUICK_PROMPTS = [
  "Jelaskan inti materi ini dengan bahasa sederhana",
  "Cek kode saya, apakah ada yang kurang tepat?",
  "Berikan petunjuk langkah berikutnya",
];

export function AiMentorChat({
  lessonTitle,
  lessonObjective,
  lessonContent,
  exerciseTitle,
  exerciseInstructions,
  codeHtml,
  codeCss,
  codeJs,
}: AiMentorChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    msgCounterRef.current += 1;
    const userMsg: ChatMessage = {
      id: `u-${msgCounterRef.current}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setErrorMsg(null);
    setIsSending(true);

    try {
      const res = await fetch("/api/mentor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          lessonTitle,
          lessonObjective,
          lessonContent: lessonContent?.slice(0, 3500),
          exerciseTitle,
          exerciseInstructions: exerciseInstructions?.slice(0, 1800),
          codeHtml: codeHtml?.slice(0, 6000),
          codeCss: codeCss?.slice(0, 6000),
          codeJs: codeJs?.slice(0, 6000),
          history: nextHistory.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        mode?: "gemini" | "local";
        error?: string;
      };

      if (!res.ok || !data.reply) {
        setErrorMsg(data.error ?? "Gagal mendapatkan jawaban mentor.");
        return;
      }

      msgCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${msgCounterRef.current}`,
          role: "assistant",
          content: data.reply as string,
          mode: data.mode,
        },
      ]);

      setTimeout(() => {
        if (listRef.current) {
          listRef.current.scrollTop = listRef.current.scrollHeight;
        }
      }, 50);
    } catch {
      setErrorMsg("Koneksi terganggu. Silakan coba kirim ulang.");
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendQuestion(input);
  }

  return (
    <section
      aria-label="Diskusi dengan Mentor AI"
      style={{
        marginTop: "1.5rem",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        background: "var(--color-surface)",
        padding: "1.1rem 1.25rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          flexWrap: "wrap",
          marginBottom: "0.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <span style={{ color: "var(--color-accent)", display: "inline-flex" }}>
            <IconCompass size={18} />
          </span>
          <div>
            <span className="studio-eyebrow">DISKUSI MENTOR AI · TANPA BATAS</span>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
              Tanya Materi, Video &amp; Kode Praktikum
            </h3>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setMessages([]);
              setErrorMsg(null);
            }}
          >
            <IconReset size={14} />
            <span>Bersihkan</span>
          </button>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.45rem",
          marginBottom: "0.85rem",
        }}
      >
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={isSending}
            onClick={() => void sendQuestion(prompt)}
            style={{ fontSize: "0.78rem" }}
          >
            {prompt}
          </button>
        ))}
      </div>

      {messages.length > 0 && (
        <div
          ref={listRef}
          style={{
            maxHeight: "340px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "0.65rem",
            padding: "0.75rem",
            marginBottom: "0.85rem",
            borderRadius: "var(--radius-sm)",
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
          }}
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                maxWidth: "88%",
                padding: "0.6rem 0.85rem",
                borderRadius: "var(--radius-sm)",
                background:
                  msg.role === "user"
                    ? "var(--color-accent)"
                    : "var(--color-surface)",
                color:
                  msg.role === "user" ? "#ffffff" : "var(--color-text)",
                border:
                  msg.role === "user"
                    ? "none"
                    : "1px solid var(--color-border)",
                whiteSpace: "pre-wrap",
                fontSize: "0.9rem",
                lineHeight: 1.5,
              }}
            >
              {msg.role === "assistant" && msg.mode && (
                <div
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: "var(--color-text-muted)",
                    marginBottom: "0.25rem",
                  }}
                >
                  {msg.mode === "gemini"
                    ? "Mentor AI (Gemini)"
                    : "Mentor Kontekstual (Lokal)"}
                </div>
              )}
              {msg.content}
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <p
          role="alert"
          style={{
            color: "var(--color-danger, #ef4444)",
            fontSize: "0.85rem",
            marginBottom: "0.6rem",
          }}
        >
          {errorMsg}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}
      >
        <input
          type="text"
          className="form-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tanyakan apa saja tentang materi, video, atau kode Anda..."
          disabled={isSending}
          aria-label="Pertanyaan untuk Mentor AI"
          style={{ flex: 1 }}
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isSending || !input.trim()}
        >
          {isSending ? "Mengirim..." : "Kirim"}
        </button>
      </form>
    </section>
  );
}
