"use client";

import { useState, useCallback, useEffect, useSyncExternalStore } from "react";
import { SandboxEditor } from "@/components/editor/SandboxEditor";
import { showToast } from "@/components/ui/Toast";
import {
  IconReset,
  IconShareLink,
  IconShieldLock,
  IconTerminal,
} from "@/components/ui/Icons";
import {
  encodePlaygroundSnippet,
  type SharedPlaygroundSnippet,
} from "@/lib/playground-codec";

interface PlaygroundPreset {
  id: string;
  code: string;
  title: string;
  desc: string;
  html: string;
  css: string;
  js: string;
}

const PRESETS: [PlaygroundPreset, ...PlaygroundPreset[]] = [
  {
    id: "kartu-arsitektural",
    code: "Contoh 01 · HTML & CSS",
    title: "Kartu Profil Rapi",
    desc: "Struktur HTML semantik dengan penataan warna, tulisan, dan garis tepi yang rapi.",
    html: `<article class="profile-card">
  <div class="tag">INSINYUR WEB PEMULA</div>
  <h1>Rimba Pratama</h1>
  <p>Sedang membangun antarmuka web semantik, cepat, dan mudah diakses dari nol di Studio JCHRIMBA.</p>
  <div class="metrics">
    <div><strong>20</strong><span>Pelajaran</span></div>
    <div><strong>100%</strong><span>Fokus</span></div>
  </div>
</article>`,
    css: `body {
  background: #f4f1ea;
  display: flex;
  justify-content: center;
  padding: 32px 16px;
}
.profile-card {
  max-width: 380px;
  background: #111317;
  color: #f4f1ea;
  border: 2px solid #111317;
  border-left: 6px solid #f25c2a;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 12px 24px rgba(0,0,0,0.12);
}
.tag {
  font-family: monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: #f25c2a;
  margin-bottom: 8px;
}
.profile-card h1 {
  margin: 0 0 10px;
  font-size: 24px;
}
.profile-card p {
  margin: 0 0 20px;
  color: #a8aeb9;
  line-height: 1.6;
  font-size: 14px;
}
.metrics {
  display: flex;
  gap: 24px;
  padding-top: 14px;
  border-top: 1px solid #262c36;
}
.metrics strong {
  display: block;
  font-size: 20px;
  color: #10b981;
}
.metrics span {
  font-size: 12px;
  color: #8a92a3;
}`,
    js: `console.log("Template Kartu Profil siap dimodifikasi!");`,
  },
  {
    id: "bento-flexbox",
    code: "Contoh 02 · Flexbox",
    title: "Tata Letak Kartu Responsif",
    desc: "Susun kartu fleksibel memakai Flexbox. Uji tampilannya dengan tombol layar 768px / 375px!",
    html: `<section class="bento">
  <div class="box box-hero">
    <span class="num">01</span>
    <h2>Struktur Fleksibel</h2>
    <p>Ubah ukuran layar preview ke 375px untuk melihat efek responsifnya.</p>
  </div>
  <div class="box">
    <span class="num">02</span>
    <h3>Box Model</h3>
    <p>Padding & border konsisten.</p>
  </div>
  <div class="box">
    <span class="num">03</span>
    <h3>Kontras Tinggi</h3>
    <p>Mudah dibaca di segala perangkat.</p>
  </div>
</section>`,
    css: `body {
  background: #0f1115;
  color: #f4f1ea;
  padding: 20px;
}
.bento {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}
.box {
  flex: 1 1 180px;
  background: #181c23;
  border: 1px solid #2b3240;
  border-radius: 8px;
  padding: 18px;
}
.box-hero {
  flex: 1 1 100%;
  border-color: #f25c2a;
}
.num {
  font-family: monospace;
  font-size: 12px;
  color: #f25c2a;
}
h2, h3 { margin: 8px 0 6px; }
p { margin: 0; color: #a8aeb9; font-size: 14px; line-height: 1.5; }`,
    js: `console.log("Gunakan tombol Penuh / 768px / 375px di kanan atas preview.");`,
  },
  {
    id: "interaksi-dom",
    code: "Contoh 03 · Interaksi JS",
    title: "Penghitung & Interaksi Halaman",
    desc: "Ubah isi elemen HTML langsung dengan klik tombol dan variabel JavaScript.",
    html: `<main class="counter-app">
  <span class="eyebrow">COUNTER INTERAKTIF</span>
  <div id="nilai" class="angka">0</div>
  <div class="actions">
    <button id="kurang" type="button">- Kurangi</button>
    <button id="reset" type="button">Reset</button>
    <button id="tambah" type="button" class="primary">+ Tambah</button>
  </div>
</main>`,
    css: `body {
  background: #f8fafc;
  display: flex;
  justify-content: center;
  padding: 36px 16px;
}
.counter-app {
  text-align: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 28px;
  width: 100%;
  max-width: 360px;
}
.eyebrow {
  font-family: monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: #f25c2a;
  font-weight: 700;
}
.angka {
  font-family: monospace;
  font-size: 56px;
  font-weight: 800;
  margin: 12px 0 20px;
  color: #0f172a;
}
.actions {
  display: flex;
  gap: 8px;
  justify-content: center;
}
button {
  padding: 8px 14px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #f1f5f9;
  font-weight: 600;
  cursor: pointer;
}
button.primary {
  background: #f25c2a;
  border-color: #f25c2a;
  color: white;
}`,
    js: `let hitungan = 0;
const elemenNilai = document.getElementById("nilai");

function perbaruiTampilan() {
  elemenNilai.textContent = hitungan;
  console.log("Nilai saat ini:", hitungan);
}

document.getElementById("tambah").addEventListener("click", () => {
  hitungan += 1;
  perbaruiTampilan();
});

document.getElementById("kurang").addEventListener("click", () => {
  hitungan -= 1;
  perbaruiTampilan();
});

document.getElementById("reset").addEventListener("click", () => {
  hitungan = 0;
  perbaruiTampilan();
});`,
  },
  {
    id: "algoritma-js",
    code: "Contoh 04 · Logika JS",
    title: "Latihan Logika & Daftar Data",
    desc: "Coba fungsi, penyaringan daftar data (Array), dan lihat hasilnya di panel Konsol.",
    html: `<div style="font-family: system-ui, sans-serif; padding: 12px; color: #334155;">
  <h2 style="margin: 0 0 8px;">Mode Konsol JavaScript</h2>
  <p style="margin: 0; font-size: 14px;">Lihat hasil perhitungan di panel <strong>Konsol</strong> di bawah editor, atau tekan <code>Ctrl+Enter</code> untuk menjalankan ulang.</p>
</div>`,
    css: ``,
    js: `const daftarSiswa = [
  { nama: "Alya", skor: 92 },
  { nama: "Bima", skor: 74 },
  { nama: "Citra", skor: 88 },
  { nama: "Damar", skor: 95 },
];

const lulusCumlaude = daftarSiswa
  .filter((s) => s.skor >= 85)
  .map((s) => \`\${s.nama} (\${s.skor}%)\`);

console.log("Total peserta:", daftarSiswa.length);
console.log("Lulus >= 85%:", lulusCumlaude.join(", "));`,
  },
];

