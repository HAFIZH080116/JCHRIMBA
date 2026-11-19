"use client";

import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/Badge";
import { IconCopy, IconDownload } from "@/components/ui/Icons";

type DraftKind = "lesson" | "exercise";

const SLUG_REGEX = /^[a-z0-9-]+$/;

export function AdminContentDraftBuilder() {
  const [kind, setKind] = useState<DraftKind>("lesson");
  const [copied, setCopied] = useState(false);

  // Lesson draft state
  const [lessonSlug, setLessonSlug] = useState("animasi-transisi-css");
  const [lessonTitle, setLessonTitle] = useState("Transisi Halus dengan CSS");
  const [lessonObjective, setLessonObjective] = useState(
    "Memahami properti transition untuk menganimasikan perubahan gaya elemen secara halus."
  );
  const [lessonOrder, setLessonOrder] = useState(1);
  const [lessonContent, setLessonContent] = useState(
    "## Mengapa Transisi Penting?\n\nProperti `transition` membuat perubahan nilai CSS berjalan mulus dari keadaan awal menuju keadaan akhir."
  );
  const [lessonCodeExample, setLessonCodeExample] = useState(
    ".tombol {\n  background: #f25c2a;\n  transition: transform 0.2s ease;\n}\n.tombol:hover {\n  transform: translateY(-2px);\n}"
  );
  const [refTitle, setRefTitle] = useState("MDN — Using CSS transitions");
  const [refUrl, setRefUrl] = useState(
    "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions/Using_CSS_transitions"
  );
  const [quizQ1, setQuizQ1] = useState(
    "Properti CSS manakah yang menentukan durasi dan kurva waktu perubahan gaya elemen?"
  );
  const [quizQ2, setQuizQ2] = useState(
    "Pseudo-class manakah yang umum dipadukan dengan transition saat kursor diarahkan ke tombol?"
  );

  // Exercise draft state
  const [exSlug, setExSlug] = useState("latihan-transisi-tombol");
  const [exTitle, setExTitle] = useState("Membuat Efek Hover Transisi");
  const [exType, setExType] = useState<"HTML" | "CSS" | "JS" | "MULTI">("CSS");
  const [exInstructions, setExInstructions] = useState(
    "Tambahkan deklarasi `transition` pada selektor `.card` agar perubahan warna latar berjalan mulus."
  );
  const [exStarterCode, setExStarterCode] = useState(".card {\n  background: #181c23;\n}\n");
  const [testSlug, setTestSlug] = useState("card-has-transition");
  const [testDesc, setTestDesc] = useState("Selektor `.card` memiliki properti `transition`");
  const [testCheckType, setTestCheckType] = useState<
    | "ELEMENT_EXISTS"
    | "ELEMENT_TEXT"
    | "ATTRIBUTE_VALUE"
    | "ELEMENT_COUNT"
    | "CSS_PROPERTY"
    | "AST_VARIABLE_DECLARED"
    | "AST_FUNCTION_DECLARED"
  >("CSS_PROPERTY");
  const [testSelector, setTestSelector] = useState(".card");
  const [testProperty, setTestProperty] = useState("transition");

  const validationErrors = useMemo(() => {
    const errs: string[] = [];
    if (kind === "lesson") {
      if (!SLUG_REGEX.test(lessonSlug.trim())) {
        errs.push("Nama tautan (slug) pelajaran hanya boleh huruf kecil, angka, dan tanda hubung (-).");
      }
      if (lessonTitle.trim().length < 4) {
        errs.push("Judul pelajaran minimal 4 karakter.");
      }
      if (lessonObjective.trim().length < 10) {
        errs.push("Tujuan pembelajaran minimal 10 karakter.");
      }
      if (!refUrl.trim().startsWith("https://")) {
        errs.push("Alamat tautan referensi wajib diawali dengan https://.");
      }
      if (quizQ1.trim().length < 5 || quizQ2.trim().length < 5) {
        errs.push("Wajib menyertakan minimal 2 pertanyaan kuis pemahaman.");
      }
    } else {
      if (!SLUG_REGEX.test(exSlug.trim())) {
        errs.push("Nama tautan (slug) latihan hanya boleh huruf kecil, angka, dan tanda hubung (-).");
      }
      if (exTitle.trim().length < 4) {
        errs.push("Judul latihan minimal 4 karakter.");
      }
      if (!SLUG_REGEX.test(testSlug.trim())) {
        errs.push("Nama tes hanya boleh huruf kecil, angka, dan tanda hubung (-).");
      }
      if (!testSelector.trim()) {
        errs.push("Target selektor / nama variabel uji wajib diisi.");
      }
    }
    return errs;
  }, [
    kind,
    lessonSlug,
    lessonTitle,
    lessonObjective,
    refUrl,
    quizQ1,
    quizQ2,
    exSlug,
    exTitle,
    testSlug,
    testSelector,
  ]);

  const generatedJson = useMemo(() => {
    if (kind === "lesson") {
      const payload = {
        slug: lessonSlug.trim(),
        title: lessonTitle.trim(),
        objective: lessonObjective.trim(),
        order: lessonOrder,
        version: "1.0.0",
        published: true,
        youtubeId: null,
        content: lessonContent,
        codeExample: lessonCodeExample,
        starterCode: null,
        references: [
          {
            title: refTitle.trim(),
            url: refUrl.trim(),
          },
        ],
        quiz: [
          {
            id: "q1",
            question: quizQ1.trim(),
            options: ["transition", "float", "z-index", "clear"],
            answerIndex: 0,
            explanation:
              "Properti transition mengatur properti target, durasi, dan timing-function perubahan CSS.",
          },
          {
            id: "q2",
            question: quizQ2.trim(),
            options: [":hover", "::before", ":root", ":empty"],
            answerIndex: 0,
            explanation:
              "Pseudo-class :hover aktif ketika penunjuk pengguna berada di atas elemen.",
          },
        ],
      };
      return JSON.stringify(payload, null, 2);
    }

    let checkConfig: Record<string, unknown>;
    switch (testCheckType) {
      case "CSS_PROPERTY":
        checkConfig = { selector: testSelector.trim(), property: testProperty.trim() };
        break;
      case "ELEMENT_TEXT":
        checkConfig = { selector: testSelector.trim(), expectedText: testProperty.trim() };
        break;
      case "ATTRIBUTE_VALUE":
        checkConfig = { selector: testSelector.trim(), attribute: testProperty.trim() };
        break;
      case "ELEMENT_COUNT":
        checkConfig = {
          selector: testSelector.trim(),
          minCount: Number(testProperty.trim()) || 1,
        };
        break;
      case "AST_VARIABLE_DECLARED":
      case "AST_FUNCTION_DECLARED":
        checkConfig = { name: testSelector.trim() };
        break;
      default:
        checkConfig = { selector: testSelector.trim() };
    }

    const exPayload = {
      slug: exSlug.trim(),
      title: exTitle.trim(),
      type: exType,
      order: 1,
      maxCodeBytes: 51200,
      instructions: exInstructions,
      starterCode: exStarterCode,
      hints: [
        "Periksa kembali penulisan selektor dan titik koma (;) di akhir deklarasi.",
      ],
      tests: [
        {
          slug: testSlug.trim(),
          description: testDesc.trim(),
          checkType: testCheckType,
          checkConfig,
          order: 1,
        },
      ],
    };
    return JSON.stringify(exPayload, null, 2);
  }, [
    kind,
    lessonSlug,
    lessonTitle,
    lessonObjective,
    lessonOrder,
    lessonContent,
    lessonCodeExample,
    refTitle,
    refUrl,
    quizQ1,
    quizQ2,
    exSlug,
    exTitle,
    exType,
    exInstructions,
    exStarterCode,
    testSlug,
    testDesc,
    testCheckType,
    testSelector,
    testProperty,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in non-secure test contexts
    }
  };

  const handleDownload = () => {
    const filename = kind === "lesson" ? "lesson.json" : "exercise.json";
    const blob = new Blob([generatedJson], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const isValid = validationErrors.length === 0;

  return (
    <section className="card" style={{ padding: "1.5rem", marginTop: "2.5rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
          marginBottom: "1.25rem",
        }}
      >
        <div>
          <span className="studio-eyebrow">PEMBUAT DRAF MATERI &amp; LATIHAN</span>
          <h2 style={{ fontSize: "1.2rem", marginTop: "0.25rem" }}>
            Penyusun &amp; Pemeriksa Draf <code>{kind}.json</code>
          </h2>
          <p style={{ fontSize: "0.86rem", marginTop: "0.15rem" }}>
            Buat draf materi pelajaran atau soal latihan baru beserta validasi format otomatis
            sebelum disimpan ke folder <code>content/courses/</code>.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setKind("lesson")}
            className={`sandbox-action-btn${kind === "lesson" ? " active" : ""}`}
            style={{ padding: "0.42rem 0.85rem", fontSize: "0.75rem" }}
          >
            Draf Materi (lesson.json)
          </button>
          <button
            type="button"
            onClick={() => setKind("exercise")}
            className={`sandbox-action-btn${kind === "exercise" ? " active" : ""}`}
            style={{ padding: "0.42rem 0.85rem", fontSize: "0.75rem" }}
          >
            Draf Latihan (exercise.json)
          </button>
          <Badge variant={isValid ? "success" : "warning"}>
            {isValid ? "SIAP DIGUNAKAN ✓" : `${validationErrors.length} PERINGATAN`}
          </Badge>
        </div>
      </div>

      {validationErrors.length > 0 && (
        <div
          role="alert"
          style={{
            padding: "0.75rem 1rem",
            marginBottom: "1rem",
            borderRadius: "var(--radius-sm)",
            background: "rgba(245, 158, 11, 0.1)",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            fontSize: "0.82rem",
            color: "var(--color-amber)",
          }}
        >
          <strong>Periksa kelengkapan format draf:</strong>
          <ul style={{ marginLeft: "1.2rem", marginTop: "0.25rem" }}>
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "1.25rem",
          alignItems: "start",
        }}
      >
        {/* Left: Form Inputs */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {kind === "lesson" ? (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label className="form-label" htmlFor="draft-lesson-slug">
                    Nama Tautan Pelajaran (huruf kecil &amp; tanda hubung, misal: dasar-html)
                  </label>
                  <input
                    id="draft-lesson-slug"
                    type="text"
                    className="form-input"
                    value={lessonSlug}
                    onChange={(e) => setLessonSlug(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="draft-lesson-order">
                    Urutan Materi
                  </label>
                  <input
                    id="draft-lesson-order"
                    type="number"
                    min={1}
                    className="form-input"
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(Number(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="draft-lesson-title">
                  Judul Pelajaran
                </label>
                <input
                  id="draft-lesson-title"
                  type="text"
                  className="form-input"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" htmlFor="draft-lesson-objective">
                  Tujuan Pembelajaran
                </label>
                <input
                  id="draft-lesson-objective"
                  type="text"
                  className="form-input"
                  value={lessonObjective}
                  onChange={(e) => setLessonObjective(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" htmlFor="draft-lesson-content">
                  Isi Materi (Format Teks / Markdown)
                </label>
                <textarea
                  id="draft-lesson-content"
                  rows={3}
                  className="form-input"
                  value={lessonContent}
                  onChange={(e) => setLessonContent(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" htmlFor="draft-lesson-code">
                  Contoh Kode
                </label>
                <textarea
                  id="draft-lesson-code"
                  rows={3}
                  className="form-input"
                  style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}
                  value={lessonCodeExample}
                  onChange={(e) => setLessonCodeExample(e.target.value)}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label className="form-label" htmlFor="draft-ref-title">
                    Judul Referensi MDN
                  </label>
                  <input
                    id="draft-ref-title"
                    type="text"
                    className="form-input"
                    value={refTitle}
                    onChange={(e) => setRefTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="draft-ref-url">
                    URL Referensi (HTTPS)
                  </label>
                  <input
                    id="draft-ref-url"
                    type="url"
                    className="form-input"
                    value={refUrl}
                    onChange={(e) => setRefUrl(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label className="form-label" htmlFor="draft-quiz-q1">
                    Pertanyaan Kuis #1
                  </label>
                  <input
                    id="draft-quiz-q1"
                    type="text"
                    className="form-input"
                    value={quizQ1}
                    onChange={(e) => setQuizQ1(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="draft-quiz-q2">
                    Pertanyaan Kuis #2
                  </label>
                  <input
                    id="draft-quiz-q2"
                    type="text"
                    className="form-input"
                    value={quizQ2}
                    onChange={(e) => setQuizQ2(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label className="form-label" htmlFor="draft-ex-slug">
                    Nama Tautan Latihan (huruf kecil &amp; tanda hubung)
                  </label>
                  <input
                    id="draft-ex-slug"
                    type="text"
                    className="form-input"
                    value={exSlug}
                    onChange={(e) => setExSlug(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="draft-ex-type">
                    Bahasa Editor
                  </label>
                  <select
                    id="draft-ex-type"
                    className="form-input"
                    value={exType}
                    onChange={(e) =>
                      setExType(e.target.value as "HTML" | "CSS" | "JS" | "MULTI")
                    }
                  >
                    <option value="HTML">HTML</option>
                    <option value="CSS">CSS</option>
                    <option value="JS">JavaScript (JS)</option>
                    <option value="MULTI">Gabungan (HTML + CSS + JS)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="draft-ex-title">
                  Judul Latihan
                </label>
                <input
                  id="draft-ex-title"
                  type="text"
                  className="form-input"
                  value={exTitle}
                  onChange={(e) => setExTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" htmlFor="draft-ex-instructions">
                  Petunjuk Soal Latihan
                </label>
                <textarea
                  id="draft-ex-instructions"
                  rows={2}
                  className="form-input"
                  value={exInstructions}
                  onChange={(e) => setExInstructions(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" htmlFor="draft-ex-starter">
                  Kode Awal Latihan
                </label>
                <textarea
                  id="draft-ex-starter"
                  rows={2}
                  className="form-input"
                  style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}
                  value={exStarterCode}
                  onChange={(e) => setExStarterCode(e.target.value)}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label className="form-label" htmlFor="draft-test-slug">
                    Nama Tes #1 (huruf kecil &amp; tanda hubung)
                  </label>
                  <input
                    id="draft-test-slug"
                    type="text"
                    className="form-input"
                    value={testSlug}
                    onChange={(e) => setTestSlug(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="draft-test-type">
                    Jenis Pemeriksaan Otomatis
                  </label>
                  <select
                    id="draft-test-type"
                    className="form-input"
                    value={testCheckType}
                    onChange={(e) =>
                      setTestCheckType(
                        e.target.value as
                          | "ELEMENT_EXISTS"
                          | "ELEMENT_TEXT"
                          | "ATTRIBUTE_VALUE"
                          | "ELEMENT_COUNT"
                          | "CSS_PROPERTY"
                          | "AST_VARIABLE_DECLARED"
                          | "AST_FUNCTION_DECLARED"
                      )
                    }
                  >
                    <option value="ELEMENT_EXISTS">Cek Elemen HTML Ada (ELEMENT_EXISTS)</option>
                    <option value="ELEMENT_TEXT">Cek Isi Teks Elemen (ELEMENT_TEXT)</option>
                    <option value="ATTRIBUTE_VALUE">Cek Atribut HTML (ATTRIBUTE_VALUE)</option>
                    <option value="ELEMENT_COUNT">Cek Jumlah Elemen (ELEMENT_COUNT)</option>
                    <option value="CSS_PROPERTY">Cek Properti CSS (CSS_PROPERTY)</option>
                    <option value="AST_VARIABLE_DECLARED">Cek Variabel JavaScript (AST_VARIABLE_DECLARED)</option>
                    <option value="AST_FUNCTION_DECLARED">Cek Fungsi JavaScript (AST_FUNCTION_DECLARED)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label className="form-label" htmlFor="draft-test-selector">
                    Target Elemen / Nama Variabel
                  </label>
                  <input
                    id="draft-test-selector"
                    type="text"
                    className="form-input"
                    value={testSelector}
                    onChange={(e) => setTestSelector(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="draft-test-prop">
                    Nilai / Properti yang Diharapkan
                  </label>
                  <input
                    id="draft-test-prop"
                    type="text"
                    className="form-input"
                    value={testProperty}
                    onChange={(e) => setTestProperty(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="draft-test-desc">
                  Deskripsi Tes untuk Pelajar
                </label>
                <input
                  id="draft-test-desc"
                  type="text"
                  className="form-input"
                  value={testDesc}
                  onChange={(e) => setTestDesc(e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        {/* Right: Live JSON Preview & Export */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "0.5rem",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.74rem",
                color: "var(--color-text-muted)",
              }}
            >
              PRATINJAU BERKAS // {kind === "lesson" ? "lesson.json" : "exercise.json"}
            </span>
            <div style={{ display: "flex", gap: "0.45rem" }}>
              <button
                type="button"
                onClick={handleCopy}
                className="sandbox-action-btn"
                disabled={!isValid}
              >
                <IconCopy size={12} />
                <span>{copied ? "Tersalin ✓" : "Salin JSON"}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="btn btn-primary btn-sm"
                disabled={!isValid}
                style={{ padding: "0.3rem 0.7rem", fontSize: "0.75rem" }}
              >
                <IconDownload size={12} />
                <span>Unduh {kind}.json</span>
              </button>
            </div>
          </div>

          <pre
            className="cheatsheet-code"
            style={{
              maxHeight: "420px",
              overflowY: "auto",
              fontSize: "0.75rem",
              lineHeight: 1.5,
            }}
          >
            <code>{generatedJson}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}

