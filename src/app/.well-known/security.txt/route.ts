import { NextResponse } from "next/server";

/**
 * RFC 9116 security.txt endpoint so vulnerability scanners and security
 * researchers find clear disclosure channels without exposing personal emails.
 */
export async function GET() {
  const body = [
    "# Kebijakan Pengungkapan Kerentanan JCHRIMBA",
    "Contact: https://jchrimba.vercel.app/lapor-bug",
    "Contact: https://github.com/HAFIZH080116/JCHRIMBA/security/advisories/new",
    "Expires: 2027-12-31T23:59:59.000Z",
    "Preferred-Languages: id, en",
    "Canonical: https://jchrimba.vercel.app/.well-known/security.txt",
    "Policy: https://github.com/HAFIZH080116/JCHRIMBA/blob/main/SECURITY.md",
    "",
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