const STORAGE_KEY = "jchrimba:playground:v1";

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

function loadInitialScratchpad(allowStorage: boolean) {
  const fallback = PRESETS[0];
  if (!allowStorage || typeof window === "undefined") {
    return {
      presetId: fallback.id,
      html: fallback.html,
      css: fallback.css,
      js: fallback.js,
      restored: false,
    };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.html === "string") {
        return {
          presetId: typeof parsed.presetId === "string" ? parsed.presetId : fallback.id,
          html: parsed.html,
          css: typeof parsed.css === "string" ? parsed.css : "",
          js: typeof parsed.js === "string" ? parsed.js : "",
          restored: true,
        };
      }
    }
  } catch {
    // Ignore storage error
  }
  return {
    presetId: fallback.id,
    html: fallback.html,
    css: fallback.css,
    js: fallback.js,
    restored: false,
  };
}

interface PlaygroundStudioProps {
  initialSharedSnippet?: SharedPlaygroundSnippet | null;
}

export function PlaygroundStudio({ initialSharedSnippet = null }: PlaygroundStudioProps) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );

  return (
    <PlaygroundStudioWorkbench
      key={isHydrated ? "client" : "server"}
      allowStorage={isHydrated}
      initialSharedSnippet={initialSharedSnippet}
    />
  );
}

