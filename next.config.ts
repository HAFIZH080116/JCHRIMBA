import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js App Router requires 'unsafe-inline' for RSC flight/hydration bootstrap scripts
      // on static/hybrid routes without dynamic per-request nonces; 'unsafe-eval' is dev-only
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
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
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Security headers on all routes
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },

  // Images: allow Neon/GitHub avatar URLs
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },

  // Include content/courses JSON files for hints, solutions, references, quizzes, and admin audit on serverless deploys
  outputFileTracingIncludes: {
    "/exercise/[id]": ["./content/courses/**/*"],
    "/learn/[courseSlug]/[lessonSlug]": ["./content/courses/**/*"],
    "/admin": ["./content/courses/**/*"],
  },

  // Strict mode for React
  reactStrictMode: true,

  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
