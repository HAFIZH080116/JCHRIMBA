export const DEFAULT_SITE_URL = "https://jchrimba.vercel.app";

/**
 * Resolves the canonical public origin for metadata, canonical links, sitemap, and robots.txt.
 */
export function getSiteUrl(): string {
  const candidate =
    process.env.NEXTAUTH_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : "") ||
    DEFAULT_SITE_URL;

  try {
    const parsed = new URL(candidate);
    // Avoid emitting localhost as canonical in production builds if unset
    if (
      process.env.NODE_ENV === "production" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function buildCanonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const clean = normalized === "/" ? "/" : normalized.replace(/\/+$/, "");
  return `${getSiteUrl()}${clean}`;
}

/**
 * Serializes JSON-LD safely for inline `<script type="application/ld+json">` tags
 * by escaping `<` so user/CMS strings can never terminate the script element.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "JCHRIMBA",
    url: siteUrl,
    inLanguage: "id",
    description:
      "Platform belajar pemrograman web interaktif (HTML, CSS, dan JavaScript) untuk pemula dengan editor kode terisolasi, penilaian otomatis, kamus sintaks, dan sertifikat terverifikasi.",
    publisher: {
      "@type": "Organization",
      name: "JCHRIMBA",
      url: siteUrl,
    },
  };
}

export function buildCourseJsonLd(course: {
  slug: string;
  title: string;
  description: string;
  level: string;
}) {
  const levelMap: Record<string, string> = {
    BEGINNER: "Beginner",
    INTERMEDIATE: "Intermediate",
    ADVANCED: "Advanced",
  };
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    url: buildCanonicalUrl(`/courses/${course.slug}`),
    inLanguage: "id",
    educationalLevel: levelMap[course.level] ?? "Beginner",
    isAccessibleForFree: true,
    provider: {
      "@type": "Organization",
      name: "JCHRIMBA",
      sameAs: getSiteUrl(),
    },
  };
}

export function buildLessonJsonLd(lesson: {
  courseSlug: string;
  courseTitle: string;
  slug: string;
  title: string;
  objective: string;
  estimatedMinutes: number;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lesson.title,
    description: lesson.objective,
    url: buildCanonicalUrl(`/learn/${lesson.courseSlug}/${lesson.slug}`),
    inLanguage: "id",
    learningResourceType: "Interactive Lesson",
    isAccessibleForFree: true,
    timeRequired: `PT${Math.max(1, Math.round(lesson.estimatedMinutes))}M`,
    isPartOf: {
      "@type": "Course",
      name: lesson.courseTitle,
      url: buildCanonicalUrl(`/courses/${lesson.courseSlug}`),
    },
    provider: {
      "@type": "Organization",
      name: "JCHRIMBA",
      sameAs: getSiteUrl(),
    },
  };
}
