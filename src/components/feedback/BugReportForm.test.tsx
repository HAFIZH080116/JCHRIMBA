import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import RuangDengarPage from "@/app/(main)/ruang-dengar/page";
import LaporBugPage from "@/app/(main)/lapor-bug/page";

describe("Halaman Ruang Dengar (/ruang-dengar) & Lapor Bug (/lapor-bug)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("merender halaman Ruang Dengar khusus 2 kolom (Kritik & Saran) tanpa kotak pintasan Lapor Bug", () => {
    render(<RuangDengarPage />);

    expect(screen.getByText(/KOLOM 01/i)).toBeInTheDocument();
    expect(screen.getByText(/KOLOM 02/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Tuliskan kritik konstruktif/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Tuliskan saran atau ide fitur/i)).toBeInTheDocument();

    expect(screen.queryByText(/Menemukan Error \/ Bug\?/i)).not.toBeInTheDocument();
  });

  it("mengirim laporan bug dengan kontrak respons nyata POST /api/feedback (success: true & ok: true)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        success: true,
        data: { id: "clxbugticket12345678", createdAt: new Date().toISOString() },
        message: "Terima kasih! Kritik, saran, atau laporan bug Anda telah berhasil diterima.",
      }),
    } as Response);

    render(<LaporBugPage />);

    expect(screen.getByText(/INFO PERANGKAT OTOMATIS/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sangat Mendesak/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tinggi/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sedang/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ringan/i })).toBeInTheDocument();

    const graderPresetBtn = screen.getByRole("button", {
      name: /Penilaian Latihan Salah Nilai/i,
    });
    fireEvent.click(graderPresetBtn);

    const codeLogInput = screen.getByLabelText(
      /10\. Contoh Kode atau Pesan Error/i
    );
    fireEvent.change(codeLogInput, {
      target: { value: "AssertionError: expected <h1> to match flex container" },
    });

    const submitBtn = screen.getByRole("button", {
      name: /Kirim Laporan Bug ke Developer/i,
    });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const firstCall = fetchSpy.mock.calls[0];
    expect(firstCall).toBeDefined();
    const [calledUrl, calledInit] = firstCall!;
    expect(calledUrl).toBe("/api/feedback");
    const parsedBody = JSON.parse(String(calledInit?.body));
    expect(parsedBody.kritik).toBe("");
    expect(parsedBody.saran).toBe("");
    expect(parsedBody.laporanBug).toContain("[KEPARAHAN: Tinggi");
    expect(parsedBody.laporanBug).toContain("[KATEGORI: Penilaian Latihan]");
    expect(parsedBody.laporanBug).toContain("AssertionError: expected <h1>");

    expect(
      await screen.findByText(/Laporan Bug Berhasil Diterima!/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/ID TIKET: #12345678/i)).toBeInTheDocument();
    expect(screen.getByText(/Riwayat Laporan Bug Anda/i)).toBeInTheDocument();
  });

  it("tetap menerima respons legacy { success: true } tanpa salah menampilkan pesan error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        message: "Terima kasih! Laporan diterima.",
      }),
    } as Response);

    render(<LaporBugPage />);
    fireEvent.click(screen.getByRole("button", { name: /Pratinjau Kode Kosong/i }));
    fireEvent.click(screen.getByRole("button", { name: /Kirim Laporan Bug ke Developer/i }));

    expect(
      await screen.findByText(/Laporan Bug Berhasil Diterima!/i)
    ).toBeInTheDocument();
  });
});
