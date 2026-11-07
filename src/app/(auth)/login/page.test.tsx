import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import LoginPage from "./page";

vi.mock("next-auth/react", () => ({
  signIn: vi.fn(),
}));

vi.mock("./actions", () => ({
  loginAction: vi.fn(async () => ({})),
}));

describe("LoginPage (React 19 Server Action Form & Dynamic OAuth)", () => {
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

  it("merender form Server Action tanpa memicu peringatan console.error React 19 (method/encType)", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<LoginPage />);

    expect(screen.getByRole("heading", { name: /Masuk ke Studio/i })).toBeDefined();
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith("/api/auth/providers");
    });

    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("mengisi kredensial demo saat tombol Isi Akun Demo diklik dan menampilkan tombol OAuth jika aktif", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        credentials: { id: "credentials" },
        google: { id: "google" },
        github: { id: "github" },
      }),
    }) as unknown as typeof fetch;

    render(<LoginPage />);

    const demoBtn = screen.getByRole("button", { name: /Isi Akun Demo/i });
    fireEvent.click(demoBtn);

    const emailField = screen.getByLabelText(/Alamat Email/i) as HTMLInputElement;
    expect(emailField.value).toBe("lead@jchrimba.dev");

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Masuk dengan Google/i })).toBeDefined();
      expect(screen.getByRole("button", { name: /Masuk dengan GitHub/i })).toBeDefined();
    });
  });
});