interface PlaygroundStudioWorkbenchProps extends PlaygroundStudioProps {
  allowStorage: boolean;
}

function PlaygroundStudioWorkbench({
  initialSharedSnippet = null,
  allowStorage,
}: PlaygroundStudioWorkbenchProps) {
  const [initial] = useState(() => loadInitialScratchpad(allowStorage));
  const [sharedTitle, setSharedTitle] = useState<string | null>(
    initialSharedSnippet ? initialSharedSnippet.title : null
  );
  const [activePresetId, setActivePresetId] = useState(initial.presetId);
  const [html, setHtml] = useState(
    initialSharedSnippet ? initialSharedSnippet.html : initial.html
  );
  const [css, setCss] = useState(
    initialSharedSnippet ? initialSharedSnippet.css : initial.css
  );
  const [js, setJs] = useState(
    initialSharedSnippet ? initialSharedSnippet.js : initial.js
  );
  const [editorKey, setEditorKey] = useState(0);
  const [savedNotice, setSavedNotice] = useState(
    initialSharedSnippet ? false : initial.restored
  );
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "too-large">("idle");
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!confirmingReset) return;
    const t = window.setTimeout(() => setConfirmingReset(false), 5000);
    return () => window.clearTimeout(t);
  }, [confirmingReset]);

  // Do not overwrite user's personal localStorage draft while viewing an external shared link
  useEffect(() => {
    if (!allowStorage || typeof window === "undefined" || sharedTitle !== null) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ presetId: activePresetId, html, css, js })
        );
        setSavedNotice(true);
      } catch {
        // Ignore quota error
      }
    }, 800);
    return () => clearTimeout(t);
  }, [allowStorage, activePresetId, html, css, js, sharedTitle]);

  const handleSelectPreset = useCallback((preset: PlaygroundPreset) => {
    setSharedTitle(null);
    if (typeof window !== "undefined" && window.location.search.includes("s=")) {
      window.history.replaceState(null, "", "/playground");
    }
    setActivePresetId(preset.id);
    setHtml(preset.html);
    setCss(preset.css);
    setJs(preset.js);
    setEditorKey((k) => k + 1);
  }, []);

  const handleAdoptSharedToLocal = useCallback(() => {
    setSharedTitle(null);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/playground");
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ presetId: activePresetId, html, css, js })
        );
        setSavedNotice(true);
        showToast("Kode disimpan ke draf browser Anda.", "success");
      } catch {
        // Ignore
      }
    }
  }, [activePresetId, html, css, js]);

  const handleResetActivePreset = useCallback(() => {
    setSharedTitle(null);
    setConfirmingReset(false);
    if (typeof window !== "undefined" && window.location.search.includes("s=")) {
      window.history.replaceState(null, "", "/playground");
    }
    const preset = PRESETS.find((p) => p.id === activePresetId) ?? PRESETS[0];
    setHtml(preset.html);
    setCss(preset.css);
    setJs(preset.js);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setSavedNotice(false);
    setEditorKey((k) => k + 1);
    showToast("Kode dikembalikan ke contoh awal.", "info");
  }, [activePresetId]);

  const handleCodeChange = useCallback((nextHtml: string, nextCss: string, nextJs: string) => {
    setHtml(nextHtml);
    setCss(nextCss);
    setJs(nextJs);
  }, []);

  const activePreset = PRESETS.find((p) => p.id === activePresetId) ?? PRESETS[0];
  const currentProjectTitle = sharedTitle ?? activePreset.title;

  const handleShareSnippet = useCallback(async () => {
    const token = encodePlaygroundSnippet({
      title: currentProjectTitle,
      html,
      css,
      js,
    });
    if (!token) {
      setShareStatus("too-large");
      showToast("Ukuran kode melebihi batas tautan 24KB.", "error");
      setTimeout(() => setShareStatus("idle"), 2800);
      return;
    }

    const shareUrl = `${window.location.origin}/playground?s=${token}`;
    window.history.replaceState(null, "", `/playground?s=${token}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    setShareStatus("copied");
    showToast("Tautan kode berhasil disalin!", "success");
    setTimeout(() => setShareStatus("idle"), 2400);
  }, [currentProjectTitle, html, css, js]);

  return (
    <div className="playground-shell">
      {/* ── EXTERNAL SHARED SNIPPET ISOLATION NOTICE ─────────────── */}
      {sharedTitle !== null && (
        <div className="playground-shared-banner" role="status">
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
            <span style={{ color: "var(--color-jade)", display: "inline-flex" }}>
              <IconShieldLock size={17} />
            </span>
            <div>
              <div className="studio-eyebrow" style={{ color: "var(--color-jade)" }}>
                KODE DARI TAUTAN · MODE AMAN
              </div>
              <div style={{ fontSize: "0.86rem", color: "var(--color-text-primary)" }}>
                Menampilkan <strong>{sharedTitle}</strong> tanpa menimpa draf Anda di browser
                (berjalan di wadah aman terpisah).
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleAdoptSharedToLocal}
            >
              Simpan ke Draf Saya
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => handleSelectPreset(activePreset)}
            >
              Kembali ke Contoh
            </button>
          </div>
        </div>
      )}

      {/* ── PRESET BLUEPRINT SELECTOR BAR ────────────────────────── */}
      <div className="playground-presets-bar">
        <div className="playground-presets-list" role="tablist" aria-label="Template eksperimen">
          {PRESETS.map((preset) => {
            const isSelected = sharedTitle === null && preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`playground-preset-card${isSelected ? " active" : ""}`}
                onClick={() => handleSelectPreset(preset)}
              >
                <span className="playground-preset-code">{preset.code}</span>
                <strong className="playground-preset-title">{preset.title}</strong>
                <span className="playground-preset-desc">{preset.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="playground-meta-row">
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <IconTerminal size={15} />
            <span>
              Proyek aktif: <strong>{currentProjectTitle}</strong>
            </span>
            {savedNotice && sharedTitle === null && (
              <span className="exercise-draft-pill">TERSIMPAN DI BROWSER</span>
            )}
          </div>

          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="sandbox-action-btn"
              onClick={handleShareSnippet}
              title="Salin tautan berbagi kode ini"
            >
              <IconShareLink size={13} />
              <span>
                {shareStatus === "copied"
                  ? "Tautan Tersalin!"
                  : shareStatus === "too-large"
                    ? "Melebihi 24KB"
                    : "Bagikan Tautan"}
              </span>
            </button>

            {confirmingReset ? (
              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                  Reset kode?
                </span>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ padding: "0.24rem 0.6rem", fontSize: "0.73rem" }}
                  onClick={handleResetActivePreset}
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  className="sandbox-action-btn"
                  onClick={() => setConfirmingReset(false)}
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="sandbox-action-btn"
                onClick={() => setConfirmingReset(true)}
              >
                <IconReset size={13} />
                <span>Reset ke Contoh Awal</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── MAIN WORKBENCH ───────────────────────────────────────── */}
      <SandboxEditor
        key={editorKey}
        initialHtml={html}
        initialCss={css}
        initialJs={js}
        mode="MULTI"
        multiFile
        defaultTab={
          sharedTitle !== null
            ? html.trim()
              ? "html"
              : js.trim()
                ? "js"
                : "css"
            : activePresetId === "algoritma-js"
              ? "js"
              : "html"
        }
        projectTitle={currentProjectTitle}
        onChange={handleCodeChange}
      />
    </div>
  );
}
