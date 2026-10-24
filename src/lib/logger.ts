type LogLevel = "info" | "warn" | "error";

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "secret",
  "auth_secret",
  "database_url",
  "cookie",
]);

/**
 * Sanitizes object by masking sensitive credential fields.
 */
export function sanitizeMeta(obj: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = "[REDACTED]";
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      clean[key] = sanitizeMeta(value as Record<string, unknown>);
    } else {
      clean[key] = value;
    }
  }

  return clean;
}

/**
 * Structured security and audit logger (SEC-15).
 * Only uses console.warn and console.error to comply with ESLint constraints.
 */
export function logSecurityEvent(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): void {
  const timestamp = new Date().toISOString();
  const sanitized = sanitizeMeta(meta);
  const logPayload = JSON.stringify({
    timestamp,
    level,
    event,
    ...sanitized,
  });

  if (level === "error") {
    console.error(`[SECURITY:ERROR] ${logPayload}`);
  } else {
    // For info and warn, output to console.warn to follow eslint no-console rule
    console.warn(`[SECURITY:${level.toUpperCase()}] ${logPayload}`);
  }
}
