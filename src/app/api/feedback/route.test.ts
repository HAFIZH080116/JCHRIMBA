import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { searchLimiter } from "@/lib/rate-limit";

describe("POST /api/feedback (Ruang Dengar)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchLimiter.clear();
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

  it("menerima masukan kritik, saran, atau laporan bug dengan status HTTP 200", async () => {
    const req = new NextRequest("http://localhost:3000/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kritik: "Penjelasan flexbox di bab 3 bisa diperjelas lagi.",
        saran: "Tambahkan mode preview pixel art retro.",
        laporanBug: "Tombol reset kadang perlu diklik dua kali di Safari.",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.message).toContain("berhasil diterima di Ruang Dengar");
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
});
