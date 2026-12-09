import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadContentFromFs } from "@/lib/content-loader";
import { logSecurityEvent } from "@/lib/logger";
import { Badge } from "@/components/ui/Badge";
import { AdminContentDraftBuilder } from "@/components/admin/AdminContentDraftBuilder";
import {
  AdminFeedbackInbox,
  type FeedbackReportItem,
} from "@/components/admin/AdminFeedbackInbox";
import { AdminSideNav } from "@/components/admin/AdminSideNav";
import {
  IconAward,
  IconBookBlueprint,
  IconShieldLock,
  IconTerminal,
} from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Pusat Kendali Admin — Pemantauan, Perbaikan, & Laporan Bug",
  description:
    "Pusat kendali Admin Developer untuk memantau pelajar, menerima laporan bug, mendiagnosis latihan, dan memperbaiki materi di JCHRIMBA.",
};

export default async function AdminInspectionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Authoritative RBAC check directly against PostgreSQL (never trust stale JWT claims — OWASP A01)
  const actor = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true },
  });

  if (!actor || actor.role !== "ADMIN") {
    logSecurityEvent("warn", "ADMIN_ACCESS_DENIED", { userId: session.user.id });
    return (
      <div className="blueprint-surface" style={{ padding: "5rem 0" }}>
        <div className="container" style={{ maxWidth: "560px" }}>
          <div className="card" style={{ padding: "2.5rem 2rem", textAlign: "center" }}>
            <div
              style={{
                display: "inline-flex",
                padding: "0.75rem",
                borderRadius: "var(--radius-md)",
                background: "rgba(242, 92, 42, 0.12)",
                color: "var(--color-accent)",
                marginBottom: "1rem",
              }}
            >
              <IconShieldLock size={24} />
            </div>
            <div className="studio-eyebrow">AKSES DIBATASI</div>
            <h1 style={{ fontSize: "1.45rem", marginTop: "0.45rem", marginBottom: "0.6rem" }}>
              Ruang Khusus Admin Developer
            </h1>
            <p style={{ fontSize: "0.92rem", marginBottom: "1.5rem" }}>
              Halaman pemantauan, kotak masuk bug, dan diagnostik sistem hanya dapat diakses oleh
              akun dengan hak akses <code>ADMIN</code>.
            </p>
            <Link href="/dashboard" className="btn btn-primary btn-md">
              Kembali ke Dashboard Pelajar →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 1. Filesystem Content Inventory
  const fsCourses = loadContentFromFs();
  let fsModules = 0;
  let fsLessons = 0;
  let fsExercises = 0;
  let fsTests = 0;
  let fsQuizQuestions = 0;
  let fsReferences = 0;
  for (const c of fsCourses) {
    fsModules += c.modules.length;
    for (const m of c.modules) {
      fsLessons += m.lessons.length;
      for (const l of m.lessons) {
        fsExercises += l.exercises.length;
        fsQuizQuestions += (l.quiz ?? []).length;
        fsReferences += (l.references ?? []).length;
        for (const ex of l.exercises) {
          fsTests += ex.tests.length;
        }
      }
    }
  }

  // 2. Database Inventory, Feedback Reports, Students, & Platform Telemetry
  const [
    totalStudents,
    totalEnrollments,
    completedEnrollments,
    dbCoursesCount,
    dbModulesCount,
    dbLessonsCount,
    dbExercisesCount,
    dbTestsCount,
    totalSubmissions,
    passedSubmissions,
    exercisesList,
    submissionTotalsByExercise,
    submissionPassedByExercise,
    feedbackRows,
    totalFeedbackCount,
    unresolvedFeedbackCount,
    studentsList,
    latestSubmissions,
  ] = await Promise.all([
    db.user.count({ where: { role: "USER" } }),
    db.enrollment.count(),
    db.enrollment.count({ where: { completedAt: { not: null } } }),
    db.course.count(),
    db.module.count(),
    db.lesson.count(),
    db.exercise.count(),
    db.exerciseTest.count(),
    db.exerciseSubmission.count(),
    db.exerciseSubmission.count({ where: { passed: true } }),
    db.exercise.findMany({
      orderBy: [
        { lesson: { module: { course: { order: "asc" } } } },
        { lesson: { module: { order: "asc" } } },
        { lesson: { order: "asc" } },
      ],
      select: {
        id: true,
        slug: true,
        title: true,
        type: true,
        _count: { select: { tests: true } },
        lesson: {
          select: {
            title: true,
            slug: true,
            module: {
              select: {
                course: { select: { title: true, slug: true } },
              },
            },
          },
        },
      },
    }),
    db.exerciseSubmission.groupBy({
      by: ["exerciseId"],
      _count: { _all: true },
      _avg: { hintsUsed: true },
    }),
    db.exerciseSubmission.groupBy({
      by: ["exerciseId"],
      where: { passed: true },
      _count: { _all: true },
    }),
    db.feedbackReport
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      })
      .catch((err) => {
        console.error("[admin:feedbackReport.findMany] Error:", err);
        return [];
      }),
    db.feedbackReport.count().catch(() => 0),
    db.feedbackReport.count({ where: { status: { not: "RESOLVED" } } }).catch(() => 0),
    db.user.findMany({
      where: { role: "USER" },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        _count: {
          select: {
            enrollments: true,
            lessonProgress: { where: { completed: true } },
            submissions: { where: { passed: true } },
          },
        },
      },
    }),
    db.exerciseSubmission.findMany({
      orderBy: { submittedAt: "desc" },
      take: 15,
      select: {
        id: true,
        score: true,
        passed: true,
        testsPassed: true,
        testsTotal: true,
        submittedAt: true,
        user: { select: { name: true, email: true } },
        exercise: {
          select: {
            id: true,
            title: true,
            lesson: {
              select: {
                module: {
                  select: {
                    course: { select: { title: true } },
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const totalsMap = new Map(
    submissionTotalsByExercise.map((g) => [
      g.exerciseId,
      { attempts: g._count._all, avgHints: g._avg.hintsUsed },
    ])
  );
  const passedMap = new Map(
    submissionPassedByExercise.map((g) => [g.exerciseId, g._count._all])
  );

  const initialReports: FeedbackReportItem[] = feedbackRows.map((row) => ({
    id: row.id,
    senderName: row.senderName,
    senderEmail: row.senderEmail,
    kritik: row.kritik,
    saran: row.saran,
    laporanBug: row.laporanBug,
    status: row.status,
    adminNote: row.adminNote,
    createdAtIso: row.createdAt.toISOString(),
  }));

  const globalPassRate =
    totalSubmissions > 0 ? Math.round((passedSubmissions / totalSubmissions) * 100) : 0;

  const syncRows = [
    { label: "Kursus", fs: fsCourses.length, db: dbCoursesCount },
    { label: "Bab / Modul", fs: fsModules, db: dbModulesCount },
    { label: "Pelajaran", fs: fsLessons, db: dbLessonsCount },
    { label: "Latihan Praktik", fs: fsExercises, db: dbExercisesCount },
    { label: "Daftar Tes Otomatis", fs: fsTests, db: dbTestsCount },
  ];
  const isAllSynced = syncRows.every((r) => r.fs === r.db);

  return (
    <div className="blueprint-surface" style={{ padding: "2rem 0 5rem" }}>
      <div className="container">
        <div className="with-side-nav">
          <AdminSideNav
            unresolvedFeedbackCount={unresolvedFeedbackCount}
            totalStudents={totalStudents}
          />

          <div style={{ minWidth: 0 }}>
            {/* ── ADMIN HEADER ─────────────────────────────────────────── */}
            <div
              id="ringkasan"
              style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "1.5rem",
            flexWrap: "wrap",
            marginBottom: "2.25rem",
            paddingBottom: "1.5rem",
            borderBottom: "1px solid var(--color-surface-800)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
              <span className="studio-eyebrow">PANEL PENGELOLA WEBSITE</span>
              <Badge variant="purple">ADMIN &amp; DEVELOPER</Badge>
              <Badge variant="cyan">{actor.email}</Badge>
            </div>
            <h1 style={{ marginTop: "0.45rem", marginBottom: "0.25rem" }}>
              Pusat Pantau, Laporan Bug, &amp; <span className="editorial-serif">Perbaikan</span>
            </h1>
            <p style={{ fontSize: "0.95rem" }}>
              Ruang khusus pengelola untuk memantau aktivitas pelajar, menindaklanjuti laporan dari
              halaman Lapor Bug dan Ruang Dengar, serta memeriksa kesesuaian materi kurikulum.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <a href="#laporan-bug" className="btn btn-primary btn-sm">
              Kotak Masuk Bug ({unresolvedFeedbackCount})
            </a>
            <a href="#pantau-pelajar" className="btn btn-secondary btn-sm">
              Pantau Pelajar ({totalStudents})
            </a>
            <a href="#diagnostik" className="btn btn-secondary btn-sm">
              Pemeriksaan Materi &amp; Latihan
            </a>
          </div>
        </div>

        {/* ── PLATFORM KPI GRID ────────────────────────────────────── */}
        <div className="dashboard-stats-grid" style={{ marginBottom: "2.5rem" }}>
          {[
            {
              code: "DATA 01",
              label: "Total Pelajar Terdaftar",
              value: String(totalStudents).padStart(2, "0"),
              icon: <IconShieldLock size={16} />,
            },
            {
              code: "DATA 02",
              label: `Laporan Bug & Saran (${unresolvedFeedbackCount} Baru)`,
              value: String(totalFeedbackCount).padStart(2, "0"),
              icon: <IconTerminal size={16} />,
            },
            {
              code: "DATA 03",
              label: `Total Jawaban Latihan (${globalPassRate}% Lulus)`,
              value: String(totalSubmissions).padStart(2, "0"),
              icon: <IconBookBlueprint size={16} />,
            },
            {
              code: "DATA 04",
              label: `Sertifikat Terbit (${totalEnrollments} Kursus Aktif)`,
              value: String(completedEnrollments).padStart(2, "0"),
              icon: <IconAward size={16} />,
            },
          ].map((stat) => (
            <div key={stat.code} className="dashboard-stat-card">
              <div className="dashboard-stat-top">
                <span>{stat.code}</span>
                <span style={{ color: "var(--color-accent)" }}>{stat.icon}</span>
              </div>
              <div className="dashboard-stat-value">{stat.value}</div>
              <div style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)" }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* ── 1. KOTAK MASUK LAPORAN BUG, KRITIK, & SARAN ──────────── */}
        <AdminFeedbackInbox initialReports={initialReports} />

        {/* ── 2. PEMANTAUAN PELAJAR & LOG SUBMISSION REAL-TIME ──────── */}
        <section id="pantau-pelajar" style={{ marginBottom: "2.5rem" }}>
          <div style={{ marginBottom: "1.1rem" }}>
            <span className="studio-eyebrow">PEMANTAUAN PELAJAR LANGSUNG</span>
            <h2 style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
              Pemantauan Progres Pelajar ({studentsList.length}) &amp; Aktivitas Kode Terbaru
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
              gap: "1.25rem",
            }}
          >
            {/* Daftar Pelajar */}
            <div className="card" style={{ padding: 0, overflowX: "auto" }}>
              <div
                style={{
                  padding: "1rem 1.25rem",
                  borderBottom: "1px solid var(--color-surface-800)",
                  fontWeight: 700,
                  fontSize: "0.92rem",
                }}
              >
                Daftar Akun Pelajar
              </div>
              {studentsList.length === 0 ? (
                <div style={{ padding: "1.5rem", color: "var(--color-text-muted)", fontSize: "0.88rem" }}>
                  Belum ada akun pelajar yang terdaftar.
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Pelajar</th>
                      <th>Kursus</th>
                      <th>Materi Selesai</th>
                      <th>Latihan Lulus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentsList.map((st) => (
                      <tr key={st.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                            {st.name ?? "Pelajar"}
                          </div>
                          <div
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.72rem",
                              color: "var(--color-text-muted)",
                            }}
                          >
                            {st.email}
                          </div>
                        </td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>{st._count.enrollments}</td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>{st._count.lessonProgress}</td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>{st._count.submissions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Log Aktivitas Submission Terbaru */}
            <div className="card" style={{ padding: 0, overflowX: "auto" }}>
              <div
                style={{
                  padding: "1rem 1.25rem",
                  borderBottom: "1px solid var(--color-surface-800)",
                  fontWeight: 700,
                  fontSize: "0.92rem",
                }}
              >
                Aktivitas Jawaban Latihan Terbaru ({latestSubmissions.length})
              </div>
              {latestSubmissions.length === 0 ? (
                <div style={{ padding: "1.5rem", color: "var(--color-text-muted)", fontSize: "0.88rem" }}>
                  Belum ada aktivitas pengiriman kode latihan dari pelajar.
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Pelajar &amp; Latihan</th>
                      <th>Status</th>
                      <th>Skor</th>
                      <th>Waktu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestSubmissions.map((sub) => (
                      <tr key={sub.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                            {sub.exercise.title}
                          </div>
                          <div
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.72rem",
                              color: "var(--color-text-muted)",
                            }}
                          >
                            {sub.user.name ?? sub.user.email} · {sub.exercise.lesson.module.course.title}
                          </div>
                        </td>
                        <td>
                          <Badge variant={sub.passed ? "success" : "warning"}>
                            {sub.passed ? "LULUS" : "GAGAL"}
                          </Badge>
                        </td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>
                          {sub.score}% ({sub.testsPassed}/{sub.testsTotal})
                        </td>
                        <td
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.72rem",
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {new Date(sub.submittedAt).toLocaleString("id-ID")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>

        {/* ── 3. AUDIT SINKRONISASI & DIAGNOSTIK MATERI ────────────── */}
        <section id="diagnostik" className="card" style={{ padding: "1.5rem", marginBottom: "2.5rem" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              flexWrap: "wrap",
              marginBottom: "1.15rem",
            }}
          >
            <div>
              <span className="studio-eyebrow">KESESUAIAN DATA MATERI</span>
              <h2 style={{ fontSize: "1.15rem", marginTop: "0.25rem" }}>
                Kesesuaian File Materi &amp; Database ({fsQuizQuestions} Soal Kuis &amp; {fsReferences} Referensi Belajar)
              </h2>
            </div>
            <Badge variant={isAllSynced ? "success" : "warning"}>
              {isAllSynced ? "SINKRON 100%" : "PERLU SINKRONISASI DATA"}
            </Badge>
          </div>

          <div className="admin-sync-grid">
            {syncRows.map((row) => {
              const matched = row.fs === rCount(row);
              return (
                <div key={row.label} className="admin-sync-cell">
                  <span className="admin-sync-label">{row.label}</span>
                  <div className="admin-sync-numbers">
                    <span>File Materi: {row.fs}</span>
                    <span>·</span>
                    <strong style={{ color: matched ? "var(--color-jade)" : "var(--color-amber)" }}>
                      Database: {row.db}
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── EXERCISE DIAGNOSTICS LEDGER ──────────────────────────── */}
        <section style={{ marginBottom: "2.5rem" }}>
          <div style={{ marginBottom: "1.1rem" }}>
            <span className="studio-eyebrow">RINGKASAN HASIL LATIHAN</span>
            <h2 style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
              Kinerja &amp; Tingkat Kelulusan per Latihan ({exercisesList.length})
            </h2>
          </div>

          <div className="card" style={{ padding: 0, overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Latihan &amp; Jalur</th>
                  <th>Jenis</th>
                  <th>Jumlah Tes</th>
                  <th>Total Percobaan</th>
                  <th>Tingkat Lulus</th>
                  <th>Rata-rata Petunjuk</th>
                  <th>Buka Soal</th>
                </tr>
              </thead>
              <tbody>
                {exercisesList.map((ex) => {
                  const agg = totalsMap.get(ex.id);
                  const attempts = agg?.attempts ?? 0;
                  const passedCount = passedMap.get(ex.id) ?? 0;
                  const passPct = attempts > 0 ? Math.round((passedCount / attempts) * 100) : null;
                  const avgHints =
                    attempts > 0 && typeof agg?.avgHints === "number"
                      ? agg.avgHints.toFixed(1)
                      : "—";

                  return (
                    <tr key={ex.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: "var(--color-text-primary)" }}>
                          {ex.title}
                        </div>
                        <div
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.72rem",
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {ex.lesson.module.course.title} · {ex.lesson.title}
                        </div>
                      </td>
                      <td>
                        <Badge variant="muted">{ex.type}</Badge>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>{ex._count.tests}</td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>{attempts}</td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>
                        {passPct === null ? (
                          <span style={{ color: "var(--color-text-muted)" }}>BELUM ADA</span>
                        ) : (
                          <strong
                            style={{
                              color:
                                passPct >= 60 ? "var(--color-jade)" : "var(--color-amber)",
                            }}
                          >
                            {passPct}%
                          </strong>
                        )}
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>{avgHints}</td>
                      <td>
                        <Link href={`/exercise/${ex.id}`} className="btn btn-secondary btn-sm">
                          Lihat Soal →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── INTERACTIVE CONTENT AUTHORING & VALIDATOR STUDIO ─────── */}
        <AdminContentDraftBuilder />
          </div>
        </div>
      </div>
    </div>
  );
}

function rCount(row: { fs: number; db: number }) {
  return row.db;
}
