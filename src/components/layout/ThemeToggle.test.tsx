import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeToggle, THEME_STORAGE_KEY } from "./ThemeToggle";

describe("ThemeToggle (Atelier Dark <-> Blueprint Paper Light Mode)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("secara default memuat tema gelap (ATELIER) dan beralih ke tema terang (KERTAS) saat diklik", () => {
    render(<ThemeToggle />);

    const btn = screen.getByRole("button", {
      name: /Beralih ke tema terang/i,
    });
    expect(btn.textContent).toContain("ATELIER");
    expect(document.documentElement.dataset.theme).toBe("dark");

    fireEvent.click(btn);

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(
      screen.getByRole("button", { name: /Beralih ke tema gelap/i }).textContent
    ).toContain("KERTAS");
  });

  it("memulihkan preferensi tema terang dari localStorage saat dimuat", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    render(<ThemeToggle />);

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(
      screen.getByRole("button", { name: /Beralih ke tema gelap/i }).textContent
    ).toContain("KERTAS");
  });
});

