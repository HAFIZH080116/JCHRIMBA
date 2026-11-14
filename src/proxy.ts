import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decode } from "next-auth/jwt";

// Routes yang butuh login (termasuk Materi Pembelajaran, Lab Playground, dan Kamus Kode)
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/exercise",
  "/admin",
  "/courses",
  "/learn",
  "/playground",
  "/cheatsheet",
];
// Routes yang hanya untuk guest (sudah login = redirect ke dashboard)
const GUEST_ONLY = ["/login", "/register"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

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
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Redirect guests away from protected pages
  if (!isLoggedIn && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
