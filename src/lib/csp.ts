const SANDBOX_SRCDOC_PREFIXES = ["/exercise", "/playground"] as const;

export interface BuildCspOptions {
  nonce: string;
  pathname: string;
  isDev?: boolean;
}

/**
 * Generates a cryptographically random base64 CSP nonce compatible with
 * Next.js `getScriptNonceFromHeader` and Edge Runtime Web Crypto API.
 */
export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

/**
 * Returns true if the pathname hosts `<iframe sandbox="allow-scripts" srcDoc=...>`
 * where browsers inherit the parent document's CSP onto `about:srcdoc`.
 */
export function isSandboxSrcDocPath(pathname: string): boolean {
  return SANDBOX_SRCDOC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Builds the HTTP Content-Security-Policy header value.
 * - Normal routes (public, auth, dashboard, courses, learn, admin, verify, certificates)
 *   enforce strict per-request `'nonce-<nonce>'` without `'unsafe-inline'` in `script-src`.
 * - Interactive sandbox routes (`/exercise/*`, `/playground`) keep `'unsafe-inline'`
 *   without a nonce so user code inside `<iframe srcDoc>` (which inherits parent CSP)
 *   can execute console hooks and inline student scripts inside its opaque origin.
 */
export function buildContentSecurityPolicy({
  nonce,
  pathname,
  isDev = process.env.NODE_ENV !== "production",
}: BuildCspOptions): string {
  const allowSandboxInline = isSandboxSrcDocPath(pathname);
  const scriptSrc = allowSandboxInline
    ? `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`
    : `script-src 'self' 'nonce-${nonce}'${isDev ? " 'unsafe-eval'" : ""}`;

  return [
    "default-src 'self'",
    scriptSrc,
    // Next.js & CodeMirror 6 (style-mod) require 'unsafe-inline' for runtime styles
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: data:",
    // Only allow embedding from YouTube and our own origin (preview uses sandbox="allow-scripts" + inner CSP)
    "frame-src 'self' https://www.youtube-nocookie.com",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "worker-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}
