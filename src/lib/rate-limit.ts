import type { NextRequest } from "next/server";

interface RateLimitOptions {
  intervalMs?: number; // Duration of window in milliseconds (default: 60_000 / 1 minute)
  max?: number;        // Maximum number of requests allowed within window (default: 5)
  maxEntries?: number; // Hard cap on active keys to prevent memory/CPU DoS (default: 10_000)
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number; // Unix timestamp in seconds when the window resets
}

interface WindowRecord {
  timestamps: number[];
}

/**
 * In-memory sliding-window rate limiter for serverless & edge environments.
 * Cleans up expired entries periodically and enforces a hard entry cap to prevent memory/CPU DoS.
 */
export class RateLimiter {
  private records = new Map<string, WindowRecord>();
  private intervalMs: number;
  private max: number;
  private maxEntries: number;
  private lastCleanup: number = Date.now();

  constructor(options: RateLimitOptions = {}) {
    this.intervalMs = options.intervalMs ?? 60_000;
    this.max = options.max ?? 5;
    this.maxEntries = options.maxEntries ?? 10_000;
  }

  /**
   * Check rate limit for a given identifier (e.g. IP address).
   */
  check(identifier: string): RateLimitResult {
    const now = Date.now();

    // Periodic cleanup every 2 minutes, or evict oldest entries when hard cap is reached
    if (now - this.lastCleanup > 120_000) {
      this.cleanup(now);
    } else if (this.records.size >= this.maxEntries && !this.records.has(identifier)) {
      this.cleanup(now);
      if (this.records.size >= this.maxEntries) {
        const targetSize = Math.floor(this.maxEntries * 0.8);
        for (const oldestKey of this.records.keys()) {
          this.records.delete(oldestKey);
          if (this.records.size <= targetSize) break;
        }
      }
    }

    const windowStart = now - this.intervalMs;
    const record = this.records.get(identifier) ?? { timestamps: [] };

    // Filter out timestamps outside current sliding window
    const validTimestamps = record.timestamps.filter((ts) => ts > windowStart);

    const resetTimestampSec = Math.ceil((now + this.intervalMs) / 1000);

    if (validTimestamps.length >= this.max) {
      // Oldest timestamp in window determines earliest reset time
      const oldest = validTimestamps[0] ?? now;
      const resetAtSec = Math.ceil((oldest + this.intervalMs) / 1000);

      return {
        success: false,
        limit: this.max,
        remaining: 0,
        reset: resetAtSec,
      };
    }

    // Allow request & record current timestamp
    validTimestamps.push(now);
    this.records.set(identifier, { timestamps: validTimestamps });

    return {
      success: true,
      limit: this.max,
      remaining: this.max - validTimestamps.length,
      reset: resetTimestampSec,
    };
  }

  /**
   * Reset rate limit for a specific identifier (useful in tests or administrative resets).
   */
  reset(identifier: string): void {
    this.records.delete(identifier);
  }

  /**
   * Clear all rate limit records.
   */
  clear(): void {
    this.records.clear();
  }

  private cleanup(now: number): void {
    this.lastCleanup = now;
    const windowStart = now - this.intervalMs;

    for (const [key, record] of this.records.entries()) {
      const active = record.timestamps.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        this.records.delete(key);
      } else {
        this.records.set(key, { timestamps: active });
      }
    }
  }
}

/**
 * Pre-configured rate limiters:
 * - registerLimiter: 5 requests per minute per IP
 * - loginLimiter: 10 requests per minute per IP
 * - accountLimiter: 10 requests per minute per user+IP
 * - submissionLimiter: 30 requests per minute per IP
 * - searchLimiter: 60 requests per minute per IP
 */
export const registerLimiter = new RateLimiter({ intervalMs: 60_000, max: 5 });
export const loginLimiter = new RateLimiter({ intervalMs: 60_000, max: 10 });
export const accountLimiter = new RateLimiter({ intervalMs: 60_000, max: 10 });
export const submissionLimiter = new RateLimiter({ intervalMs: 60_000, max: 30 });
export const progressLimiter = new RateLimiter({ intervalMs: 60_000, max: 30 });
export const feedbackLimiter = new RateLimiter({ intervalMs: 60_000, max: 5 });
export const searchLimiter = new RateLimiter({ intervalMs: 60_000, max: 60 });

/**
 * Extracts client IP safely from any Headers-like object (NextRequest.headers or next/headers).
 * Prioritizes platform-verified headers (`x-vercel-forwarded-for`, `x-real-ip`) before `x-forwarded-for`,
 * and bounds length to prevent oversized key allocation.
 */
export function getClientIpFromHeaders(hdrs: { get(name: string): string | null }): string {
  const vercelForwarded = hdrs.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const ip = vercelForwarded.split(",")[0]?.trim();
    if (ip) return ip.slice(0, 64);
  }

  const realIp = hdrs.get("x-real-ip");
  if (realIp?.trim()) {
    return realIp.trim().slice(0, 64);
  }

  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp.slice(0, 64);
  }

  return "127.0.0.1";
}

/**
 * Extracts client IP safely from NextRequest headers.
 */
export function getClientIp(req: NextRequest): string {
  return getClientIpFromHeaders(req.headers);
}
