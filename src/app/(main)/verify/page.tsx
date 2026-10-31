import Link from "next/link";
import type { Metadata } from "next";
import { verifyCertificateByCodeOrId } from "@/lib/course-completion";
import {
  CourseTechGlyph,
  IconAward,
  IconCheckCircle,
  IconSearch,
  IconShieldLock,
} from "@/components/ui/Icons";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = {
  title: "Portal Verifikasi Sertifikat Publik",
  description:
    "Validasi keaslian sertifikat kelulusan kurikulum Studio JCHRIMBA menggunakan nomor registrasi seri resmi JCH-...",
};

interface VerifyPageProps {
  searchParams: Promise<{ code?: string }>;
}

function formatVerifyDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export default async function CertificateVerifyPage({ searchParams }: VerifyPageProps) {
  const { code } = await searchParams;
  const rawQuery = typeof code === "string" ? code.trim().slice(0, 200) : "";
  const verified = rawQuery ? await verifyCertificateByCodeOrId(rawQuery) : null;

  return (
    <div className="catalog blueprint-surface">
      <div className="container" style={{ maxWidth: "820px" }}>
        <div className="catalog-header">
          <span className="studio-eyebrow">REGISTRI OTENTIKASI // PUBLIK</span>
          <h1>
            Verifikasi <span className="editorial-serif">Sertifikat Kelulusan</span>
          </h1>
          <p>
            Masukkan Nomor Registrasi Seri yang tertera pada lembar sertifikat (contoh:{" "}
            <code>JCH-HTML-8F29A1C0</code> atau <code>JCH-PROYEK-...</code>) maupun tautan URL
            sertifikat untuk memeriksa keabsahannya secara langsung dari server JCHRIMBA.
          </p>
        </div>

        {/* ── VERIFICATION LOOKUP FORM ─────────────────────────── */}
        <form action="/verify" method="GET" className="card" style={{ marginBottom: "1.75rem" }}>
          <label htmlFor="cert-code-input" className="form-label" style={{ marginBottom: "0.5rem" }}>
            Nomor Registrasi Seri atau URL Sertifikat
          </label>
          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            <input
              id="cert-code-input"
              name="code"
              type="text"
              defaultValue={rawQuery}
              maxLength={200}
              required
              placeholder="Contoh: JCH-HTML-A1B2C3D4 atau tempel URL /certificates/..."
              className="form-input"
              style={{ flex: "1 1 280px", fontFamily: "var(--font-mono)" }}
            />
            <button type="submit" className="btn btn-primary btn-md">
              <IconSearch size={15} />
              <span>Periksa Keaslian</span>
            </button>
          </div>
          <p style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", marginTop: "0.6rem" }}>
            Pemeriksaan tidak memerlukan login dan tidak mengekspos alamat email pribadi pemilik
            sertifikat.
          </p>
        </form>

        {/* ── VERIFICATION RESULT ──────────────────────────────── */}
        {rawQuery && verified && (
          <section
            className="card"
            aria-label="Hasil verifikasi sertifikat valid"
            style={{
              borderLeft: "4px solid var(--color-jade)",
              display: "flex",
              flexDirection: "column",
              gap: "1.25rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
                paddingBottom: "1rem",
                borderBottom: "1px solid var(--color-surface-800)",
              }}
            >
              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}>
                <span style={{ color: "var(--color-jade)", display: "inline-flex" }}>
                  <IconCheckCircle size={20} />
                </span>
                <div>
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "var(--color-jade)",
                      letterSpacing: "0.08em",
                    }}
                  >
                    STATUS // SERTIFIKAT OTENTIK &amp; AKTIF
                  </span>
                  <strong style={{ fontFamily: "var(--font-mono)", fontSize: "1rem" }}>
                    {verified.certificateCode}
                  </strong>
                </div>
              </div>

              <Badge variant="success">TERVERIFIKASI SERVER</Badge>
            </div>

            <div className="verify-details-grid">
              <div>
                <span className="verify-field-label">NAMA PENERIMA</span>
                <div className="verify-field-value">{verified.recipientName}</div>
              </div>

              <div>
                <span className="verify-field-label">TANGGAL KELULUSAN</span>
                <div className="verify-field-value">{formatVerifyDate(verified.completedAt)}</div>
              </div>

              <div>
                <span className="verify-field-label">JALUR KURIKULUM</span>
                <div
                  className="verify-field-value"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
                >
                  <span style={{ color: "var(--color-accent)", display: "inline-flex" }}>
                    <CourseTechGlyph slug={verified.courseSlug} size={17} />
                  </span>
                  <span>{verified.courseTitle}</span>
                </div>
              </div>

              <div>
                <span className="verify-field-label">CAKUPAN PENYELESAIAN</span>
                <div className="verify-field-value">
                  {verified.completedLessons}/{verified.totalLessons} Materi ·{" "}
                  {verified.passedExercisesCount} Latihan Lulus
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
                paddingTop: "1rem",
                borderTop: "1px solid var(--color-surface-800)",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.72rem",
                  color: "var(--color-text-muted)",
                }}
              >
                <IconShieldLock size={14} />
                <span>Divalidasi terhadap catatan kelulusan PostgreSQL JCHRIMBA</span>
              </span>

              <Link
                href={`/certificates/${verified.enrollmentId}`}
                className="btn btn-primary btn-sm"
              >
                <IconAward size={14} />
                <span>Buka Lembar Sertifikat (A4) →</span>
              </Link>
            </div>
          </section>
        )}

        {rawQuery && !verified && (
          <section
            className="card"
            role="status"
            style={{
              borderLeft: "4px solid var(--color-error)",
              padding: "1.5rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.5rem" }}>
              <Badge variant="error">TIDAK DITEMUKAN</Badge>
              <strong style={{ fontFamily: "var(--font-mono)", fontSize: "0.86rem" }}>
                {rawQuery}
              </strong>
            </div>
            <p style={{ fontSize: "0.9rem", margin: 0 }}>
              Kode registrasi atau tautan tersebut tidak cocok dengan sertifikat kelulusan yang
              aktif. Pastikan seluruh huruf dan tanda hubung diketik lengkap (contoh:{" "}
              <code>JCH-HTML-8F29A1C0</code>) dan pemilik akun telah menyelesaikan 100% materi
              pada jalur terkait.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

