import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decode } from "next-auth/jwt";
import { buildContentSecurityPolicy, generateCspNonce } from "@/lib/csp";

// Routes yang butuh login (hanya akun, progres pribadi, submit evaluasi, dan panel admin).
// Halaman baca materi (/courses, /learn), /cheatsheet, dan /playground terbuka untuk Guest & SEO.
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/exercise",
  "/admin",
];
// Routes yang hanya untuk guest (sudah login = redirect ke dashboard)
const GUEST_ONLY = ["/login", "/register"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const nonce = generateCspNonce();
  const cspHeader = buildContentSecurityPolicy({ nonce, pathname });

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  // Decode JWT token from cookie — works in Edge without Node.js modules
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  let isLoggedIn = false;

  if (secret) {
    try {
      const secureCookie = req.cookies.get("__Secure-authjs.session-token")?.value;
      const standardCookie = req.cookies.get("authjs.session-token")?.value;
      const cookieName = secureCookie
        ? "__Secure-authjs.session-token"
        : "authjs.session-token";
      const token = secureCookie ?? standardCookie;

      if (token) {
        const decoded = await decode({ token, secret, salt: cookieName });
        isLoggedIn = !!decoded?.sub;
      }
    } catch {
      // Token invalid/expired — treat as logged out
      isLoggedIn = false;
    }
  }

  // Redirect logged-in users away from guest-only pages
  if (isLoggedIn && GUEST_ONLY.some((p) => pathname.startsWith(p))) {
    const redirectRes = NextResponse.redirect(new URL("/dashboard", req.url));
    redirectRes.headers.set("Content-Security-Policy", cspHeader);
    return redirectRes;
  }

  // Redirect guests away from protected pages
  if (!isLoggedIn && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("Content-Security-Policy", cspHeader);
    return redirectRes;
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("Content-Security-Policy", cspHeader);
  return response;
}

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
