import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LoginPage from "./page";

vi.mock("next-auth/react", () => ({
  signIn: vi.fn(),
}));

vi.mock("./actions", () => ({
  loginAction: vi.fn(async () => ({})),
}));

describe("LoginPage (Clean Standalone Studio Card)", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ credentials: { id: "credentials" } }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("merender form Server Action tanpa memicu peringatan console.error React 19 (method/encType)", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<LoginPage />);

    expect(screen.getByRole("heading", { name: /Masuk ke Studio/i })).toBeDefined();
    expect(screen.getByLabelText(/Alamat Email/i)).toBeDefined();
    expect(screen.getByLabelText(/Kata Sandi/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /Buka Sesi Studio/i })).toBeDefined();
    expect(screen.getByRole("link", { name: /Daftar di sini/i })).toBeDefined();

    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("menerima input alamat email dan kata sandi dengan benar", () => {
    render(<LoginPage />);

    const emailField = screen.getByLabelText(/Alamat Email/i) as HTMLInputElement;
    const passwordField = screen.getByLabelText(/Kata Sandi/i) as HTMLInputElement;

    fireEvent.change(emailField, { target: { value: "student@jchrimba.dev" } });
    fireEvent.change(passwordField, { target: { value: "Secret123!" } });

    expect(emailField.value).toBe("student@jchrimba.dev");
    expect(passwordField.value).toBe("Secret123!");
  });
});
