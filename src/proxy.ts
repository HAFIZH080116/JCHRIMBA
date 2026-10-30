import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decode } from "next-auth/jwt";

// Routes yang butuh login
const PROTECTED_PREFIXES = ["/dashboard", "/exercise", "/admin"];
// Routes yang hanya untuk guest (sudah login = redirect ke dashboard)
const GUEST_ONLY = ["/login", "/register"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Decode JWT token from cookie — works in Edge without Node.js modules
  const secret = process.env.AUTH_SECRET;
  let isLoggedIn = false;

  if (secret) {
    try {
      // Auth.js v5 uses "authjs.session-token" cookie name
      const token = req.cookies.get("authjs.session-token")?.value
        ?? req.cookies.get("__Secure-authjs.session-token")?.value;

      if (token) {
        const decoded = await decode({ token, secret, salt: "authjs.session-token" });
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
