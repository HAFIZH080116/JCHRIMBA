import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const authMock = vi.fn();
const createMock = vi.fn();
const updateMock = vi.fn();
const deleteMock = vi.fn();
const findUniqueMock = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: (...args: unknown[]) => authMock(...args),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
    feedbackReport: {
      create: (...args: unknown[]) => createMock(...args),
      update: (...args: unknown[]) => updateMock(...args),
      delete: (...args: unknown[]) => deleteMock(...args),
    },
  },
}));

import { POST, PATCH } from "./route";
import { searchLimiter } from "@/lib/rate-limit";

describe("POST & PATCH /api/feedback (Ruang Dengar & Admin Inbox)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
    authMock.mockResolvedValue(null);
    createMock.mockResolvedValue({ id: "fb_1" });
  });

  it("menolak request jika seluruh kolom kritik, saran, dan laporan bug kosong (HTTP 400)", async () => {
    const req = new NextRequest("http://localhost:3000/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kritik: "", saran: "", laporanBug: "" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.message).toContain("isi setidaknya salah satu kolom");
  });

  it("menerima masukan kritik, saran, atau laporan bug dan menyimpannya ke database untuk Admin (HTTP 200)", async () => {
    const req = new NextRequest("http://localhost:3000/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kritik: "Penjelasan flexbox di bab 3 bisa diperjelas lagi.",
        saran: "Tambahkan latihan responsif tambahan.",
        laporanBug: "Tombol reset kadang perlu diklik dua kali di Safari.",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.message).toContain("berhasil diterima di Ruang Dengar");
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("menolak jika ukuran karakter melebihi batas 3.000 karakter per kolom (HTTP 400)", async () => {
    const req = new NextRequest("http://localhost:3000/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kritik: "A".repeat(3005),
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.message).toContain("Kritik maksimal 3.000 karakter");
  });

  it("mengizinkan ADMIN memperbarui status laporan bug menjadi RESOLVED (HTTP 200)", async () => {
    authMock.mockResolvedValue({ user: { id: "admin_1" } });
    findUniqueMock.mockResolvedValue({
      id: "admin_1",
      email: "mfauzan.al45@smk.belajar.id",
      role: "ADMIN",
    });
    updateMock.mockResolvedValue({ id: "fb_1", status: "RESOLVED" });

    const req = new NextRequest("http://localhost:3000/api/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "fb_1",
        status: "RESOLVED",
        adminNote: "Sudah diperbaiki pada update terbaru.",
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
  });
});
