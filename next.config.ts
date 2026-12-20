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
];

// Auth endpoints are excluded from src/proxy.ts matcher, so apply a strict standalone CSP here
const authApiCspHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "object-src 'none'",
      "worker-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Security headers on all routes (Content-Security-Policy with per-request nonce is emitted by src/proxy.ts)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/api/auth/:path*",
        headers: authApiCspHeaders,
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
