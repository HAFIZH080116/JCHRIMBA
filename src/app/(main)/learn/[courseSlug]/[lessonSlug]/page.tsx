import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { MarkLessonDone } from "@/components/lesson/MarkLessonDone";
import { LessonPlayground } from "@/components/lesson/LessonPlayground";
import { LessonAiVideoPlayer } from "@/components/lesson/LessonAiVideoPlayer";
import { LessonNotebook } from "@/components/lesson/LessonNotebook";
import { LessonMarkdownContent } from "@/components/lesson/LessonMarkdownContent";
import { ConceptQuiz } from "@/components/lesson/ConceptQuiz";
import { AiMentorChat } from "@/components/lesson/AiMentorChat";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { CourseTechGlyph, IconCheckCircle, IconExternal } from "@/components/ui/Icons";
import { getLessonContentBySlug } from "@/lib/content-loader";
import { renderMarkdown } from "@/lib/markdown";
import { checkCoursePrerequisites } from "@/lib/course-prerequisites";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildLessonJsonLd,
  serializeJsonLd,
} from "@/lib/seo";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}

const getPublishedLessonBySlug = cache(async (lessonSlug: string) => {
  return db.lesson.findUnique({
    where: { slug: lessonSlug, published: true },
    include: {
      module: {
        include: {
          course: { select: { slug: true, title: true } },
          lessons: {
            where: { published: true },
            orderBy: { order: "asc" },
            select: { id: true, slug: true, title: true, order: true },
          },
        },
      },
      exercises: {
        select: { id: true, slug: true, title: true, type: true },
        orderBy: { order: "asc" },
        take: 1,
      },
    },
  });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseSlug, lessonSlug } = await params;
  const lesson = await getPublishedLessonBySlug(lessonSlug);
  if (!lesson || lesson.module.course.slug !== courseSlug) {
    return { title: "Pelajaran Tidak Ditemukan" };
  }
  const canonical = buildCanonicalUrl(`/learn/${courseSlug}/${lessonSlug}`);
  return {
    title: lesson.title,
    description: lesson.objective,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      title: `${lesson.title} | JCHRIMBA`,
      description: lesson.objective,
      type: "article",
    },
  };
}

