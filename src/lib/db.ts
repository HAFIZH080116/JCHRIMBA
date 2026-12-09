import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Prisma 7 requires a driver adapter for direct database connections.
// We use @prisma/adapter-pg with the pg library for PostgreSQL/Neon.
// See: https://pris.ly/d/driver-adapters

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Normalizes PostgreSQL connection strings so legacy `sslmode=prefer|require|verify-ca`
 * explicitly uses `sslmode=verify-full` (unless `uselibpqcompat` is already set).
 * This preserves strict TLS verification and prevents `pg-connection-string` security warnings.
 */
export function normalizePostgresConnectionString(rawUrl: string): string {
  if (rawUrl.includes("uselibpqcompat=")) {
    return rawUrl;
  }
  return rawUrl.replace(
    /([?&])sslmode=(?:prefer|require|verify-ca)(?=&|$)/i,
    "$1sslmode=verify-full"
  );
}

function createPrismaClient(): PrismaClient {
  const rawConnectionString = process.env.DATABASE_URL;
  if (!rawConnectionString) {
    throw new Error(
      "DATABASE_URL environment variable is not set. " +
        "Add it to .env.local for Next.js or .env for Prisma CLI."
    );
  }

  const connectionString = normalizePostgresConnectionString(rawConnectionString);
  const adapter = new PrismaPg({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

export const db = globalForPrisma.prisma ?? createPrismaClient();
globalForPrisma.prisma = db;
