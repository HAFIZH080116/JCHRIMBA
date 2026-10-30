"use client";

import { useState, useCallback, useEffect } from "react";
import { SandboxEditor } from "@/components/editor/SandboxEditor";
import { IconReset, IconTerminal } from "@/components/ui/Icons";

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
    code: "01 // HTML+CSS",
    title: "Kartu Profil Arsitektural",
    desc: "Struktur semantik <article> dengan tipografi kontras dan garis batas presisi.",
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
    code: "02 // FLEXBOX",
    title: "Bento Grid Responsif",
    desc: "Eksperimen tata letak kartu fleksibel menggunakan flex-wrap dan gap. Uji dengan tombol 768px / 375px!",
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
    code: "03 // DOM+EVENT",
    title: "Penghitung & Interaksi DOM",
    desc: "Manipulasi elemen HTML secara langsung dengan addEventListener dan state variabel JS.",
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
    code: "04 // ES2024 LAB",
    title: "Laboratorium Algoritma & Array",
    desc: "Uji logika fungsi, filter/map array, dan perulangan dengan output langsung ke Konsol Virtual.",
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

function loadInitialScratchpad() {
  const fallback = PRESETS[0];
  if (typeof window === "undefined") {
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

export function PlaygroundStudio() {
  const [initial] = useState(loadInitialScratchpad);
  const [activePresetId, setActivePresetId] = useState(initial.presetId);
  const [html, setHtml] = useState(initial.html);
  const [css, setCss] = useState(initial.css);
  const [js, setJs] = useState(initial.js);
  const [editorKey, setEditorKey] = useState(0);
  const [savedNotice, setSavedNotice] = useState(initial.restored);

  useEffect(() => {
    if (typeof window === "undefined") return;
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
  }, [activePresetId, html, css, js]);

  const handleSelectPreset = useCallback((preset: PlaygroundPreset) => {
    setActivePresetId(preset.id);
    setHtml(preset.html);
    setCss(preset.css);
    setJs(preset.js);
    setEditorKey((k) => k + 1);
  }, []);

  const handleResetActivePreset = useCallback(() => {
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
  }, [activePresetId]);

  const handleCodeChange = useCallback((nextHtml: string, nextCss: string, nextJs: string) => {
    setHtml(nextHtml);
    setCss(nextCss);
    setJs(nextJs);
  }, []);

  const activePreset = PRESETS.find((p) => p.id === activePresetId) ?? PRESETS[0];

  return (
    <div className="playground-shell">
      {/* ── PRESET BLUEPRINT SELECTOR BAR ────────────────────────── */}
      <div className="playground-presets-bar">
        <div className="playground-presets-list" role="tablist" aria-label="Template eksperimen">
          {PRESETS.map((preset) => {
            const isSelected = preset.id === activePresetId;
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
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
            <IconTerminal size={15} />
            <span>
              Cetakan aktif: <strong>{activePreset.title}</strong>
            </span>
            {savedNotice && (
              <span className="exercise-draft-pill">TERSINKRON DI BROWSER</span>
            )}
          </div>

          <button
            type="button"
            className="sandbox-action-btn"
            onClick={handleResetActivePreset}
          >
            <IconReset size={13} />
            <span>Reset Cetakan</span>
          </button>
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
        defaultTab={activePresetId === "algoritma-js" ? "js" : "html"}
        projectTitle={activePreset.title}
        onChange={handleCodeChange}
      />
    </div>
  );
}