export default async function LessonPage({ params }: Props) {
  const { courseSlug, lessonSlug } = await params;

  const lesson = await getPublishedLessonBySlug(lessonSlug);

  if (!lesson || lesson.module.course.slug !== courseSlug) notFound();

  const { module: mod } = lesson;

  // Fetch all modules in course so Prev/Next works seamlessly across module boundaries too
  const allModules = await db.module.findMany({
    where: { courseId: mod.courseId },
    orderBy: { order: "asc" },
    include: {
      lessons: {
        where: { published: true },
        orderBy: { order: "asc" },
        select: { id: true, slug: true, title: true },
      },
    },
  });

  const flatLessons = allModules.flatMap((m) => m.lessons);
  const currentIdx = flatLessons.findIndex((l) => l.slug === lessonSlug);
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < flatLessons.length - 1
      ? flatLessons[currentIdx + 1]
      : null;

  const renderedContent = renderMarkdown(lesson.content);
  const fsLessonContent = getLessonContentBySlug(lesson.slug);
  const effectiveCodeExample = fsLessonContent?.codeExample ?? lesson.codeExample;
  const effectiveYoutubeId = fsLessonContent?.youtubeId ?? lesson.youtubeId;
  const safeReferences = (fsLessonContent?.references ?? []).filter(
    (ref) => typeof ref.url === "string" && ref.url.startsWith("https://")
  );
  const quizQuestions = fsLessonContent?.quiz ?? [];

  const session = await auth();

  // Enforce prerequisite locking (e.g. Proyek Akhir requires HTML, CSS, JS 100% completed)
  const lockStatus = await checkCoursePrerequisites(session?.user?.id ?? null, courseSlug);

  if (lockStatus.isLocked) {
    return (
      <div className="container" style={{ padding: "3rem 1.5rem", maxWidth: "800px", margin: "0 auto" }}>
        <div
          className="card"
          style={{
            padding: "2.5rem 2rem",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            background:
              "linear-gradient(180deg, rgba(245, 158, 11, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              background: "rgba(245, 158, 11, 0.15)",
              border: "1px solid rgba(245, 158, 11, 0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.75rem",
              margin: "0 auto 1.25rem",
            }}
          >
            🔒
          </div>

          <span className="studio-eyebrow" style={{ color: "#fbbf24" }}>
            AKSES PROYEK AKHIR TERKUNCI
          </span>
          <h1 style={{ fontSize: "1.65rem", marginTop: "0.4rem", marginBottom: "0.75rem" }}>
            Selesaikan 3 Kursus Fondasi Terlebih Dahulu
          </h1>
          <p
            style={{
              color: "var(--color-text-secondary)",
              maxWidth: "540px",
              margin: "0 auto 1.75rem",
              fontSize: "0.95rem",
              lineHeight: 1.6,
            }}
          >
            Materi <strong>{lesson.title}</strong> merupakan bagian dari Proyek Akhir.
            Untuk memahami dan mengerjakannya secara optimal, kamu harus menyelesaikan seluruh materi
            pada kursus HTML Dasar, CSS Dasar, dan JavaScript Dasar.
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem",
              maxWidth: "460px",
              margin: "0 auto 2rem",
              textAlign: "left",
            }}
          >
            {lockStatus.prerequisites.map((p) => (
              <div
                key={p.slug}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.75rem 1rem",
                  borderRadius: "6px",
                  background: "var(--color-surface-950)",
                  border: `1px solid ${
                    p.completed ? "rgba(16, 185, 129, 0.4)" : "var(--color-surface-800)"
                  }`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span
                    style={{
                      color: p.completed ? "var(--color-jade)" : "#fbbf24",
                      fontFamily: "var(--font-mono)",
                      fontWeight: 700,
                    }}
                  >
                    {p.completed ? "✓" : "○"}
                  </span>
                  <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>{p.title}</span>
                </div>
                {p.completed ? (
                  <Badge variant="success">SELESAI</Badge>
                ) : (
                  <Link href={`/courses/${p.slug}`} className="btn btn-secondary btn-sm">
                    Buka Kursus →
                  </Link>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/courses" className="btn btn-primary btn-md">
              ← Kembali ke Katalog Kursus
            </Link>
            <Link href={`/courses/${courseSlug}`} className="btn btn-secondary btn-md">
              Lihat Silabus Proyek
            </Link>
          </div>
        </div>
      </div>
    );
  }

  let isLessonCompleted = false;
  let isExercisePassed = false;
  const completedLessonIds = new Set<string>();
  const primaryExercise = lesson.exercises[0] ?? null;

  if (session?.user?.id) {
    const [allProgress, passedSubmission] = await Promise.all([
      db.lessonProgress.findMany({
        where: {
          userId: session.user.id,
          completed: true,
          lesson: { module: { courseId: mod.courseId } },
        },
        select: { lessonId: true },
      }),
      primaryExercise
        ? db.exerciseSubmission.findFirst({
            where: {
              userId: session.user.id,
              exerciseId: primaryExercise.id,
              passed: true,
            },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);
    allProgress.forEach((p) => completedLessonIds.add(p.lessonId));
    isLessonCompleted = completedLessonIds.has(lesson.id);
    isExercisePassed = Boolean(passedSubmission);
  }

  const courseTotalLessons = flatLessons.length;
  const courseDoneCount = flatLessons.filter((l) => completedLessonIds.has(l.id)).length;
  const coursePct =
    courseTotalLessons > 0 ? Math.round((courseDoneCount / courseTotalLessons) * 100) : 0;
  const wordCount = lesson.content.trim().split(/\s+/).length;
  const estimatedMinutes = Math.max(5, Math.ceil(wordCount / 90) + 4);

  const lessonJsonLd = buildLessonJsonLd({
    courseSlug,
    courseTitle: mod.course.title,
    slug: lesson.slug,
    title: lesson.title,
    objective: lesson.objective,
    estimatedMinutes,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Kurikulum", path: "/courses" },
    { name: mod.course.title, path: `/courses/${courseSlug}` },
    { name: lesson.title, path: `/learn/${courseSlug}/${lesson.slug}` },
  ]);

  return (
    <div className="lesson-layout">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(lessonJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      {/* ── SIDEBAR SILABUS ─────────────────────────────────────── */}
      <aside className="lesson-sidebar" aria-label="Navigasi pelajaran">
        <div style={{ padding: "0 0.75rem 0.9rem", borderBottom: "1px solid var(--color-surface-800)", marginBottom: "0.65rem" }}>
          <Link
            href={`/courses/${courseSlug}`}
            className="lesson-sidebar-title"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              textDecoration: "none",
              padding: 0,
              marginBottom: "0.45rem",
              borderBottom: "none",
            }}
          >
            <CourseTechGlyph slug={courseSlug} size={15} colored />
            <span>{mod.course.title}</span>
          </Link>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              color: "var(--color-text-muted)",
              marginBottom: "0.35rem",
            }}
          >
            <span>PROGRES JALUR</span>
            <strong style={{ color: coursePct === 100 ? "var(--color-jade)" : "var(--color-text-primary)" }}>
              {courseDoneCount}/{courseTotalLessons} ({coursePct}%)
            </strong>
          </div>
          <ProgressBar value={coursePct} />
        </div>
        {allModules.map((m) => (
          <div key={m.id}>
            <div
              className="lesson-module-heading"
              style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
            >
              <CourseTechGlyph slug={courseSlug} size={12} colored />
              <span>{m.title}</span>
            </div>
            {m.lessons.map((l) => {
              const isDone = completedLessonIds.has(l.id);
              const isActive = l.slug === lessonSlug;
              return (
                <Link
                  key={l.slug}
                  href={`/learn/${courseSlug}/${l.slug}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`lesson-nav-item${isActive ? " active" : ""}${isDone ? " done" : ""}`}
                >
                  <span
                    style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "3px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.625rem",
                      flexShrink: 0,
                      background: isDone
                        ? "rgba(16, 185, 129, 0.2)"
                        : isActive
                        ? "var(--color-accent)"
                        : "var(--color-surface-800)",
                      border: isDone
                        ? "1px solid rgba(16, 185, 129, 0.45)"
                        : "1px solid var(--color-surface-700)",
                      color: isDone ? "#34d399" : "#ffffff",
                      fontWeight: 700,
                    }}
                    aria-label={isDone ? "Selesai" : isActive ? "Sedang dibaca" : ""}
                  >
                    {isDone ? "✓" : isActive ? "•" : <CourseTechGlyph slug={courseSlug} size={11} colored />}
                  </span>
                  <span style={{ flex: 1 }}>{l.title}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </aside>

      {/* ── ARTIKEL & LABORATORIUM KODE ─────────────────────────── */}
      <article className="lesson-main">
        <nav
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.74rem",
            color: "var(--color-text-muted)",
            marginBottom: "1.25rem",
          }}
        >
          <Link href="/courses" style={{ color: "var(--color-text-muted)" }}>
            KURIKULUM
          </Link>
          {" / "}
          <Link
            href={`/courses/${courseSlug}`}
            style={{ color: "var(--color-text-muted)" }}
          >
            {mod.course.title.toUpperCase()}
          </Link>
          {" / "}
          <span style={{ color: "var(--color-accent)" }}>
            MATERI {String(currentIdx + 1).padStart(2, "0")}
          </span>
        </nav>

        <h1 className="lesson-title">{lesson.title}</h1>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            flexWrap: "wrap",
            marginBottom: "1.15rem",
          }}
        >
          <Badge variant="muted">{`~${estimatedMinutes} MENIT STUDI & LAB`}</Badge>
          {effectiveYoutubeId ? (
            <Badge variant="cyan">VIDEO YOUTUBE WPU</Badge>
          ) : (
            <Badge variant="cyan">VIDEO AI STUDIO</Badge>
          )}
          {quizQuestions.length > 0 && (
            <Badge variant="purple">{`${quizQuestions.length} KUIS KONSEP`}</Badge>
          )}
          {primaryExercise && (
            <Badge variant={isExercisePassed ? "success" : "muted"}>
              {isExercisePassed
                ? `LATIHAN ${primaryExercise.type} LULUS ✓`
                : `TANTANGAN ${primaryExercise.type}`}
            </Badge>
          )}
          {isLessonCompleted && <Badge variant="success">MATERI SELESAI ✓</Badge>}
        </div>

        <div className="lesson-objective">
          <span
            style={{
              display: "block",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "var(--color-accent)",
              marginBottom: "0.25rem",
            }}
          >
            TUJUAN BELAJAR
          </span>
          {lesson.objective}
        </div>

        {/* AI Studio Video Synthesis + Optional YouTube nocookie Dual Player */}
        <LessonAiVideoPlayer
          key={`video-${lesson.slug}`}
          lessonSlug={lesson.slug}
          lessonTitle={lesson.title}
          objective={lesson.objective}
          markdownContent={lesson.content}
          codeExample={effectiveCodeExample}
          courseSlug={courseSlug}
          courseTitle={mod.course.title}
          moduleTitle={mod.title}
          lessonIndex={currentIdx >= 0 ? currentIdx : 0}
          youtubeId={effectiveYoutubeId}
          quizQuestion={quizQuestions[0] ?? null}
          nextLessonHref={nextLesson ? `/learn/${courseSlug}/${nextLesson.slug}` : null}
          nextLessonTitle={nextLesson?.title ?? null}
          exerciseHref={primaryExercise ? `/exercise/${primaryExercise.id}` : null}
        />

        {/* Trusted Markdown Lesson Content with Copy Code & Try in Playground */}
        <LessonMarkdownContent html={renderedContent} lessonTitle={lesson.title} />

        {/* Interactive Code Playground */}
        {effectiveCodeExample && (
          <LessonPlayground
            key={`playground-${lesson.slug}`}
            codeExample={effectiveCodeExample}
            courseSlug={courseSlug}
            lessonTitle={lesson.title}
          />
        )}

        {/* Official MDN / W3C References */}
        {safeReferences.length > 0 && (
          <section className="lesson-references" aria-label="Bahan bacaan tambahan">
            <span className="studio-eyebrow">BAHAN BACAAN TAMBAHAN</span>
            <ul className="lesson-references-list">
              {safeReferences.map((ref) => (
                <li key={ref.url}>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lesson-ref-link"
                  >
                    <span>{ref.title}</span>
                    <IconExternal size={12} />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Interactive Formative Concept Quiz */}
        {quizQuestions.length > 0 && (
          <ConceptQuiz
            key={`quiz-${lesson.slug}`}
            lessonSlug={lesson.slug}
            questions={quizQuestions}
          />
        )}

        {/* Personal Bookmark & Study Notes */}
        <LessonNotebook
          key={`notebook-${lesson.slug}`}
          lessonSlug={lesson.slug}
          courseSlug={courseSlug}
          lessonTitle={lesson.title}
          courseTitle={mod.course.title}
        />

        {/* Hybrid AI Mentor Discussion */}
        <AiMentorChat
          key={`mentor-${lesson.slug}`}
          lessonTitle={lesson.title}
          lessonObjective={lesson.objective}
          lessonContent={lesson.content}
        />

        {/* Exercise Challenge Banner */}
        {primaryExercise && (
          <div className="lesson-challenge-cta">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                <span className="studio-eyebrow">
                  TANTANGAN LATIHAN PRAKTIK
                </span>
                {isExercisePassed && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.25rem",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      color: "var(--color-jade)",
                    }}
                  >
                    <IconCheckCircle size={12} />
                    <span>SUDAH LULUS</span>
                  </span>
                )}
              </div>
              <h3 style={{ margin: "0.35rem 0 0.25rem", fontSize: "1.1rem" }}>
                {primaryExercise.title}
              </h3>
              <p style={{ margin: 0, fontSize: "0.875rem" }}>
                {isExercisePassed
                  ? "Kamu sudah lulus tantangan ini. Buka kembali untuk meninjau atau menyempurnakan kodemu."
                  : "Uji pemahaman Anda di editor latihan dengan pemeriksaan jawaban otomatis."}
              </p>
            </div>
            <Link
              href={`/exercise/${primaryExercise.id}`}
              className="btn btn-primary btn-md"
            >
              {isExercisePassed ? "Lihat Jawaban →" : "Buka Tantangan →"}
            </Link>
          </div>
        )}

        {/* Mark lesson done */}
        <div style={{ display: "flex", justifyContent: "flex-end", margin: "1.5rem 0" }}>
          <MarkLessonDone
            lessonId={lesson.id}
            initialCompleted={isLessonCompleted}
            trackView={Boolean(session?.user?.id)}
            isAuthenticated={Boolean(session?.user?.id)}
            loginRedirectPath={`/learn/${courseSlug}/${lesson.slug}`}
          />
        </div>

        {/* Cross-Module Prev / Next Navigation */}
        <div className="lesson-nav-buttons">
          {prevLesson ? (
            <Link
              href={`/learn/${courseSlug}/${prevLesson.slug}`}
              className="btn btn-secondary btn-sm"
            >
              ← {prevLesson.title}
            </Link>
          ) : (
            <span />
          )}
          {nextLesson && (
            <Link
              href={`/learn/${courseSlug}/${nextLesson.slug}`}
              className="btn btn-primary btn-sm"
            >
              {nextLesson.title} →
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
