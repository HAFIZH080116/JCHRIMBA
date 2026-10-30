export interface SharedPlaygroundSnippet {
  v: 1;
  title: string;
  html: string;
  css: string;
  js: string;
}

export const MAX_SNIPPET_ENCODED_CHARS = 32_768;
export const MAX_SNIPPET_DECODED_BYTES = 24_576;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(encoded: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(encoded)) {
    return null;
  }
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLen);

  try {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Encodes an HTML/CSS/JS playground snippet into a compact, URL-safe Base64 token.
 * Returns null if the snippet exceeds the 24KB safety threshold.
 */
export function encodePlaygroundSnippet(input: {
  title?: string;
  html: string;
  css: string;
  js: string;
}): string | null {
  const cleanTitle = (input.title ?? "Eksperimen JCHRIMBA")
    .replace(/[\x00-\x1f\x7f]/g, "")
    .trim()
    .slice(0, 80) || "Eksperimen JCHRIMBA";

  const payload: SharedPlaygroundSnippet = {
    v: 1,
    title: cleanTitle,
    html: input.html,
    css: input.css,
    js: input.js,
  };

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength > MAX_SNIPPET_DECODED_BYTES) {
    return null;
  }

  return bytesToBase64Url(bytes);
}

/**
 * Safely decodes and validates an untrusted `?s=` playground token.
 * Rejects oversized, malformed, or schema-invalid payloads.
 */
export function decodePlaygroundSnippet(token: string | null | undefined): SharedPlaygroundSnippet | null {
  if (!token || typeof token !== "string") return null;
  const trimmed = token.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_SNIPPET_ENCODED_CHARS) {
    return null;
  }

  const bytes = base64UrlToBytes(trimmed);
  if (!bytes || bytes.byteLength === 0 || bytes.byteLength > MAX_SNIPPET_DECODED_BYTES) {
    return null;
  }

  try {
    const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object") return null;

    const obj = parsed as Record<string, unknown>;
    if (obj.v !== 1) return null;
    if (
      typeof obj.title !== "string" ||
      typeof obj.html !== "string" ||
      typeof obj.css !== "string" ||
      typeof obj.js !== "string"
    ) {
      return null;
    }

    const safeTitle =
      obj.title.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 80) || "Snippet Bersama";

    return {
      v: 1,
      title: safeTitle,
      html: obj.html,
      css: obj.css,
      js: obj.js,
    };
  } catch {
    return null;
  }
}

/**
 * Extracts inline `<style>` and `<script>` blocks from a combined HTML example
 * into clean multi-file `{ html, css, js }` tabs when appropriate.
 */
export function splitCodeIntoTabs(
  rawCode: string,
  courseSlug: string = ""
): { html: string; css: string; js: string } {
  const trimmed = rawCode.trim();
  const looksLikeHtml = /<[a-z!][\s\S]*>/i.test(trimmed);

  if (courseSlug.includes("javascript") && !looksLikeHtml) {
    return {
      html: `<div style="font-family: system-ui, sans-serif; color: #334155; font-size: 14px; padding: 12px;">\n  <strong>Mode Konsol JavaScript</strong>\n  <p style="margin: 6px 0 0;">Lihat hasil eksekusi <code>console.log()</code> pada panel Konsol di bawah.</p>\n</div>`,
      css: "",
      js: trimmed,
    };
  }

  if (courseSlug.includes("css") && !looksLikeHtml) {
    return {
      html: `<div class="demo-box">\n  <h1>Eksperimen CSS</h1>\n  <p>Ubah kode di style.css untuk melihat efeknya.</p>\n</div>`,
      css: trimmed,
      js: "",
    };
  }

  // If it's a fragment (not a full <!DOCTYPE html> document) with inline <style> or <script>, split cleanly
  const isFullDoc = /<!doctype\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);
  if (!isFullDoc) {
    const cssChunks: string[] = [];
    const jsChunks: string[] = [];

    let htmlRest = trimmed.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_, cssBody: string) => {
      if (cssBody.trim()) cssChunks.push(cssBody.trim());
      return "";
    });

    htmlRest = htmlRest.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, (_, jsBody: string) => {
      if (jsBody.trim()) jsChunks.push(jsBody.trim());
      return "";
    });

    if (cssChunks.length > 0 || jsChunks.length > 0) {
      return {
        html: htmlRest.trim(),
        css: cssChunks.join("\n\n"),
        js: jsChunks.join("\n\n"),
      };
    }
  }

  return {
    html: trimmed,
    css: "",
    js: "",
  };
}
