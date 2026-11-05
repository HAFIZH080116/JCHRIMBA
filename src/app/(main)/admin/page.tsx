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
  IconAward,
  IconBookBlueprint,
  IconShieldLock,
  IconTerminal,
} from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Panel Inspeksi Admin",
  description: "Audit sinkronisasi kurikulum dan diagnostik tingkat kelulusan latihan di JCHRIMBA.",
};

export default async function AdminInspectionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Authoritative RBAC check directly against PostgreSQL (never trust stale JWT claims — OWASP A01)
  const actor = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, role: true },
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
            <div className="studio-eyebrow">HTTP 403 // OTORISASI DITOLAK</div>
            <h1 style={{ fontSize: "1.45rem", marginTop: "0.45rem", marginBottom: "0.6rem" }}>
              Ruang Khusus Lead Developer
            </h1>
            <p style={{ fontSize: "0.92rem", marginBottom: "1.5rem" }}>
              Halaman diagnostik kurikulum dan telemetri platform hanya dapat diakses oleh akun
              dengan hak akses <code>ADMIN</code>.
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

  // 2. Database Inventory & Platform Telemetry
  const [
    totalUsers,
    totalEnrollments,
    completedEnrollments,
    dbCoursesCount,
    dbModulesCount,
    dbLessonsCount,
    dbExercisesCount,
    dbTestsCount,
    totalSubmissions,
    passedSubmissions,
    exercisesWithStats,
  ] = await Promise.all([
    db.user.count(),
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
        _count: { select: { tests: true, submissions: true } },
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
        submissions: {
          select: {
            passed: true,
            score: true,
            hintsUsed: true,
          },
        },
      },
    }),
  ]);

  const globalPassRate =
    totalSubmissions > 0 ? Math.round((passedSubmissions / totalSubmissions) * 100) : 0;

  const syncRows = [
    { label: "Kursus (Courses)", fs: fsCourses.length, db: dbCoursesCount },
    { label: "Modul (Modules)", fs: fsModules, db: dbModulesCount },
    { label: "Pelajaran (Lessons)", fs: fsLessons, db: dbLessonsCount },
    { label: "Latihan (Exercises)", fs: fsExercises, db: dbExercisesCount },
    { label: "Kasus Uji (Tests)", fs: fsTests, db: dbTestsCount },
  ];
  const isAllSynced = syncRows.every((r) => r.fs === r.db);

  return (
    <div className="blueprint-surface" style={{ padding: "3rem 0 5rem" }}>
      <div className="container">
        {/* ── ADMIN HEADER ─────────────────────────────────────────── */}
        <div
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
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <span className="studio-eyebrow">KONSOL DIAGNOSTIK // ORANG 1 (LEAD)</span>
              <Badge variant="purple">RBAC: ADMIN</Badge>
            </div>
            <h1 style={{ marginTop: "0.45rem", marginBottom: "0.25rem" }}>
              Inspeksi Kurikulum &amp; <span className="editorial-serif">Telemetri</span>
            </h1>
            <p style={{ fontSize: "0.95rem" }}>
              Audit keselarasan berkas <code>content/courses/</code> terhadap PostgreSQL serta
              evaluasi tingkat kelulusan latihan.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <Link href="/dashboard" className="btn btn-secondary btn-sm">
              Dashboard Pelajar
            </Link>
            <Link href="/playground" className="btn btn-primary btn-sm">
              Buka Lab Playground →
            </Link>
          </div>
        </div>

        {/* ── PLATFORM KPI GRID ────────────────────────────────────── */}
        <div className="dashboard-stats-grid">
          {[
            {
              code: "ADMIN // 01",
              label: "Akun Terdaftar",
              value: String(totalUsers).padStart(2, "0"),
              icon: <IconShieldLock size={16} />,
            },
            {
              code: "ADMIN // 02",
              label: "Pendaftaran Kursus",
              value: String(totalEnrollments).padStart(2, "0"),
              icon: <IconBookBlueprint size={16} />,
            },
            {
              code: "ADMIN // 03",
              label: "Sertifikat Terbit",
              value: String(completedEnrollments).padStart(2, "0"),
              icon: <IconAward size={16} />,
            },
            {
              code: "ADMIN // 04",
              label: `Submission (${globalPassRate}% Lulus)`,
              value: String(totalSubmissions).padStart(2, "0"),
              icon: <IconTerminal size={16} />,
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

        {/* ── FILESYSTEM VS POSTGRESQL SYNC AUDIT ──────────────────── */}
        <section className="card" style={{ padding: "1.5rem", marginBottom: "2.5rem" }}>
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
              <span className="studio-eyebrow">INTEGRITAS PIPELINE KONTEN</span>
              <h2 style={{ fontSize: "1.15rem", marginTop: "0.25rem" }}>
                Sinkronisasi <code>content/courses/</code> vs PostgreSQL ({fsQuizQuestions} Soal Kuis &amp; {fsReferences} Referensi MDN)
              </h2>
            </div>
            <Badge variant={isAllSynced ? "success" : "warning"}>
              {isAllSynced ? "SINKRON 100%" : "PERLU NPM RUN DB:SEED"}
            </Badge>
          </div>

          <div className="admin-sync-grid">
            {syncRows.map((row) => {
              const matched = row.fs === row.db;
              return (
                <div key={row.label} className="admin-sync-cell">
                  <span className="admin-sync-label">{row.label}</span>
                  <div className="admin-sync-numbers">
                    <span>FS: {row.fs}</span>
                    <span>·</span>
                    <strong style={{ color: matched ? "var(--color-jade)" : "var(--color-amber)" }}>
                      DB: {row.db}
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── EXERCISE DIAGNOSTICS LEDGER ──────────────────────────── */}
        <section>
          <div style={{ marginBottom: "1.1rem" }}>
            <span className="studio-eyebrow">DIAGNOSTIK GRADER SERVER</span>
            <h2 style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
              Kinerja &amp; Tingkat Kelulusan per Latihan ({exercisesWithStats.length})
            </h2>
          </div>

          <div className="card" style={{ padding: 0, overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Latihan &amp; Jalur</th>
                  <th>Mode</th>
                  <th>Tes</th>
                  <th>Submission</th>
                  <th>Rasio Lulus</th>
                  <th>Rata2 Hints</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {exercisesWithStats.map((ex) => {
                  const attempts = ex.submissions.length;
                  const passedCount = ex.submissions.filter((s) => s.passed).length;
                  const passPct = attempts > 0 ? Math.round((passedCount / attempts) * 100) : null;
                  const avgHints =
                    attempts > 0
                      ? (
                          ex.submissions.reduce((acc, s) => acc + s.hintsUsed, 0) / attempts
                        ).toFixed(1)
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
                          Uji →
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
  );
}
