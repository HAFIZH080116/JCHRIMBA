import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ToastViewport, showToast } from "@/components/ui/Toast";
import { DashboardSideNav } from "@/components/dashboard/DashboardSideNav";
import { ExercisePlayer } from "@/components/exercise/ExercisePlayer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/submissions",
  useSearchParams: () => new URLSearchParams(),
}));

describe("UI/UX Polish — Toast, Side Menu Active State & Reset Confirmation", () => {
  it("menampilkan notifikasi singkat (toast) saat aksi berhasil dan menghapusnya otomatis", () => {
    vi.useFakeTimers();
    render(<ToastViewport />);

    act(() => {
      showToast("Progres materi berhasil disimpan!", "success");
    });

    expect(screen.getByRole("status")).toHaveTextContent("Progres materi berhasil disimpan!");

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.queryByRole("status")).toBeNull();
    vi.useRealTimers();
  });

  it("menandai item menu samping aktif dengan aria-current='page' dan class active", () => {
    render(<DashboardSideNav />);

    const activeLink = screen.getByRole("link", { name: /Riwayat Jawaban/i });
    expect(activeLink).toHaveAttribute("aria-current", "page");
    expect(activeLink.className).toContain("active");

    const inactiveLink = screen.getByRole("link", { name: /Ringkasan Belajar/i });
    expect(inactiveLink).not.toHaveAttribute("aria-current");
    expect(inactiveLink.className).not.toContain("active");
  });

  it("meminta konfirmasi singkat sebelum Reset Kode Awal di ExercisePlayer dan menampilkan toast", () => {
    render(
      <>
        <ToastViewport />
        <ExercisePlayer
          exerciseId="ex-test-reset"
          title="Latihan Heading HTML"
          instructions="Buat elemen heading utama."
          starterCode="<h1>Awal</h1>"
          tests={[{ id: "t1", slug: "cek-h1", description: "Memiliki elemen h1" }]}
        />
      </>
    );

    const resetBtn = screen.getByRole("button", { name: /Reset Kode Awal/i });
    fireEvent.click(resetBtn);

    // Konfirmasi singkat muncul, belum langsung mereset tanpa persetujuan
    expect(screen.getByText(/Hapus perubahan kode\?/i)).toBeInTheDocument();
    const cancelBtn = screen.getByRole("button", { name: /Batal/i });
    fireEvent.click(cancelBtn);
    expect(screen.queryByText(/Hapus perubahan kode\?/i)).toBeNull();

    // Klik lagi lalu konfirmasi "Ya, Reset"
    fireEvent.click(screen.getByRole("button", { name: /Reset Kode Awal/i }));
    fireEvent.click(screen.getByRole("button", { name: /Ya, Reset/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/Kode dikembalikan ke kode awal/i);
  });
});
