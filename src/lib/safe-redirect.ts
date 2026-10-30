/**
 * Validates and sanitizes post-login redirect URLs to prevent Open Redirect attacks (OWASP A01).
 * Only permits internal single-slash relative paths (e.g. "/dashboard", "/learn/html-dasar/apa-itu-html").
 * Rejects protocol-relative URLs ("//evil.com"), backslash bypasses ("/\evil.com"),
 * external schemes ("https://evil.com", "javascript:..."), and control characters.
 */
export function sanitizeCallbackUrl(
  rawUrl: unknown,
  fallback = "/dashboard"
): string {
  if (typeof rawUrl !== "string") {
    return fallback;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return fallback;
  }

  // Reject control characters (CR, LF, TAB, NUL)
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return fallback;
  }

  // Must start with a single forward slash, never "//" or "/\"
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }

  // Prevent scheme injection before query/hash (e.g. "/http://..." is fine as path, but double check URL parsing)
  try {
    const base = "http://jchrimba.local";
    const parsed = new URL(trimmed, base);
    if (parsed.origin !== base) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

