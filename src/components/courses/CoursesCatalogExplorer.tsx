"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  CourseTechGlyph,
  IconAward,
  IconCheckCircle,
  IconPlay,
  IconSearch,
  IconTerminal,
} from "@/components/ui/Icons";

export interface CatalogLessonItem {
  id: string;
  slug: string;
  title: string;
  objective: string;
  order: number;
  exerciseCount: number;
  completed?: boolean;
}

export interface CatalogModuleItem {
  id: string;
  slug: string;
  title: string;
  order: number;
  lessons: CatalogLessonItem[];
}

export interface CatalogCourseItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  order: number;
  moduleCount: number;
  lessonCount: number;
  exerciseCount: number;
  completedLessonCount: number;
  certificateId: string | null;
  nextLessonSlug: string | null;
  nextLessonTitle: string | null;
  isLocked?: boolean;
  prerequisites?: Array<{
    slug: string;
    title: string;
    completed: boolean;
  }>;
  modules: CatalogModuleItem[];
}

interface CoursesCatalogExplorerProps {
  courses: CatalogCourseItem[];
  isAuthenticated: boolean;
}

type LevelFilter = "ALL" | "BEGINNER" | "INTERMEDIATE";
type TechFilter = "ALL" | "html-dasar" | "css-dasar" | "javascript-dasar" | "git-dan-github-dasar" | "keamanan-web-dan-http" | "sql-dan-postgresql-dasar" | "typescript-dan-react-dasar" | "python-dan-algoritma-dasar" | "proyek-akhir-web";

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: "Pemula",
  INTERMEDIATE: "Menengah",
  ADVANCED: "Lanjut",
};

const TECH_FILTERS: { id: TechFilter; label: string }[] = [
  { id: "ALL", label: "Semua Topik" },
  { id: "html-dasar", label: "HTML Dasar" },
  { id: "css-dasar", label: "CSS & Tata Letak" },
  { id: "javascript-dasar", label: "JavaScript Dasar" },
  { id: "git-dan-github-dasar", label: "Git & GitHub" },
  { id: "keamanan-web-dan-http", label: "HTTP & Keamanan Web" },
  { id: "sql-dan-postgresql-dasar", label: "SQL & PostgreSQL" },
  { id: "typescript-dan-react-dasar", label: "TypeScript & React" },
  { id: "python-dan-algoritma-dasar", label: "Python & Algoritma" },
  { id: "proyek-akhir-web", label: "Proyek Akhir Web" },
];

