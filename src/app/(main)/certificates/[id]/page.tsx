import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { buildCertificateCode, syncCourseCompletion } from "@/lib/course-completion";
import { CertificateActions } from "@/components/certificate/CertificateActions";
import { CourseTechGlyph, IconBrandMark, IconShieldLock } from "@/components/ui/Icons";

interface CertificatePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: CertificatePageProps): Promise<Metadata> {
  const { id } = await params;
  if (!id || id.length > 40) {
    return { title: "Sertifikat Tidak Ditemukan" };
  }

  const enrollment = await db.enrollment.findUnique({
    where: { id },
    select: {
      completedAt: true,
      user: { select: { name: true } },
      course: { select: { title: true } },
    },
  });

  if (!enrollment || !enrollment.completedAt) {
    return { title: "Sertifikat Tidak Ditemukan" };
  }

  const recipient = enrollment.user.name?.trim() || "Pelajar JCHRIMBA";
  return {
    title: `Sertifikat ${enrollment.course.title} — ${recipient}`,
    description: `Verifikasi penyelesaian kurikulum ${enrollment.course.title} oleh ${recipient} di Studio JCHRIMBA.`,
  };
}

function formatIndonesianDate(date: Date): string {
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

export default async function CertificatePage({ params }: CertificatePageProps) {
  const { id } = await params;
  if (!id || id.length > 40) {
    notFound();
  }

  // Never select private fields such as email or passwordHash on a public verification route
  const enrollment = await db.enrollment.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      courseId: true,
      enrolledAt: true,
      completedAt: true,
      user: {
        select: {
          name: true,
        },
      },
      course: {
        select: {
          id: true,
          slug: true,
          title: true,
          level: true,
          modules: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
            },
          },
        },
      },
    },
  });

  if (!enrollment) {
    notFound();
  }

  const completion = await syncCourseCompletion(enrollment.userId, enrollment.courseId);
  if (!completion.courseCompleted) {
    notFound();
  }

  const passedExercises = await db.exerciseSubmission.findMany({
    where: {
      userId: enrollment.userId,
      passed: true,
      exercise: {
        lesson: {
          module: {
            courseId: enrollment.courseId,
          },
        },
      },
    },
    distinct: ["exerciseId"],
    select: { exerciseId: true },
  });

  const recipientName = enrollment.user.name?.trim() || "Pelajar JCHRIMBA";
  const issuedDate = completion.completedAt ?? enrollment.completedAt ?? new Date();
  const certificateCode = buildCertificateCode(enrollment.id, enrollment.course.slug);
  const levelLabel =
    enrollment.course.level === "BEGINNER"
      ? "Tingkat Dasar (Beginner)"
      : enrollment.course.level === "INTERMEDIATE"
        ? "Tingkat Menengah (Intermediate)"
        : "Tingkat Lanjut (Advanced)";

  return (
    <div className="blueprint-surface cert-page-shell">
      <div className="container" style={{ maxWidth: "980px" }}>
        <CertificateActions
          certificateCode={certificateCode}
          credential={{
            recipientName,
            courseTitle: enrollment.course.title,
            courseSlug: enrollment.course.slug,
            levelLabel,
            issuedAtIso: issuedDate.toISOString(),
            completedLessons: completion.completedLessons,
            totalLessons: completion.totalLessons,
            passedExercisesCount: passedExercises.length,
            modules: enrollment.course.modules.map((m) => m.title),
          }}
        />

        {/* ── ARCHIVAL BLUEPRINT CERTIFICATE SHEET ─────────────── */}
          <article
            className="cert-sheet"
            aria-label={`Sertifikat Kelulusan ${enrollment.course.title}`}
          >
            <div className="cert-inner-frame">
              {/* Top Header Row */}
              <header className="cert-header">
                <div className="cert-brand">
                  <IconBrandMark size={26} />
                  <div>
                    <div className="cert-brand-name">JCHRIMBA STUDIO</div>
                    <div className="cert-brand-sub">
                      PLATFORM BELAJAR PEMROGRAMAN WEB · INDONESIA
                    </div>
                  </div>
                </div>

                <div className="cert-serial-box">
                  <span>NO. REGISTRASI VERIFIKASI</span>
                  <strong>{certificateCode}</strong>
                </div>
              </header>

              {/* Main Declaration */}
              <div className="cert-body">
                <div className="cert-kicker">SERTIFIKAT PENYELESAIAN KURIKULUM</div>
                <p className="cert-preface">Diberikan secara resmi kepada:</p>

                <h1 className="cert-recipient">{recipientName}</h1>

                <p className="cert-statement">
                  Telah menyelesaikan seluruh materi terstruktur dan lulus pengujian kode otomatis
                  server pada jalur kurikulum:
                </p>

                <div className="cert-course-banner">
                  <span className="cert-course-glyph">
                    <CourseTechGlyph slug={enrollment.course.slug} size={22} />
                  </span>
                  <div>
                    <h2 className="cert-course-title">{enrollment.course.title}</h2>
                    <span className="cert-course-level">{levelLabel}</span>
                  </div>
                </div>

                {/* Modules Covered */}
                <div className="cert-modules-list">
                  {enrollment.course.modules.map((mod, idx) => (
                    <span key={mod.id} className="cert-module-chip">
                      {`0${idx + 1} · ${mod.title}`}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer Telemetry & Official Seal */}
              <footer className="cert-footer">
                <div className="cert-meta-col">
                  <span>TANGGAL PENERBITAN</span>
                  <strong>{formatIndonesianDate(issuedDate)}</strong>
                </div>

                <div className="cert-meta-col">
                  <span>CAKUPAN TERVERIFIKASI</span>
                  <strong>
                    {completion.completedLessons}/{completion.totalLessons} Materi ·{" "}
                    {passedExercises.length} Latihan Lulus
                  </strong>
                </div>

                <div className="cert-seal" aria-label="Stempel Verifikasi Asli JCHRIMBA">
                  <IconShieldLock size={20} />
                  <div>
                    <strong>ASLI &amp; TERVERIFIKASI</strong>
                    <span>JCHRIMBA VERIFIED</span>
                  </div>
                </div>
              </footer>
            </div>
          </article>
      </div>
    </div>
  );
}
