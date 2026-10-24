import { describe, it, expect, vi, beforeEach } from "vitest";
import { logSecurityEvent, sanitizeMeta } from "./logger";

describe("logger", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("sanitizeMeta", () => {
    it("menyensor password dan token sensitif", () => {
      const dirty = {
        email: "user@test.com",
        password: "secret_password_123",
        token: "jwt_token_here",
        details: {
          passwordHash: "$2b$12$hash",
          safeField: 123,
        },
      };

      const clean = sanitizeMeta(dirty);

      expect(clean.email).toBe("user@test.com");
      expect(clean.password).toBe("[REDACTED]");
      expect(clean.token).toBe("[REDACTED]");
      expect((clean.details as Record<string, unknown>).passwordHash).toBe("[REDACTED]");
      expect((clean.details as Record<string, unknown>).safeField).toBe(123);
    });
  });

  describe("logSecurityEvent", () => {
    it("mencetak event error via console.error", () => {
      const spyError = vi.spyOn(console, "error").mockImplementation(() => {});

      logSecurityEvent("error", "AUTH_FAILURE", {
        ip: "127.0.0.1",
        reason: "Invalid password",
        password: "supersecretpassword",
      });

      expect(spyError).toHaveBeenCalled();
      const output = spyError.mock.calls[0]?.[0] as string;
      expect(output).toContain("[SECURITY:ERROR]");
      expect(output).toContain("AUTH_FAILURE");
      expect(output).toContain("[REDACTED]");
      expect(output).not.toContain("supersecretpassword");
    });

    it("mencetak event warn via console.warn", () => {
      const spyWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

      logSecurityEvent("warn", "RATE_LIMIT_TRIGGERED", {
        ip: "10.0.0.1",
        endpoint: "/api/auth/register",
      });

      expect(spyWarn).toHaveBeenCalled();
      const output = spyWarn.mock.calls[0]?.[0] as string;
      expect(output).toContain("[SECURITY:WARN]");
      expect(output).toContain("RATE_LIMIT_TRIGGERED");
    });
  });
});
