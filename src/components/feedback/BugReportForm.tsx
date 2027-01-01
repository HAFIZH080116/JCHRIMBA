"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { IconCheckCircle, IconTerminal, IconShieldLock } from "@/components/ui/Icons";
import { showToast } from "@/components/ui/Toast";

const LOKASI_FITUR_OPTIONS = [
  "Materi Pembelajaran (/learn)",
  "Diskusi Mentor AI (Di Materi / Praktikum)",
  "Tantangan Latihan & Editor Kode (/exercise)",
  "Lab Playground (/playground)",
  "Kamus Kode (/cheatsheet)",
  "Peta Belajar (/roadmap)",
  "Dashboard & Progres Belajar (/dashboard)",
  "Verifikasi & Cetak Sertifikat (/verify / /certificates)",
  "Autentikasi — Masuk / Daftar (/login / /register)",
  "Halaman Panduan / Lainnya",
] as const;

const KATEGORI_BUG_OPTIONS = [
  {
    value: "Penilaian Latihan",
    label: "Penilaian Latihan (Kode sudah benar tapi dinilai salah / skor tidak tersimpan)",
  },
  {
    value: "Editor & Pratinjau Kode",
    label: "Editor & Pratinjau Kode (Layar pratinjau putih / macet / error)",
  },
  {
    value: "Video & Materi Belajar",
    label: "Video & Materi Belajar (Video tidak muncul, kuis, atau isi materi)",
  },
  {
    value: "Tampilan & Tata Letak",
    label: "Tampilan & Tata Letak (Tombol terpotong, tampilan HP/komputer, atau tema)",
  },
  {
    value: "Akun, Login & Sertifikat",
    label: "Akun, Login & Sertifikat (Masuk, daftar, profil, atau unduh sertifikat)",
  },
  {
    value: "Kecepatan & Server",
    label: "Kecepatan & Server (Halaman lambat, gagal memuat, atau error server)",
  },
] as const;

const SESI_KURIKULUM_OPTIONS = [
  "Umum / Tidak Terkait Sesi Tertentu",
  "HTML Dasar (9 Pelajaran)",
  "CSS Dasar (7 Pelajaran)",
  "JavaScript Dasar (8 Pelajaran)",
  "Proyek Akhir: Aplikasi Web Interaktif (3 Pelajaran)",
  "Git & GitHub Dasar (4 Pelajaran)",
  "HTTP, HTTPS & Keamanan Web Dasar (4 Pelajaran)",
  "SQL & PostgreSQL Dasar (4 Pelajaran)",
  "TypeScript & React Dasar (4 Pelajaran)",
  "Python & Dasar Algoritma (4 Pelajaran)",
  "Halaman Latihan Praktik (/exercise)",
] as const;

const TINGKAT_KEPARAHAN_OPTIONS = [
  {
    value: "Sangat Mendesak — Fitur utama macet / tidak bisa lanjut belajar",
    shortLabel: "Sangat Mendesak",
    desc: "Fitur utama macet total, halaman error, atau menghalangi kelulusan materi.",
    accentColor: "#f87171",
    bgTint: "rgba(239, 68, 68, 0.1)",
    borderTint: "rgba(239, 68, 68, 0.45)",
  },
  {
    value: "Tinggi — Fungsi penting bermasalah dan belum ada alternatif",
    shortLabel: "Tinggi",
    desc: "Tombol penting atau pemeriksaan jawaban gagal berjalan dengan semestinya.",
    accentColor: "#fb923c",
    bgTint: "rgba(251, 146, 60, 0.1)",
    borderTint: "rgba(251, 146, 60, 0.45)",
  },
  {
    value: "Sedang — Fungsi terganggu sebagian namun masih bisa belajar",
    shortLabel: "Sedang",
    desc: "Ada kendala pada fitur tertentu tetapi kegiatan belajar masih dapat dilanjutkan.",
    accentColor: "#facc15",
    bgTint: "rgba(250, 204, 21, 0.08)",
    borderTint: "rgba(250, 204, 21, 0.4)",
  },
  {
    value: "Ringan — Tampilan kurang rapi / salah ketik (typo)",
    shortLabel: "Ringan",
    desc: "Masalah tampilan warna, jarak elemen, atau salah ketik teks.",
    accentColor: "#38bdf8",
    bgTint: "rgba(56, 189, 248, 0.08)",
    borderTint: "rgba(56, 189, 248, 0.4)",
  },
] as const;

const FREKUENSI_OPTIONS = [
  "Selalu Terjadi (Setiap kali dicoba)",
  "Sering Terjadi (Muncul berulang kali)",
  "Kadang-kadang (Muncul sesekali saja)",
  "Baru Sekali Terjadi",
] as const;

interface BugPresetTemplate {
  id: string;
  label: string;
  kategori: string;
  lokasi: string;
  keparahan: string;
  judul: string;
  langkah: string;
  aktual: string;
  harapan: string;
}

