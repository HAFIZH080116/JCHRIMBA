import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ProfileForms } from "@/components/profile/ProfileForms";
import { DashboardSideNav } from "@/components/dashboard/DashboardSideNav";
import { buildCertificateCode, syncCourseCompletion } from "@/lib/course-completion";
import { calculateGamificationSummary } from "@/lib/gamification";
import { CourseTechGlyph, IconAward, IconDownload } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Pengaturan Profil & Sertifikat",
  description: "Kelola nama tampilan sertifikat, rotasi password, dan daftar sertifikat kelulusan di JCHRIMBA.",
};

export default async function ProfileSettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      enrollments: {
        orderBy: { enrolledAt: "desc" },
        include: {
          course: {
            select: {
              id: true,
              slug: true,
              title: true,
              level: true,
            },
          },
        },
      },
    },
  });

  if (!user) redirect("/login");

  // Check completion status for every enrolled course so certificates appear immediately
  const completionChecks = await Promise.all(
    user.enrollments.map(async (enr) => {
      const status = await syncCourseCompletion(user.id, enr.courseId);
      return {
        enrollmentId: enr.id,
        course: enr.course,
        completedAt: status.completedAt,
        courseCompleted: status.courseCompleted,
        code: buildCertificateCode(enr.id, enr.course.slug),
      };
    })
  );

  const earnedCertificates = completionChecks.filter((c) => c.courseCompleted);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [completedLessonsCount, passedRows, weekSubs] = await Promise.all([
    db.lessonProgress.count({ where: { userId: user.id, completed: true } }),
    db.exerciseSubmission.findMany({
      where: { userId: user.id, passed: true },
      distinct: ["exerciseId"],
      select: { exerciseId: true, hintsUsed: true },
    }),
    db.exerciseSubmission.findMany({
      where: { userId: user.id, submittedAt: { gte: sevenDaysAgo } },
      select: { submittedAt: true },
    }),
  ]);

  const activeDayKeys = new Set(
    weekSubs.map((s) => s.submittedAt.toISOString().slice(0, 10))
  );

  const gamification = calculateGamificationSummary({
    completedLessonsCount,
    passedExercisesCount: passedRows.length,
    zeroHintPassesCount: passedRows.filter((r) => r.hintsUsed === 0).length,
    earnedCertificatesCount: earnedCertificates.length,
    activeDaysInWeek: activeDayKeys.size,
  });

  return (
    <>
      <Navbar />
      <main style={{ padding: "2rem 0 5rem" }} className="blueprint-surface">
        <div className="container">
          <div className="with-side-nav">
            <DashboardSideNav />

            <div style={{ minWidth: 0 }}>
              {/* ── HEADER ─────────────────────────────────────────────── */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "1.25rem",
              flexWrap: "wrap",
              marginBottom: "2.25rem",
              paddingBottom: "1.5rem",
              borderBottom: "1px solid var(--color-surface-800)",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <span className="studio-eyebrow">PENGATURAN AKUN</span>
                <Badge variant={user.role === "ADMIN" ? "purple" : "muted"}>
                  {user.role === "ADMIN" ? "ADMIN" : "PELAJAR"}
                </Badge>
              </div>
              <h1 style={{ marginTop: "0.45rem", marginBottom: "0.25rem" }}>
                Profil &amp; <span className="editorial-serif">Sertifikat</span>
              </h1>
              <p style={{ fontSize: "0.95rem" }}>
                Atur nama yang tampil pada sertifikat resmi, perbarui kata sandi, dan unduh bukti
                penyelesaian belajar.
              </p>
            </div>

            <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
              <a
                href="/api/account/export"
                className="btn btn-secondary btn-sm"
                title="Unduh seluruh data profil, progres pelajaran, sertifikat, dan riwayat submission"
              >
                <IconDownload size={14} />
                <span>Unduh Data Akun (.json)</span>
              </a>
              <Link href="/dashboard" className="btn btn-secondary btn-sm">
                ← Kembali ke Dashboard
              </Link>
            </div>
          </div>

          {/* ── STUDIO RANK & BADGES SUMMARY ───────────────────────── */}
          <section className="card" style={{ padding: "1.4rem 1.5rem", marginBottom: "2.25rem" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
                marginBottom: "0.9rem",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span className="studio-eyebrow">{gamification.rankCode}</span>
                  <Badge variant="purple">{`${gamification.totalXp} XP`}</Badge>
                </div>
                <h2 style={{ fontSize: "1.15rem", marginTop: "0.25rem" }}>
                  Identitas Pangkat: <span className="editorial-serif">{gamification.rankTitle}</span>
                </h2>
              </div>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.75rem",
                  color: "var(--color-jade)",
                }}
              >
                {gamification.unlockedBadgesCount}/{gamification.totalBadgesCount} LENCANA TERBUKA
              </span>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <ProgressBar value={gamification.progressToNextLevel} />
            </div>

            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {gamification.badges.map((b) => (
                <Badge key={b.id} variant={b.unlocked ? "success" : "muted"}>
                  {b.unlocked ? `✓ ${b.title}` : `${b.title} (${b.progressLabel})`}
                </Badge>
              ))}
            </div>
          </section>

          {/* ── PROFILE & PASSWORD FORMS ───────────────────────────── */}
          <ProfileForms initialName={user.name ?? ""} email={user.email} />

          {/* ── EARNED CERTIFICATES VAULT ──────────────────────────── */}
          <section style={{ marginTop: "3rem" }}>
            <div style={{ marginBottom: "1.15rem" }}>
              <span className="studio-eyebrow">DAFTAR SERTIFIKAT</span>
              <h2 style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
                Sertifikat Kelulusan ({earnedCertificates.length})
              </h2>
            </div>

            {earnedCertificates.length === 0 ? (
              <div className="card" style={{ padding: "2rem 1.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                  <span style={{ color: "var(--color-accent)" }}>
                    <IconAward size={20} />
                  </span>
                  <h3 style={{ fontSize: "1rem" }}>Belum Ada Sertifikat Terbit</h3>
                </div>
                <p style={{ fontSize: "0.9rem", maxWidth: "560px", marginBottom: "1.15rem" }}>
                  Selesaikan 100% pelajaran dalam satu kursus (HTML Dasar, CSS Dasar, atau
                  JavaScript Dasar) untuk menerbitkan sertifikat berstempel verifikasi server.
                </p>
                <Link href="/courses" className="btn btn-primary btn-sm">
                  Lanjutkan Kurikulum →
                </Link>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                  gap: "1rem",
                }}
              >
                {earnedCertificates.map((cert) => (
                  <div
                    key={cert.enrollmentId}
                    className="card"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "1rem",
                      padding: "1.25rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                      <div className="course-card-glyph" style={{ width: "40px", height: "40px" }}>
                        <CourseTechGlyph slug={cert.course.slug} size={20} colored />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                          {cert.course.title}
                        </div>
                        <div
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.72rem",
                            color: "var(--color-jade)",
                            marginTop: "0.15rem",
                          }}
                        >
                          Nomor Seri: {cert.code}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Badge variant="success">TERVERIFIKASI 100%</Badge>
                      <Link
                        href={`/certificates/${cert.enrollmentId}`}
                        className="btn btn-primary btn-sm"
                      >
                        Buka &amp; Cetak PDF →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
