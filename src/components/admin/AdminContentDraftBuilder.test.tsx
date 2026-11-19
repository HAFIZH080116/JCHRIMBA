import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AdminContentDraftBuilder } from "./AdminContentDraftBuilder";

describe("AdminContentDraftBuilder (Interactive JSON Content Authoring Studio)", () => {
  it("menampilkan pratinjau lesson.json valid secara default dan mendeteksi pelanggaran slug/URL", () => {
    render(<AdminContentDraftBuilder />);

    expect(screen.getByText("SIAP DIGUNAKAN ✓")).toBeDefined();
    expect(screen.getByText(/animasi-transisi-css/)).toBeDefined();
    expect(screen.getByText(/"answerIndex": 0/)).toBeDefined();

    const slugInput = screen.getByLabelText(/Nama Tautan Pelajaran/i);
    fireEvent.change(slugInput, { target: { value: "SLUG SPASI SALAH!" } });

    expect(screen.getByRole("alert").textContent).toContain("huruf kecil, angka, dan tanda hubung");
  });

  it("beralih ke mode Draf exercise.json dan menyusun aturan pemeriksaan CheckType", () => {
    render(<AdminContentDraftBuilder />);

    fireEvent.click(screen.getByRole("button", { name: /Draf Latihan \(exercise\.json\)/i }));

    expect(screen.getByLabelText(/Nama Tautan Latihan/i)).toBeDefined();
    expect(screen.getByText(/latihan-transisi-tombol/)).toBeDefined();
    expect(screen.getAllByText(/CSS_PROPERTY/).length).toBeGreaterThanOrEqual(2);
  });
});