const BUG_PRESETS: BugPresetTemplate[] = [
  {
    id: "grader",
    label: "⚡ Penilaian Latihan Salah Nilai",
    kategori: "Penilaian Latihan",
    lokasi: "Tantangan Latihan & Editor Kode (/exercise)",
    keparahan: TINGKAT_KEPARAHAN_OPTIONS[1].value,
    judul: "Kode latihan sudah sesuai petunjuk tetapi pemeriksaan tetap gagal",
    langkah:
      "1. Buka halaman latihan praktik pada materi terkait\n2. Tulis kode sesuai petunjuk soal di editor\n3. Klik tombol Periksa Jawaban",
    aktual:
      "Salah satu syarat tes tetap bertanda merah (gagal) meskipun hasil di pratinjau sudah benar.",
    harapan:
      "Sistem penilaian mengenali jawaban yang benar dan meluluskan latihan.",
  },
  {
    id: "preview",
    label: "🖥️ Pratinjau Kode Kosong / Macet",
    kategori: "Editor & Pratinjau Kode",
    lokasi: "Lab Playground (/playground)",
    keparahan: TINGKAT_KEPARAHAN_OPTIONS[1].value,
    judul: "Layar pratinjau langsung tidak memperbarui tampilan saat kode diubah",
    langkah:
      "1. Buka editor kode di halaman materi atau Lab Playground\n2. Ubah kode HTML/CSS/JavaScript\n3. Perhatikan layar Pratinjau di sebelah kanan",
    aktual: "Layar pratinjau tetap kosong putih atau berhenti merespons.",
    harapan: "Perubahan kode langsung tampil di layar pratinjau.",
  },
  {
    id: "video",
    label: "🎬 Video Materi Tidak Muncul",
    kategori: "Video & Materi Belajar",
    lokasi: "Materi Pembelajaran (/learn)",
    keparahan: TINGKAT_KEPARAHAN_OPTIONS[2].value,
    judul: "Video pembelajaran di halaman materi gagal diputar",
    langkah:
      "1. Buka halaman materi pembelajaran (/learn)\n2. Lihat bagian Pemutar Video di atas materi\n3. Klik tombol putar video",
    aktual: "Kotak video menampilkan pesan tidak tersedia atau gagal memuat.",
    harapan: "Video tutorial dapat diputar dengan lancar di halaman materi.",
  },
  {
    id: "ui",
    label: "📱 Tampilan / Tata Letak Berantakan",
    kategori: "Tampilan & Tata Letak",
    lokasi: "Materi Pembelajaran (/learn)",
    keparahan: TINGKAT_KEPARAHAN_OPTIONS[3].value,
    judul: "Tombol atau kartu materi bertumpuk pada ukuran layar tertentu",
    langkah:
      "1. Buka halaman dengan ukuran layar laptop atau HP saya\n2. Perhatikan bagian menu atau kartu materi",
    aktual: "Ada teks atau tombol yang terpotong keluar batas kartu.",
    harapan: "Tata letak tetap rapi dan nyaman dibaca di layar perangkat ini.",
  },
];

interface ClientTelemetry {
  browserOs: string;
  viewport: string;
  theme: string;
  timezoneLang: string;
  onlineStatus: string;
  capturedAt: string;
}

interface LocalBugTicket {
  id: string;
  judul: string;
  keparahan: string;
  kategori: string;
  lokasi: string;
  createdAtIso: string;
}

const LOCAL_TICKETS_STORAGE_KEY = "jchrimba_bug_tickets_v1";

function detectClientTelemetry(): ClientTelemetry {
  if (typeof window === "undefined") {
    return {
      browserOs: "Server Render",
      viewport: "-",
      theme: "dark",
      timezoneLang: "Asia/Jakarta (id-ID)",
      onlineStatus: "Online",
      capturedAt: "",
    };
  }

  const ua = window.navigator.userAgent || "";
  let os = "OS Tidak Dikenal";
  if (/Windows NT 10/i.test(ua)) os = "Windows 10/11";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS / iPadOS";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Google Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Mozilla Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Apple Safari";

  const width = window.innerWidth;
  const height = window.innerHeight;
  const deviceClass = width < 768 ? "Mobile" : width < 1024 ? "Tablet" : "Desktop";
  const themeAttr = document.documentElement.getAttribute("data-theme") || "dark";
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";
  const lang = window.navigator.language || "id-ID";

  return {
    browserOs: `${os} · ${browser}`,
    viewport: `${width} × ${height} px (${deviceClass})`,
    theme: themeAttr === "light" ? "Kertas Terang (Light)" : "Atelier Gelap (Dark)",
    timezoneLang: `${tz} (${lang})`,
    onlineStatus: window.navigator.onLine ? "Online" : "Offline",
    capturedAt: new Date().toLocaleTimeString("id-ID"),
  };
}

