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

    // Pastikan kotak "Menemukan Error / Bug?" sudah dihapus sesuai permintaan pengguna
    expect(screen.queryByText(/Menemukan Error \/ Bug\?/i)).not.toBeInTheDocument();
  });

  it("merender halaman Lapor Bug lengkap dengan telemetri otomatis, template cepat, tingkat keparahan P0-P3, dan mengirim tiket ke /api/feedback", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: { id: "clxbugticket12345678", createdAt: new Date().toISOString() },
      }),
    } as Response);

    render(<LaporBugPage />);

    // 1. Cek panel telemetri otomatis & 4 kartu tingkat keparahan (P0 - P3)
    expect(screen.getByText(/TELEMETRI LINGKUNGAN OTOMATIS/i)).toBeInTheDocument();
    expect(screen.getByText("KRITIS (P0)")).toBeInTheDocument();
    expect(screen.getByText("TINGGI (P1)")).toBeInTheDocument();
    expect(screen.getByText("SEDANG (P2)")).toBeInTheDocument();
    expect(screen.getByText("RINGAN (P3)")).toBeInTheDocument();

    // 2. Klik salah satu Template Cepat Kasus Bug untuk mengisi otomatis kerangka laporan
    const graderPresetBtn = screen.getByRole("button", {
      name: /Grader Latihan Salah Nilai/i,
    });
    fireEvent.click(graderPresetBtn);

    // 3. Tambahkan potongan kode / log console
    const codeLogInput = screen.getByLabelText(
      /10\. Potongan Kode Latihan \/ Pesan Error Console/i
    );
    fireEvent.change(codeLogInput, {
      target: { value: "AssertionError: expected <h1> to match flex container" },
    });

    // 4. Kirim tiket bug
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
    expect(parsedBody.laporanBug).toContain("[KEPARAHAN: TINGGI (P1)");
    expect(parsedBody.laporanBug).toContain("[KATEGORI: GRADER_RUNNER");
    expect(parsedBody.laporanBug).toContain("AssertionError: expected <h1>");

    // 5. Pastikan layar konfirmasi tiket & riwayat tiket lokal muncul dengan nomor tiket
    expect(
      await screen.findByText(/Laporan Diagnostik Bug Berhasil Diterima!/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/ID TIKET: #12345678/i)).toBeInTheDocument();
    expect(screen.getByText(/Riwayat Laporan Bug Anda/i)).toBeInTheDocument();
  });
});
