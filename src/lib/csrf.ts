import type { NextRequest } from "next/server";

/**
 * Verifies that state-changing requests (POST, PATCH, DELETE) do not originate
 * from an untrusted cross-site browser context (OWASP CSRF defense-in-depth).
 */
export function isCrossSiteRequest(req: NextRequest): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() === "cross-site") {
    return true;
  }

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const targetHost = (
        req.headers.get("x-forwarded-host") ??
        req.headers.get("host") ??
        req.nextUrl.host
      )
        .split(",")[0]
        ?.trim()
        .toLowerCase();

      if (targetHost && originHost !== targetHost) {
        return true;
      }
    } catch {
      return true;
    }
  }

  return false;
}
