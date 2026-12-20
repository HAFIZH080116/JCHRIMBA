import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import RoadmapPage from "./page";

describe("RoadmapPage (/roadmap)", () => {
  it("merender seluruh 9 kursus aktif dan menandai topik lanjutan sebagai Segera Hadir", () => {
    render(<RoadmapPage />);

    expect(screen.getByText(/9 Kursus Aktif/i)).toBeDefined();
    expect(screen.getByText("HTML Dasar")).toBeDefined();
    expect(screen.getByText("CSS Dasar")).toBeDefined();
    expect(screen.getByText("JavaScript Dasar")).toBeDefined();
    expect(screen.getByText("Git & GitHub Dasar")).toBeDefined();
    expect(screen.getByText("HTTP, HTTPS & Keamanan Web Dasar")).toBeDefined();
    expect(screen.getByText("SQL & PostgreSQL Dasar")).toBeDefined();
    expect(screen.getByText("TypeScript & React Dasar")).toBeDefined();
    expect(screen.getByText("Python & Dasar Algoritma")).toBeDefined();
    expect(screen.getByText("Proyek Akhir: Aplikasi Web Interaktif")).toBeDefined();

    const upcomingBadges = screen.getAllByText("Segera Hadir");
    expect(upcomingBadges.length).toBeGreaterThanOrEqual(3);
  });
});
