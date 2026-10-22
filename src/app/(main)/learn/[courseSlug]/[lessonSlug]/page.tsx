import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { MarkLessonDone } from "@/components/lesson/MarkLessonDone";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lessonSlug } = await params;
  const lesson = await db.lesson.findUnique({
    where: { slug: lessonSlug },
    select: { title: true, objective: true },
  });
  if (!lesson) return { title: "Pelajaran Tidak Ditemukan" };
  return { title: lesson.title, description: lesson.objective };
}

/** Simple markdown-like renderer (server-side, no dangerouslySetInnerHTML risk)
 *  Full markdown parsing will be added in a later stage.
 */
function renderContent(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/```[\w]*\n([\s\S]*?)```/g, (_: string, code: string) =>
      `<pre><code>${code.trimEnd()}</code></pre>`
    )
    .replace(/\n\n/g, "</p><p>")
    .replace(/^(?!<[hpu])(.+)$/gm, (line: string) =>
      line.trim() ? `<p>${line}</p>` : ""
    );
}

export default async function LessonPage({ params }: Props) {
  const { courseSlug, lessonSlug } = await params;

  // Fetch lesson with full module/course context
  const lesson = await db.lesson.findUnique({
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
        select: { id: true, slug: true, title: true },
        orderBy: { order: "asc" },
        take: 1,
      },
    },
  });

  if (!lesson || lesson.module.course.slug !== courseSlug) notFound();

  const { module: mod } = lesson;
  const lessons = mod.lessons;
  const currentIdx = lessons.findIndex((l) => l.slug === lessonSlug);
  const prevLesson = currentIdx > 0 ? lessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx < lessons.length - 1 ? lessons[currentIdx + 1] : null;

  // Fetch all modules for sidebar (include lesson id for progress check)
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

  const renderedContent = renderContent(lesson.content);

  // Check user progress for this lesson AND all lessons in the course
  const session = await auth();
  let isLessonCompleted = false;
  const completedLessonIds = new Set<string>();
  if (session?.user?.id) {
    const allProgress = await db.lessonProgress.findMany({
      where: {
        userId: session.user.id,
        completed: true,
        lesson: { module: { courseId: mod.courseId } },
      },
      select: { lessonId: true },
    });
    allProgress.forEach((p) => completedLessonIds.add(p.lessonId));
    isLessonCompleted = completedLessonIds.has(lesson.id);
  }

  return (
    <div className="lesson-layout">
      {/* ── SIDEBAR ─────────────────────────────────────────────── */}
      <aside className="lesson-sidebar" aria-label="Navigasi pelajaran">
        <div className="lesson-sidebar-title">{mod.course.title}</div>
        {allModules.map((m) => (
          <div key={m.id}>
            <div
              style={{
                padding: "0.5rem 1.25rem",
                fontSize: "0.8rem",
                fontWeight: 700,
                color: "var(--color-text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                marginTop: "0.5rem",
              }}
            >
              {m.title}
            </div>
            {m.lessons.map((l) => {
              const isDone = completedLessonIds.has(l.id);
              const isActive = l.slug === lessonSlug;
              return (
                <Link
                  key={l.slug}
                  href={`/learn/${courseSlug}/${l.slug}`}
                  className={`lesson-nav-item${isActive ? " active" : ""}${isDone ? " done" : ""}`}
                >
                  <span
                    style={{
                      width: "16px",
                      height: "16px",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.625rem",
                      flexShrink: 0,
                      background: isDone
                        ? "var(--color-success)"
                        : isActive
                        ? "var(--color-purple-500)"
                        : "var(--color-surface-600)",
                      color: "white",
                      fontWeight: 700,
                      transition: "background 0.2s",
                    }}
                    aria-label={isDone ? "Selesai" : isActive ? "Sedang dibaca" : ""}
                  >
                    {isDone ? "✓" : ""}
                  </span>
                  <span style={{ flex: 1 }}>{l.title}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </aside>

      {/* ── MAIN CONTENT ────────────────────────────────────────── */}
      <article className="lesson-main">
        {/* Breadcrumb */}
        <nav
          style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", marginBottom: "1.5rem" }}
        >
          <Link href="/courses" style={{ color: "var(--color-text-muted)" }}>
            Kursus
          </Link>
          {" / "}
          <Link
            href={`/courses/${courseSlug}`}
            style={{ color: "var(--color-text-muted)" }}
          >
            {mod.course.title}
          </Link>
          {" / "}
          <span style={{ color: "var(--color-text-primary)" }}>
            {lesson.title}
          </span>
        </nav>

        <h1 className="lesson-title">{lesson.title}</h1>

        {/* Objective */}
        <div className="lesson-objective">
          <strong>Tujuan belajar:</strong> {lesson.objective}
        </div>

        {/* Video embed (YouTube nocookie) */}
        {lesson.youtubeId && (
          <div
            style={{
              margin: "1.5rem 0",
              borderRadius: "var(--radius-lg)",
              overflow: "hidden",
              aspectRatio: "16/9",
            }}
          >
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${lesson.youtubeId}`}
              title={`Video: ${lesson.title}`}
              width="100%"
              height="100%"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ border: "none" }}
              sandbox="allow-scripts allow-same-origin allow-presentation"
            />
          </div>
        )}

        {/* Content */}
        <div
          className="lesson-content"
          // Content is server-generated from trusted DB seed content,
          // escaped then re-tagged. Not from user input.
          dangerouslySetInnerHTML={{ __html: renderedContent }}
        />

        {/* Code Example */}
        {lesson.codeExample && (
          <div className="lesson-code-example">
            <div className="lesson-code-example-header">
              <span className="lesson-code-example-label">📄 Contoh Kode</span>
            </div>
            <pre
              style={{
                margin: 0,
                padding: "1.25rem",
                background: "var(--color-surface-900)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.875rem",
                lineHeight: "1.7",
                color: "var(--color-text-secondary)",
                overflowX: "auto",
              }}
            >
              <code>{lesson.codeExample}</code>
            </pre>
          </div>
        )}

        {/* Exercise CTA */}
        {lesson.exercises[0] && (
          <div
            className="card"
            style={{
              margin: "2rem 0",
              background: "hsl(265 90% 58% / 0.08)",
              borderColor: "hsl(265 90% 58% / 0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 0.5rem", fontSize: "1rem" }}>
              🏋️ Waktunya Latihan!
            </h3>
            <p style={{ margin: "0 0 1rem", fontSize: "0.9375rem" }}>
              {lesson.exercises[0].title}
            </p>
            <Link
              href={`/exercise/${lesson.exercises[0].id}`}
              className="btn btn-primary btn-sm"
            >
              Kerjakan Latihan →
            </Link>
          </div>
        )}

        {/* Mark lesson done */}
        <div style={{ display: "flex", justifyContent: "flex-end", margin: "1.5rem 0" }}>
          <MarkLessonDone lessonId={lesson.id} initialCompleted={isLessonCompleted} />
        </div>

        {/* Prev / Next navigation */}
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