export function BugReportForm() {
  const [judulBug, setJudulBug] = useState("");
  const [kategoriBug, setKategoriBug] = useState<string>(KATEGORI_BUG_OPTIONS[0].value);
  const [lokasiHalaman, setLokasiHalaman] = useState<string>(LOKASI_FITUR_OPTIONS[0]);
  const [sesiKurikulum, setSesiKurikulum] = useState<string>(SESI_KURIKULUM_OPTIONS[0]);
  const [urlSpesifik, setUrlSpesifik] = useState("");
  const [tingkatKeparahan, setTingkatKeparahan] = useState<string>(
    TINGKAT_KEPARAHAN_OPTIONS[2].value
  );
  const [frekuensiBug, setFrekuensiBug] = useState<string>(FREKUENSI_OPTIONS[0]);
  const [perangkatBrowser, setPerangkatBrowser] = useState("");
  const [langkahReproduksi, setLangkahReproduksi] = useState("");
  const [hasilAktual, setHasilAktual] = useState("");
  const [hasilHarapan, setHasilHarapan] = useState("");
  const [potonganKodeLog, setPotonganKodeLog] = useState("");

  // Checklist diagnostik cepat
  const [sudahRefresh, setSudahRefresh] = useState(false);
  const [saatLogin, setSaatLogin] = useState(true);
  const [menghalangiProgres, setMenghalangiProgres] = useState(false);
  const [adaPesanErrorLayar, setAdaPesanErrorLayar] = useState(false);
  const [lampirkanTelemetri, setLampirkanTelemetri] = useState(true);

  const [telemetry, setTelemetry] = useState<ClientTelemetry>({
    browserOs: "Mendeteksi perangkat...",
    viewport: "-",
    theme: "Atelier Gelap (Dark)",
    timezoneLang: "Asia/Jakarta (id-ID)",
    onlineStatus: "Online",
    capturedAt: "-",
  });

  const [showPreviewPayload, setShowPreviewPayload] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [localTickets, setLocalTickets] = useState<LocalBugTicket[]>([]);

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  useEffect(() => {
    const syncEnvironment = () => {
      const detected = detectClientTelemetry();
      setTelemetry(detected);
      setPerangkatBrowser((prev) =>
        prev.trim() ? prev : `${detected.browserOs} (${detected.viewport})`
      );

      try {
        const savedRaw = window.localStorage.getItem(LOCAL_TICKETS_STORAGE_KEY);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw);
          if (Array.isArray(parsed)) {
            setLocalTickets(parsed.slice(0, 8));
          }
        }
      } catch {
        // Abaikan jika storage tidak tersedia
      }
    };

    const rafId = window.requestAnimationFrame(syncEnvironment);
    window.addEventListener("resize", syncEnvironment);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncEnvironment);
    };
  }, []);

  const handleRefreshTelemetry = () => {
    const detected = detectClientTelemetry();
    setTelemetry(detected);
    setPerangkatBrowser(`${detected.browserOs} (${detected.viewport})`);
  };

  const handleApplyPreset = (preset: BugPresetTemplate) => {
    setKategoriBug(preset.kategori);
    setLokasiHalaman(preset.lokasi);
    setTingkatKeparahan(preset.keparahan);
    setJudulBug(preset.judul);
    setLangkahReproduksi(preset.langkah);
    setHasilAktual(preset.aktual);
    setHasilHarapan(preset.harapan);
  };

  const structuredBugReport = useMemo(() => {
    const checklistItems: string[] = [];
    if (sudahRefresh) checklistItems.push("Sudah coba Refresh halaman");
    if (saatLogin) checklistItems.push("Terjadi saat kondisi Login");
    if (menghalangiProgres) checklistItems.push("Menghalangi kelulusan materi/latihan");
    if (adaPesanErrorLayar) checklistItems.push("Ada pesan error/console di layar");

    const sections = [
      `[KEPARAHAN: ${tingkatKeparahan}]`,
      `[KATEGORI: ${kategoriBug}]`,
      `[FREKUENSI: ${frekuensiBug}]`,
      `[LOKASI: ${lokasiHalaman} | MATERI: ${sesiKurikulum}${
        urlSpesifik.trim() ? ` | DETAIL: ${urlSpesifik.trim()}` : ""
      }]`,
      `[PERANGKAT & BROWSER: ${perangkatBrowser.trim() || telemetry.browserOs}]`,
      lampirkanTelemetri
        ? `[INFO LAYAR & TEMA: Ukuran Layar ${telemetry.viewport} | Tema ${telemetry.theme} | Zona ${telemetry.timezoneLang} | Status ${telemetry.onlineStatus}]`
        : "",
      checklistItems.length > 0
        ? `[KONDISI TAMBAHAN: ${checklistItems.join(" • ")}]`
        : "",
      `JUDUL MASALAH:\n${judulBug.trim() || "(Belum diisi)"}`,
      `URUTAN KEJADIAN (CARA MENGULANGI):\n${
        langkahReproduksi.trim() || "(Belum diisi)"
      }`,
      `MASALAH YANG TERJADI:\n${hasilAktual.trim() || "(Belum diisi)"}`,
      hasilHarapan.trim()
        ? `HASIL YANG SEHARUSNYA TERJADI:\n${hasilHarapan.trim()}`
        : "",
      potonganKodeLog.trim()
        ? `CONTOH KODE / PESAN ERROR:\n${potonganKodeLog.trim()}`
        : "",
    ];

    return sections.filter(Boolean).join("\n\n").slice(0, 3000);
  }, [
    tingkatKeparahan,
    kategoriBug,
    frekuensiBug,
    lokasiHalaman,
    sesiKurikulum,
    urlSpesifik,
    perangkatBrowser,
    telemetry,
    lampirkanTelemetri,
    sudahRefresh,
    saatLogin,
    menghalangiProgres,
    adaPesanErrorLayar,
    judulBug,
    langkahReproduksi,
    hasilAktual,
    hasilHarapan,
    potonganKodeLog,
  ]);

  const canSubmit =
    judulBug.trim().length > 0 &&
    langkahReproduksi.trim().length > 0 &&
    hasilAktual.trim().length > 0;

  const handleCopyDiagnostic = async () => {
    try {
      await navigator.clipboard.writeText(structuredBugReport);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // Abaikan jika clipboard ditolak
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kritik: "",
          saran: "",
          laporanBug: structuredBugReport,
        }),
      });

      const result = await response.json().catch(() => ({}));
      const isAccepted = response.ok && (result?.ok === true || result?.success === true);
      if (!isAccepted) {
        const msg =
          result?.error?.message ??
          result?.message ??
          "Gagal mengirim laporan bug ke server developer.";
        setErrorMessage(msg);
        showToast(msg, "error");
        setIsSubmitting(false);
        return;
      }

      const newId: string = result.data?.id ?? `tkt_${Date.now()}`;
      setTicketId(newId);
      setIsSubmitted(true);
      showToast("Laporan bug berhasil dikirim ke developer!", "success");

      const newTicketRecord: LocalBugTicket = {
        id: newId,
        judul: judulBug.trim(),
        keparahan:
          TINGKAT_KEPARAHAN_OPTIONS.find((item) => item.value === tingkatKeparahan)
            ?.shortLabel ?? "BUG",
        kategori: kategoriBug,
        lokasi: lokasiHalaman,
        createdAtIso: new Date().toISOString(),
      };

      const updatedTickets = [newTicketRecord, ...localTickets].slice(0, 8);
      setLocalTickets(updatedTickets);
      try {
        window.localStorage.setItem(
          LOCAL_TICKETS_STORAGE_KEY,
          JSON.stringify(updatedTickets)
        );
      } catch {
        // Abaikan jika gagal simpan ke localStorage
      }
    } catch {
      setErrorMessage("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setJudulBug("");
    setUrlSpesifik("");
    setLangkahReproduksi("");
    setHasilAktual("");
    setHasilHarapan("");
    setPotonganKodeLog("");
    setSudahRefresh(false);
    setMenghalangiProgres(false);
    setAdaPesanErrorLayar(false);
    setErrorMessage(null);
    setTicketId(null);
    setIsSubmitted(false);
  };

  const handleClearLocalHistory = () => {
    setLocalTickets([]);
    try {
      window.localStorage.removeItem(LOCAL_TICKETS_STORAGE_KEY);
    } catch {
      // Abaikan
    }
  };

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      {/* ── BAR TELEMETRI OTOMATIS PERANGKAT & BROWSER ────────────── */}
      <section
        className="card"
        aria-label="Info Perangkat Otomatis"
        style={{
          padding: "1.25rem 1.5rem",
          background: "var(--color-surface-900)",
          borderColor: "var(--color-surface-700)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <span className="studio-eyebrow" style={{ margin: 0 }}>
              INFO PERANGKAT OTOMATIS
            </span>
            <span className="badge badge-jade">AKTIF</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                fontSize: "0.78rem",
                color: "var(--color-text-secondary)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={lampirkanTelemetri}
                onChange={(e) => setLampirkanTelemetri(e.target.checked)}
              />
              Lampirkan info perangkat ini ke laporan
            </label>
            <button
              type="button"
              onClick={handleRefreshTelemetry}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: "0.74rem", padding: "0.3rem 0.65rem" }}
            >
              Perbarui Info ↻
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "0.75rem",
          }}
        >
          <div
            style={{
              padding: "0.7rem 0.9rem",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-surface-950)",
              border: "1px solid var(--color-surface-800)",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                color: "var(--color-text-muted)",
                marginBottom: "0.2rem",
              }}
            >
              SISTEM &amp; BROWSER
            </div>
            <div style={{ fontSize: "0.82rem", fontWeight: 700 }}>{telemetry.browserOs}</div>
          </div>

          <div
            style={{
              padding: "0.7rem 0.9rem",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-surface-950)",
              border: "1px solid var(--color-surface-800)",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                color: "var(--color-text-muted)",
                marginBottom: "0.2rem",
              }}
            >
              UKURAN LAYAR
            </div>
            <div style={{ fontSize: "0.82rem", fontWeight: 700 }}>{telemetry.viewport}</div>
          </div>

          <div
            style={{
              padding: "0.7rem 0.9rem",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-surface-950)",
              border: "1px solid var(--color-surface-800)",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                color: "var(--color-text-muted)",
                marginBottom: "0.2rem",
              }}
            >
              TEMA TAMPILAN AKTIF
            </div>
            <div style={{ fontSize: "0.82rem", fontWeight: 700 }}>{telemetry.theme}</div>
          </div>

          <div
            style={{
              padding: "0.7rem 0.9rem",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-surface-950)",
              border: "1px solid var(--color-surface-800)",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                color: "var(--color-text-muted)",
                marginBottom: "0.2rem",
              }}
            >
              ZONA WAKTU &amp; STATUS
            </div>
            <div style={{ fontSize: "0.82rem", fontWeight: 700 }}>
              {telemetry.timezoneLang} · {telemetry.onlineStatus}
            </div>
          </div>
        </div>
      </section>

      {/* ── FORMULIR UTAMA DIAGNOSTIK BUG ─────────────────────────── */}
      <section
        className="card"
        aria-label="Formulir Laporan Bug Lengkap"
        style={{
          padding: "2rem",
        }}
      >
        {isSubmitted ? (
          <div
            role="status"
            aria-live="polite"
            style={{
              padding: "2rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid rgba(16, 185, 129, 0.45)",
              background: "rgba(16, 185, 129, 0.06)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                marginBottom: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div
                  style={{
                    display: "inline-flex",
                    padding: "0.65rem",
                    borderRadius: "var(--radius-full)",
                    background: "rgba(16, 185, 129, 0.16)",
                    color: "var(--color-jade)",
                  }}
                >
                  <IconCheckCircle size={28} />
                </div>
                <div>
                  <span className="studio-eyebrow" style={{ margin: 0 }}>
                    LAPORAN TERKIRIM KE PENGEMBANG
                  </span>
                  <h2 style={{ fontSize: "1.35rem", margin: "0.2rem 0 0" }}>
                    Laporan Bug Berhasil Diterima!
                  </h2>
                </div>
              </div>

              {ticketId && (
                <span
                  className="badge badge-jade"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.8rem",
                    padding: "0.4rem 0.75rem",
                  }}
                >
                  ID TIKET: #{ticketId.slice(-8).toUpperCase()}
                </span>
              )}
            </div>

            <p
              style={{
                fontSize: "0.92rem",
                color: "var(--color-text-secondary)",
                marginBottom: "1.25rem",
                lineHeight: 1.65,
              }}
            >
              Terima kasih atas laporan teknis yang sangat lengkap. Tiket ini telah disimpan di
              database dan langsung tampil pada{" "}
              <strong>Kotak Masuk Developer (/admin#laporan-bug)</strong> dengan status{" "}
              <strong>BELUM DITINJAU</strong> untuk segera dianalisis dan diperbaiki.
            </p>

            <div
              style={{
                padding: "1rem",
                borderRadius: "var(--radius-sm)",
                background: "var(--color-surface-950)",
                border: "1px solid var(--color-surface-800)",
                marginBottom: "1.5rem",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.72rem",
                  color: "var(--color-text-muted)",
                  marginBottom: "0.4rem",
                }}
              >
                RINGKASAN DATA TIKET YANG DIKIRIM:
              </div>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: "pre-wrap",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.78rem",
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.55,
                }}
              >
                {structuredBugReport}
              </pre>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <button type="button" className="btn btn-primary btn-md" onClick={handleReset}>
                + Buat Laporan Bug Baru
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-md"
                onClick={handleCopyDiagnostic}
              >
                {copiedPayload ? "✓ Tersalin ke Clipboard" : "Salin Ringkasan Laporan"}
              </button>
              <Link href="/dashboard" className="btn btn-secondary btn-md">
                Kembali ke Dashboard →
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
          >
            {/* ── TEMPLATE CEPAT 1-KLIK ─────────────────────────────── */}
            <div
              style={{
                padding: "1rem 1.25rem",
                borderRadius: "var(--radius-md)",
                background: "var(--color-surface-900)",
                border: "1px solid var(--color-surface-700)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                  marginBottom: "0.65rem",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    color: "var(--color-accent)",
                  }}
                >
                  CONTOH KASUS BUG (KLIK UNTUK MENGISI OTOMATIS):
                </span>
                <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                  Anda tetap dapat mengubah seluruh isian setelah memilih template
                </span>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {BUG_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: "0.76rem" }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                style={{
                  padding: "0.9rem 1.15rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid rgba(239, 68, 68, 0.5)",
                  background: "rgba(239, 68, 68, 0.1)",
                  color: "#fca5a5",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                }}
              >
                ⚠️ {errorMessage}
              </div>
            )}

            {/* ── BAGIAN 1: JUDUL & KATEGORI TEKNIS BUG ─────────────── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "1.25rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  padding: "1.15rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-surface-700)",
                  background: "var(--color-surface-900)",
                }}
              >
                <label
                  htmlFor="input-judul-bug"
                  style={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--color-text-primary)" }}
                >
                  01. Judul / Ringkasan Bug <span style={{ color: "#f87171" }}>*</span>
                </label>
                <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                  Rangkum inti masalah dalam satu kalimat yang spesifik.
                </span>
                <input
                  id="input-judul-bug"
                  type="text"
                  required
                  value={judulBug}
                  onChange={(e) => setJudulBug(e.target.value)}
                  placeholder="Contoh: Tombol Periksa Jawaban di Tantangan CSS Flexbox tidak merespons"
                  maxLength={160}
                  className="form-input"
                  style={{ marginTop: "0.2rem" }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  padding: "1.15rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-surface-700)",
                  background: "var(--color-surface-900)",
                }}
              >
                <label
                  htmlFor="select-kategori-bug"
                  style={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--color-text-primary)" }}
                >
                  02. Bagian yang Bermasalah <span style={{ color: "#f87171" }}>*</span>
                </label>
                <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                  Pilih fitur website yang sedang mengalami gangguan.
                </span>
                <select
                  id="select-kategori-bug"
                  value={kategoriBug}
                  onChange={(e) => setKategoriBug(e.target.value)}
                  className="form-input"
                  style={{ marginTop: "0.2rem" }}
                >
                  {KATEGORI_BUG_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* ── BAGIAN 2: TINGKAT DAMPAK & FREKUENSI ────────────── */}
            <div
              style={{
                padding: "1.25rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-surface-700)",
                background: "var(--color-surface-900)",
              }}
            >
              <div style={{ marginBottom: "0.85rem" }}>
                <div style={{ fontWeight: 700, fontSize: "0.92rem", marginBottom: "0.2rem" }}>
                  03. Seberapa Parah Dampak Masalah Ini?{" "}
                  <span style={{ color: "#f87171" }}>*</span>
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                  Membantu pengembang menentukan masalah mana yang perlu diperbaiki lebih dulu.
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                  gap: "0.75rem",
                  marginBottom: "1rem",
                }}
              >
                {TINGKAT_KEPARAHAN_OPTIONS.map((sev) => {
                  const selected = tingkatKeparahan === sev.value;
                  return (
                    <button
                      key={sev.value}
                      type="button"
                      onClick={() => setTingkatKeparahan(sev.value)}
                      style={{
                        textAlign: "left",
                        padding: "0.85rem 1rem",
                        borderRadius: "var(--radius-sm)",
                        border: selected
                          ? `2px solid ${sev.accentColor}`
                          : "1px solid var(--color-surface-700)",
                        background: selected ? sev.bgTint : "var(--color-surface-950)",
                        color: "var(--color-text-primary)",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: "0.3rem",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.76rem",
                            fontWeight: 800,
                            color: sev.accentColor,
                          }}
                        >
                          {sev.shortLabel}
                        </span>
                        {selected && (
                          <span
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.68rem",
                              color: sev.accentColor,
                            }}
                          >
                            ● DIPILIH
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: "0.76rem",
                          color: "var(--color-text-secondary)",
                          lineHeight: 1.45,
                        }}
                      >
                        {sev.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "1rem",
                  paddingTop: "0.5rem",
                  borderTop: "1px solid var(--color-surface-800)",
                }}
              >
                <div>
                  <label
                    htmlFor="select-frekuensi-bug"
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      marginBottom: "0.35rem",
                    }}
                  >
                    Seberapa sering bug ini muncul?
                  </label>
                  <select
                    id="select-frekuensi-bug"
                    value={frekuensiBug}
                    onChange={(e) => setFrekuensiBug(e.target.value)}
                    className="form-input"
                  >
                    {FREKUENSI_OPTIONS.map((freq) => (
                      <option key={freq} value={freq}>
                        {freq}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="input-perangkat-browser"
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      marginBottom: "0.35rem",
                    }}
                  >
                    Perangkat &amp; Browser Anda (Terdeteksi Otomatis)
                  </label>
                  <input
                    id="input-perangkat-browser"
                    type="text"
                    value={perangkatBrowser}
                    onChange={(e) => setPerangkatBrowser(e.target.value)}
                    placeholder="Contoh: Windows 11 · Chrome (1440x900)"
                    maxLength={140}
                    className="form-input"
                  />
                </div>
              </div>
            </div>

            {/* ── BAGIAN 3: LOKASI FITUR & SESI KURIKULUM ──────────── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "1.25rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  padding: "1.15rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-surface-700)",
                  background: "var(--color-surface-900)",
                }}
              >
                <label
                  htmlFor="select-lokasi-halaman"
                  style={{ fontWeight: 700, fontSize: "0.92rem" }}
                >
                  04. Lokasi Halaman / Modul Bermasalah{" "}
                  <span style={{ color: "#f87171" }}>*</span>
                </label>
                <select
                  id="select-lokasi-halaman"
                  value={lokasiHalaman}
                  onChange={(e) => setLokasiHalaman(e.target.value)}
                  className="form-input"
                >
                  {LOKASI_FITUR_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  padding: "1.15rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-surface-700)",
                  background: "var(--color-surface-900)",
                }}
              >
                <label
                  htmlFor="select-sesi-kurikulum"
                  style={{ fontWeight: 700, fontSize: "0.92rem" }}
                >
                  05. Track / Sesi Kurikulum Terkait
                </label>
                <select
                  id="select-sesi-kurikulum"
                  value={sesiKurikulum}
                  onChange={(e) => setSesiKurikulum(e.target.value)}
                  className="form-input"
                >
                  {SESI_KURIKULUM_OPTIONS.map((sesi) => (
                    <option key={sesi} value={sesi}>
                      {sesi}
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  padding: "1.15rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-surface-700)",
                  background: "var(--color-surface-900)",
                }}
              >
                <label
                  htmlFor="input-url-spesifik"
                  style={{ fontWeight: 700, fontSize: "0.92rem" }}
                >
                  06. Nama Sesi / URL Spesifik (Opsional)
                </label>
                <input
                  id="input-url-spesifik"
                  type="text"
                  value={urlSpesifik}
                  onChange={(e) => setUrlSpesifik(e.target.value)}
                  placeholder="Misal: Sesi 11 CSS Flexbox atau /exercise/ex-html-2"
                  maxLength={140}
                  className="form-input"
                />
              </div>
            </div>

            {/* ── BAGIAN 4: LANGKAH REPRODUKSI ─────────────────────── */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1.25rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-surface-700)",
                background: "var(--color-surface-900)",
              }}
            >
              <label
                htmlFor="textarea-langkah-reproduksi"
                style={{ fontWeight: 700, fontSize: "0.92rem" }}
              >
                07. Urutan Kejadian Masalah (Cara Mengulangi){" "}
                <span style={{ color: "#f87171" }}>*</span>
              </label>
              <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                Urutkan langkah dari awal hingga masalah muncul supaya pengembang dapat mengulangi
                kejadian persis seperti yang Anda alami.
              </span>
              <textarea
                id="textarea-langkah-reproduksi"
                rows={4}
                required
                value={langkahReproduksi}
                onChange={(e) => setLangkahReproduksi(e.target.value)}
                placeholder={
                  "1. Buka halaman Tantangan Latihan Sesi 4\n2. Ketik kode <header><h1>Judul</h1></header> di editor\n3. Klik tombol Periksa Jawaban..."
                }
                maxLength={900}
                className="form-input"
                style={{ resize: "vertical", lineHeight: 1.55 }}
              />
            </div>

            {/* ── BAGIAN 5: HASIL AKTUAL VS HASIL HARAPAN ──────────── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "1.25rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  padding: "1.25rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid rgba(248, 113, 113, 0.35)",
                  background: "var(--color-surface-900)",
                }}
              >
                <label
                  htmlFor="textarea-hasil-aktual"
                  style={{ fontWeight: 700, fontSize: "0.92rem", color: "#f87171" }}
                >
                  08. Masalah Aktual yang Terjadi <span style={{ color: "#f87171" }}>*</span>
                </label>
                <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                  Apa yang gagal, macet, atau tidak bekerja sesuai semestinya?
                </span>
                <textarea
                  id="textarea-hasil-aktual"
                  rows={4}
                  required
                  value={hasilAktual}
                  onChange={(e) => setHasilAktual(e.target.value)}
                  placeholder="Contoh: Layar preview tetap putih dan muncul peringatan 'Timeout evaluasi sandbox'."
                  maxLength={800}
                  className="form-input"
                  style={{ resize: "vertical", lineHeight: 1.55 }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  padding: "1.25rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  background: "var(--color-surface-900)",
                }}
              >
                <label
                  htmlFor="textarea-hasil-harapan"
                  style={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--color-jade)" }}
                >
                  09. Hasil yang Seharusnya Terjadi
                </label>
                <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                  Bagaimana seharusnya website bekerja jika berjalan normal?
                </span>
                <textarea
                  id="textarea-hasil-harapan"
                  rows={4}
                  value={hasilHarapan}
                  onChange={(e) => setHasilHarapan(e.target.value)}
                  placeholder="Contoh: Seharusnya hasil kode tampil di preview dan latihan dinyatakan lulus."
                  maxLength={600}
                  className="form-input"
                  style={{ resize: "vertical", lineHeight: 1.55 }}
                />
              </div>
            </div>

            {/* ── BAGIAN 6: POTONGAN KODE / LOG ERROR CONSOLE ──────── */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                padding: "1.25rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-surface-700)",
                background: "var(--color-surface-900)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ color: "var(--color-cyan)" }}>
                  <IconTerminal size={18} />
                </span>
                <label
                  htmlFor="textarea-potongan-kode"
                  style={{ fontWeight: 700, fontSize: "0.92rem" }}
                >
                  10. Contoh Kode atau Pesan Error (Opsional)
                </label>
              </div>
              <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                Jika masalah terjadi saat menulis kode atau muncul tulisan error merah di layar,
                tempelkan di bawah ini supaya pengembang bisa langsung memeriksanya.
              </span>
              <textarea
                id="textarea-potongan-kode"
                rows={4}
                value={potonganKodeLog}
                onChange={(e) => setPotonganKodeLog(e.target.value)}
                placeholder={
                  "/* Tempelkan kode HTML/CSS/JS atau pesan error console di sini */\nTypeError: Cannot read properties of null..."
                }
                maxLength={700}
                className="form-input"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.82rem",
                  background: "var(--color-surface-950)",
                  resize: "vertical",
                  lineHeight: 1.5,
                }}
              />
            </div>

            {/* ── BAGIAN 7: CHECKLIST KONTEKS CEPAT ────────────────── */}
            <div
              style={{
                padding: "1.15rem 1.25rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-surface-700)",
                background: "var(--color-surface-900)",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: "0.88rem", marginBottom: "0.65rem" }}>
                11. Checklist Konteks Cepat (Centang yang Sesuai):
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "0.65rem",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.55rem",
                    fontSize: "0.82rem",
                    color: "var(--color-text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={sudahRefresh}
                    onChange={(e) => setSudahRefresh(e.target.checked)}
                  />
                  Sudah mencoba muat ulang halaman (Refresh / Ctrl+F5)
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.55rem",
                    fontSize: "0.82rem",
                    color: "var(--color-text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={saatLogin}
                    onChange={(e) => setSaatLogin(e.target.checked)}
                  />
                  Bug terjadi saat kondisi sedang Login akun
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.55rem",
                    fontSize: "0.82rem",
                    color: "var(--color-text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={menghalangiProgres}
                    onChange={(e) => setMenghalangiProgres(e.target.checked)}
                  />
                  Bug ini menghalangi penyelesaian sesi / tantangan saat ini
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.55rem",
                    fontSize: "0.82rem",
                    color: "var(--color-text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={adaPesanErrorLayar}
                    onChange={(e) => setAdaPesanErrorLayar(e.target.checked)}
                  />
                  Muncul pesan peringatan error di layar atau panel Console
                </label>
              </div>
            </div>

            {/* ── PRATINJAU TIKET DEVELOPER (COLLAPSIBLE) ──────────── */}
            <div
              style={{
                padding: "1rem 1.25rem",
                borderRadius: "var(--radius-md)",
                border: "1px dashed var(--color-surface-700)",
                background: "var(--color-surface-950)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span style={{ color: "var(--color-amber)" }}>
                    <IconShieldLock size={18} />
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.76rem",
                      color: "var(--color-text-secondary)",
                    }}
                  >
                    Panjang Teks Laporan: <strong>{structuredBugReport.length}/3000</strong>{" "}
                    karakter
                  </span>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setShowPreviewPayload((prev) => !prev)}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: "0.74rem" }}
                  >
                    {showPreviewPayload
                      ? "Sembunyikan Pratinjau Laporan ▲"
                      : "Lihat Pratinjau Laporan ▼"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyDiagnostic}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: "0.74rem" }}
                  >
                    {copiedPayload ? "✓ Tersalin" : "Salin Ringkasan Laporan"}
                  </button>
                </div>
              </div>

              {showPreviewPayload && (
                <pre
                  style={{
                    marginTop: "0.85rem",
                    marginBottom: 0,
                    padding: "0.85rem",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--color-surface-900)",
                    border: "1px solid var(--color-surface-800)",
                    whiteSpace: "pre-wrap",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.76rem",
                    color: "var(--color-text-secondary)",
                    lineHeight: 1.55,
                  }}
                >
                  {structuredBugReport}
                </pre>
              )}
            </div>

            {/* ── TOMBOL KIRIM TIKET BUG ───────────────────────────── */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                paddingTop: "0.5rem",
              }}
            >
              <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                Kolom wajib (<span style={{ color: "#f87171" }}>*</span>):{" "}
                <strong>Judul Bug</strong>, <strong>Urutan Kejadian</strong>, dan{" "}
                <strong>Masalah Aktual</strong>.
              </span>

              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <button
                  type="submit"
                  className={`btn btn-primary btn-lg${isSubmitting ? " btn-loading" : ""}`}
                  disabled={!canSubmit || isSubmitting}
                  aria-busy={isSubmitting}
                >
                  {isSubmitting && <span className="btn-spinner" aria-hidden="true" />}
                  <span>
                    {isSubmitting
                      ? "Mengirim Tiket ke Developer..."
                      : "Kirim Laporan Bug ke Developer ↵"}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* ── RIWAYAT TIKET BUG SAYA DI PERANGKAT INI ───────────────── */}
      {localTickets.length > 0 && (
        <section
          className="card"
          aria-label="Riwayat Laporan Bug Anda di Perangkat Ini"
          style={{
            padding: "1.5rem",
            background: "var(--color-surface-900)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              marginBottom: "1rem",
            }}
          >
            <div>
              <span className="studio-eyebrow" style={{ margin: 0 }}>
                RIWAYAT LAPORAN DI PERANGKAT INI
              </span>
              <h3 style={{ fontSize: "1.05rem", margin: "0.2rem 0 0" }}>
                Riwayat Laporan Bug Anda ({localTickets.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={handleClearLocalHistory}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: "0.74rem" }}
            >
              Bersihkan Riwayat Lokal
            </button>
          </div>

          <div style={{ display: "grid", gap: "0.65rem" }}>
            {localTickets.map((tkt) => (
              <div
                key={tkt.id}
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--color-surface-950)",
                  border: "1px solid var(--color-surface-800)",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span
                      className="badge badge-accent"
                      style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem" }}
                    >
                      #{tkt.id.slice(-8).toUpperCase()}
                    </span>
                    <span
                      className="badge"
                      style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem" }}
                    >
                      {tkt.keparahan}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                      {tkt.lokasi}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.88rem", fontWeight: 700 }}>{tkt.judul}</div>
                </div>

                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.72rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {new Date(tkt.createdAtIso).toLocaleString("id-ID")}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
