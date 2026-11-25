import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  SubmissionsLedger,
  type SubmissionArchiveItem,
} from "@/components/dashboard/SubmissionsLedger";
import { DashboardSideNav } from "@/components/dashboard/DashboardSideNav";
import {
  IconBookBlueprint,
  IconCheckCircle,
  IconCompass,
  IconTerminal,
} from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Arsip Riwayat Submission",
  description:
    "Inspeksi seluruh riwayat pengiriman kode, skor verifikasi server, dan cuplikan solusi latihan di Studio JCHRIMBA.",
};

function formatArchiveDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16);
  }
}

export default async function SubmissionsArchivePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const rawSubmissions = await db.exerciseSubmission.findMany({
    where: { userId },
    orderBy: { submittedAt: "desc" },
    take: 100,
    select: {
      id: true,
      exerciseId: true,
      score: true,
      passed: true,
      testsPassed: true,
      testsTotal: true,
      hintsUsed: true,
      codeHtml: true,
      codeCss: true,
      codeJs: true,
      submittedAt: true,
      exercise: {
        select: {
          title: true,
          type: true,
          lesson: {
            select: {
              slug: true,
              title: true,
              module: {
                select: {
                  course: {
                    select: {
                      slug: true,
                      title: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const archiveItems: SubmissionArchiveItem[] = rawSubmissions.map((sub) => ({
    id: sub.id,
    exerciseId: sub.exerciseId,
    exerciseTitle: sub.exercise.title,
    exerciseType: sub.exercise.type,
    lessonSlug: sub.exercise.lesson.slug,
    lessonTitle: sub.exercise.lesson.title,
    courseSlug: sub.exercise.lesson.module.course.slug,
    courseTitle: sub.exercise.lesson.module.course.title,
    score: sub.score,
    passed: sub.passed,
    testsPassed: sub.testsPassed,
    testsTotal: sub.testsTotal,
    hintsUsed: sub.hintsUsed,
    codeHtml: sub.codeHtml ?? "",
    codeCss: sub.codeCss ?? "",
    codeJs: sub.codeJs ?? "",
    submittedAtFormatted: formatArchiveDate(sub.submittedAt),
  }));

  const totalCount = archiveItems.length;
  const passedCount = archiveItems.filter((i) => i.passed).length;
  const avgScore =
    totalCount > 0
      ? Math.round(archiveItems.reduce((acc, i) => acc + i.score, 0) / totalCount)
      : 0;
  const passRate = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  return (
    <>
      <Navbar />
      <main style={{ padding: "2rem 0 5rem" }} className="blueprint-surface">
        <div className="container">
          <div className="with-side-nav">
            <DashboardSideNav />

            <div style={{ minWidth: 0 }}>
              <nav
            style={{
              marginBottom: "1.25rem",
              fontFamily: "var(--font-mono)",
              fontSize: "0.74rem",
              color: "var(--color-text-muted)",
            }}
          >
            <Link href="/dashboard" style={{ color: "var(--color-text-muted)" }}>
              DASHBOARD
            </Link>
            {" / "}
            <span style={{ color: "var(--color-accent)" }}>RIWAYAT JAWABAN</span>
          </nav>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "1.25rem",
              flexWrap: "wrap",
              marginBottom: "2rem",
              paddingBottom: "1.5rem",
              borderBottom: "1px solid var(--color-surface-800)",
            }}
          >
            <div>
              <span className="studio-eyebrow">RIWAYAT PRIBADI</span>
              <h1 style={{ marginTop: "0.35rem", marginBottom: "0.25rem" }}>
                Riwayat <span className="editorial-serif">Jawaban Latihan</span>
              </h1>
              <p style={{ fontSize: "0.95rem" }}>
                Tinjau nilai latihan, saring berdasarkan jalur belajar, dan lihat kembali kode
                yang pernah Anda kirimkan.
              </p>
            </div>

            <Link href="/dashboard" className="btn btn-secondary btn-md">
              ← Kembali ke Dashboard
            </Link>
          </div>

          <div className="dashboard-stats-grid">
            {[
              {
                code: "RINGKASAN 01",
                label: "Total Kiriman",
                value: String(totalCount).padStart(2, "0"),
                icon: <IconTerminal size={16} />,
              },
              {
                code: "RINGKASAN 02",
                label: "Kiriman Lulus",
                value: String(passedCount).padStart(2, "0"),
                icon: <IconCheckCircle size={16} />,
              },
              {
                code: "RINGKASAN 03",
                label: "Rata-Rata Skor",
                value: `${avgScore}%`,
                icon: <IconCompass size={16} />,
              },
              {
                code: "RINGKASAN 04",
                label: "Rasio Kelulusan",
                value: `${passRate}%`,
                icon: <IconBookBlueprint size={16} />,
              },
            ].map((stat) => (
              <div key={stat.label} className="dashboard-stat-card">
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

          <SubmissionsLedger submissions={archiveItems} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
