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

import { POST, PATCH, DELETE } from "./route";
import { feedbackLimiter } from "@/lib/rate-limit";

describe("POST, PATCH & DELETE /api/feedback (Ruang Dengar & Admin Inbox)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    feedbackLimiter.clear();
    authMock.mockResolvedValue(null);
    createMock.mockResolvedValue({ id: "fb_1", createdAt: new Date("2026-12-09T00:00:00Z") });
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
    expect(data.ok).toBe(false);
    expect(data.message).toContain("isi setidaknya salah satu kolom");
  });

  it("menerima masukan dan mengembalikan ok: true, success: true, serta data.id (HTTP 200)", async () => {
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
    expect(data.ok).toBe(true);
    expect(data.success).toBe(true);
    expect(data.data.id).toBe("fb_1");
    expect(data.message).toContain("berhasil diterima di Ruang Dengar");
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("mengembalikan HTTP 500 (bukan silent 200) apabila penyimpanan database gagal", async () => {
    createMock.mockRejectedValueOnce(new Error("DB connection timeout"));
    const req = new NextRequest("http://localhost:3000/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ laporanBug: "Server error test" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.ok).toBe(false);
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

  it("mengizinkan ADMIN memperbarui status laporan bug menjadi RESOLVED (HTTP 200) dan menangani P2025 dengan 404", async () => {
    authMock.mockResolvedValue({ user: { id: "admin_1" } });
    findUniqueMock.mockResolvedValue({
      id: "admin_1",
      email: "mfauzan.al45@smk.belajar.id",
      role: "ADMIN",
    });
    updateMock.mockResolvedValueOnce({ id: "fb_1", status: "RESOLVED" });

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

    // P2025 missing record on DELETE -> 404 instead of unhandled 500
    deleteMock.mockRejectedValueOnce(Object.assign(new Error("Not found"), { code: "P2025" }));
    const delReq = new NextRequest("http://localhost:3000/api/feedback", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "fb_missing" }),
    });
    const delRes = await DELETE(delReq);
    expect(delRes.status).toBe(404);
  });
});