export function CoursesCatalogExplorer({
  courses,
  isAuthenticated,
}: CoursesCatalogExplorerProps) {
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("ALL");
  const [techFilter, setTechFilter] = useState<TechFilter>("ALL");
  const [expandedSlugs, setExpandedSlugs] = useState<Record<string, boolean>>({});

  const normalizedQuery = query.trim().toLowerCase();

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      if (levelFilter !== "ALL" && course.level !== levelFilter) {
        return false;
      }
      if (techFilter !== "ALL" && course.slug !== techFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }

      const inCourseHeader =
        course.title.toLowerCase().includes(normalizedQuery) ||
        course.description.toLowerCase().includes(normalizedQuery) ||
        course.slug.toLowerCase().includes(normalizedQuery);

      if (inCourseHeader) return true;

      return course.modules.some(
        (mod) =>
          mod.title.toLowerCase().includes(normalizedQuery) ||
          mod.lessons.some(
            (les) =>
              les.title.toLowerCase().includes(normalizedQuery) ||
              les.objective.toLowerCase().includes(normalizedQuery)
          )
      );
    });
  }, [courses, levelFilter, techFilter, normalizedQuery]);

  function toggleSyllabus(slug: string) {
    setExpandedSlugs((prev) => ({ ...prev, [slug]: !prev[slug] }));
  }

  return (
    <div>
      {/* ── FILTER & SEARCH BAR ──────────────────────────────────── */}
      <div
        className="card"
        style={{
          padding: "1.15rem 1.35rem",
          marginBottom: "1.75rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.95rem",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "0.85rem",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              position: "relative",
              flex: "1 1 280px",
              display: "flex",
              alignItems: "center",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: "0.85rem",
                color: "var(--color-text-muted)",
                display: "inline-flex",
                pointerEvents: "none",
              }}
            >
              <IconSearch size={15} />
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari topik, modul, atau materi (mis. Flexbox, Tabel, DOM, Todo)..."
              aria-label="Cari topik atau materi di katalog kursus"
              className="form-input"
              style={{
                paddingLeft: "2.4rem",
                width: "100%",
                fontSize: "0.88rem",
              }}
            />
          </div>

          <div
            role="group"
            aria-label="Filter tingkat kesulitan"
            style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}
          >
            {(
              [
                { id: "ALL", label: "Semua Level" },
                { id: "BEGINNER", label: "Pemula" },
                { id: "INTERMEDIATE", label: "Menengah" },
              ] as const
            ).map((lv) => (
              <button
                key={lv.id}
                type="button"
                onClick={() => setLevelFilter(lv.id)}
                aria-pressed={levelFilter === lv.id}
                className={`sandbox-action-btn${levelFilter === lv.id ? " active" : ""}`}
                style={{ padding: "0.42rem 0.75rem", fontSize: "0.76rem" }}
              >
                {lv.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            flexWrap: "wrap",
            paddingTop: "0.75rem",
            borderTop: "1px solid var(--color-surface-800)",
          }}
        >
          <div
            role="group"
            aria-label="Filter topik materi"
            style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}
          >
            {TECH_FILTERS.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTechFilter(tf.id)}
                aria-pressed={techFilter === tf.id}
                className={`sandbox-action-btn${techFilter === tf.id ? " active" : ""}`}
                style={{ padding: "0.35rem 0.7rem", fontSize: "0.74rem" }}
              >
                {tf.id !== "ALL" && <CourseTechGlyph slug={tf.id} size={13} colored />}
                <span>{tf.label}</span>
              </button>
            ))}
          </div>

          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.72rem",
              color: "var(--color-text-muted)",
            }}
          >
            MENAMPILKAN {filteredCourses.length} DARI {courses.length} JALUR STUDI
          </span>
        </div>
      </div>

      {/* ── COURSE CARDS GRID ────────────────────────────────────── */}
      {filteredCourses.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "3rem 1.75rem" }}>
          <p style={{ color: "var(--color-text-secondary)", marginBottom: "0.85rem" }}>
            Tidak ada kursus atau materi yang cocok dengan kata kunci{" "}
            <strong>&ldquo;{query}&rdquo;</strong>.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuery("");
              setLevelFilter("ALL");
              setTechFilter("ALL");
            }}
          >
            Reset Filter Pencarian
          </button>
        </div>
      ) : (
        <div className="courses-grid">
          {filteredCourses.map((course) => {
            const pct =
              course.lessonCount > 0
                ? Math.round((course.completedLessonCount / course.lessonCount) * 100)
                : 0;
            const isCompleted =
              course.lessonCount > 0 && course.completedLessonCount >= course.lessonCount;
            const isSyllabusOpen = Boolean(expandedSlugs[course.slug]) || normalizedQuery.length > 0;

            const matchingLessons = normalizedQuery
              ? course.modules.flatMap((mod) =>
                  mod.lessons
                    .filter(
                      (les) =>
                        les.title.toLowerCase().includes(normalizedQuery) ||
                        les.objective.toLowerCase().includes(normalizedQuery) ||
                        mod.title.toLowerCase().includes(normalizedQuery)
                    )
                    .map((les) => ({ ...les, moduleTitle: mod.title }))
                )
              : [];

            return (
              <article
                key={course.id}
                className="course-card animate-fade-in"
                style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}
              >
                <div className="course-card-head">
                  <span className="track-index">
                    {`JALUR 0${course.order} · ${course.title.toUpperCase()}`}
                  </span>
                  <div className="course-card-glyph">
                    <CourseTechGlyph slug={course.slug} size={20} colored />
                  </div>
                </div>

                <div>
                  <Link
                    href={`/courses/${course.slug}`}
                    style={{ textDecoration: "none", color: "inherit" }}
                  >
                    <h2 className="course-card-title">{course.title}</h2>
                  </Link>
                  <p className="course-card-desc" style={{ marginTop: "0.35rem" }}>
                    {course.description}
                  </p>
                </div>

                <div className="course-card-meta">
                  <Badge variant={course.level === "INTERMEDIATE" ? "warning" : "purple"}>
                    {LEVEL_LABELS[course.level] ?? course.level}
                  </Badge>
                  {course.isLocked && (
                    <span
                      style={{
                        padding: "0.15rem 0.45rem",
                        borderRadius: "4px",
                        background: "rgba(245, 158, 11, 0.15)",
                        border: "1px solid rgba(245, 158, 11, 0.4)",
                        color: "#fbbf24",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.25rem",
                      }}
                    >
                      🔒 TERKUNCI
                    </span>
                  )}
                  <span>·</span>
                  <span>{course.moduleCount} MODUL</span>
                  <span>·</span>
                  <span>{course.lessonCount} PELAJARAN</span>
                  <span>·</span>
                  <span>{course.exerciseCount} LATIHAN</span>
                </div>

                {/* Prerequisite requirements callout for locked courses */}
                {course.isLocked && course.prerequisites && course.prerequisites.length > 0 && (
                  <div
                    style={{
                      padding: "0.75rem 0.85rem",
                      borderRadius: "6px",
                      background: "rgba(245, 158, 11, 0.08)",
                      border: "1px solid rgba(245, 158, 11, 0.3)",
                      fontSize: "0.76rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        fontWeight: 700,
                        color: "#fbbf24",
                        marginBottom: "0.3rem",
                      }}
                    >
                      <span>🔒 Syarat Membuka Proyek Akhir</span>
                    </div>
                    <p
                      style={{
                        margin: "0 0 0.5rem",
                        color: "var(--color-text-secondary)",
                        fontSize: "0.72rem",
                        lineHeight: 1.4,
                      }}
                    >
                      Selesaikan seluruh materi di kursus HTML, CSS, dan JavaScript berikut terlebih dahulu:
                    </p>
                    <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                      {course.prerequisites.map((req) => (
                        <span
                          key={req.slug}
                          style={{
                            padding: "0.2rem 0.5rem",
                            borderRadius: "4px",
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.68rem",
                            background: req.completed
                              ? "rgba(16, 185, 129, 0.16)"
                              : "rgba(15, 23, 42, 0.6)",
                            border: `1px solid ${
                              req.completed ? "var(--color-jade)" : "var(--color-surface-700)"
                            }`,
                            color: req.completed ? "var(--color-jade)" : "var(--color-text-muted)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                          }}
                        >
                          <span>{req.completed ? "✓" : "○"}</span>
                          <span>{req.title}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Progress telemetry when user has started this track */}
                {isAuthenticated && course.completedLessonCount > 0 && (
                  <div
                    style={{
                      padding: "0.7rem 0.85rem",
                      borderRadius: "6px",
                      background: "var(--color-surface-950)",
                      border: "1px solid var(--color-surface-800)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.7rem",
                        marginBottom: "0.4rem",
                      }}
                    >
                      <span
                        style={{
                          color: isCompleted ? "var(--color-jade)" : "var(--color-text-secondary)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                        }}
                      >
                        <IconCheckCircle size={13} />
                        <span>
                          {isCompleted ? "KURIKULUM TUNTAS" : "PROGRES STUDI AKTIF"}
                        </span>
                      </span>
                      <strong>
                        {course.completedLessonCount}/{course.lessonCount} ({pct}%)
                      </strong>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                )}

                {/* Expandable Syllabus & Search Matches */}
                { isSyllabusOpen && (
                  <div
                    style={{
                      padding: "0.75rem 0.9rem",
                      borderRadius: "6px",
                      background: "var(--color-surface-950)",
                      border: "1px solid var(--color-surface-800)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.55rem",
                    }}
                  >
                    {normalizedQuery && matchingLessons.length > 0 ? (
                      <>
                        <div
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.68rem",
                            color: "var(--color-accent)",
                          }}
                        >
                          MATERI YANG COCOK ({matchingLessons.length})
                        </div>
                        {matchingLessons.map((les) => (
                          <Link
                            key={les.id}
                            href={
                              course.isLocked
                                ? `/courses/${course.slug}`
                                : `/learn/${course.slug}/${les.slug}`
                            }
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "0.5rem",
                              fontSize: "0.82rem",
                              color: "var(--color-text-primary)",
                              textDecoration: "none",
                              padding: "0.3rem 0",
                              borderBottom: "1px dashed var(--color-surface-800)",
                            }}
                          >
                            <span>
                              <strong>{les.title}</strong>{" "}
                              <span style={{ color: "var(--color-text-muted)", fontSize: "0.75rem" }}>
                                ({les.moduleTitle})
                              </span>
                            </span>
                            <span
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.7rem",
                                color: course.isLocked ? "#fbbf24" : "var(--color-accent)",
                              }}
                            >
                              {course.isLocked ? "🔒 TERKUNCI" : "BUKA →"}
                            </span>
                          </Link>
                        ))}
                      </>
                    ) : (
                      course.modules.map((mod, mIdx) => (
                        <div
                          key={mod.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "0.6rem",
                            fontSize: "0.8rem",
                          }}
                        >
                          <span
                            style={{
                              color: "var(--color-text-secondary)",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.4rem",
                            }}
                          >
                            <CourseTechGlyph slug={course.slug} size={13} colored />
                            <strong
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.7rem",
                                color: "var(--color-accent)",
                              }}
                            >
                              BAB 0{mIdx + 1}
                            </strong>
                            <span>{mod.title}</span>
                          </span>
                          <span
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.68rem",
                              color: "var(--color-text-muted)",
                              flexShrink: 0,
                            }}
                          >
                            {mod.lessons.length} materi
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Card Footer Actions */}
                <div
                  style={{
                    marginTop: "auto",
                    paddingTop: "0.75rem",
                    borderTop: "1px solid var(--color-surface-800)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.6rem",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleSyllabus(course.slug)}
                    aria-expanded={isSyllabusOpen}
                    className="sandbox-action-btn"
                    style={{ fontSize: "0.73rem", padding: "0.35rem 0.65rem" }}
                  >
                    <IconTerminal size={12} />
                    <span>{isSyllabusOpen ? "Tutup Silabus" : "Intip Silabus"}</span>
                  </button>

                  <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                    {course.isLocked ? (
                      <Link
                        href={`/courses/${course.slug}`}
                        className="btn btn-secondary btn-sm"
                        style={{
                          borderColor: "rgba(245, 158, 11, 0.45)",
                          color: "#fbbf24",
                        }}
                      >
                        <span>🔒 Lihat Prasyarat →</span>
                      </Link>
                    ) : isCompleted && course.certificateId ? (
                      <Link
                        href={`/certificates/${course.certificateId}`}
                        className="btn btn-secondary btn-sm"
                      >
                        <IconAward size={13} />
                        <span>Sertifikat</span>
                      </Link>
                    ) : null}

                    {!course.isLocked &&
                    isAuthenticated &&
                    course.completedLessonCount > 0 &&
                    !isCompleted &&
                    course.nextLessonSlug ? (
                      <Link
                        href={`/learn/${course.slug}/${course.nextLessonSlug}`}
                        className="btn btn-primary btn-sm"
                      >
                        <IconPlay size={12} />
                        <span>Lanjutkan →</span>
                      </Link>
                    ) : !course.isLocked ? (
                      <Link href={`/courses/${course.slug}`} className="btn btn-primary btn-sm">
                        <span>Buka Silabus →</span>
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

