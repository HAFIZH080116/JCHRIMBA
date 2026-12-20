import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { loadContentFromFs } from "@/lib/content-loader";
import { buildCanonicalUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

const STATIC_PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/courses", changeFrequency: "weekly", priority: 0.9 },
  { path: "/roadmap", changeFrequency: "weekly", priority: 0.9 },
  { path: "/cheatsheet", changeFrequency: "weekly", priority: 0.9 },
  { path: "/playground", changeFrequency: "monthly", priority: 0.85 },
  { path: "/panduan", changeFrequency: "monthly", priority: 0.7 },
  { path: "/verify", changeFrequency: "monthly", priority: 0.6 },
  { path: "/ruang-dengar", changeFrequency: "monthly", priority: 0.5 },
  { path: "/lapor-bug", changeFrequency: "monthly", priority: 0.5 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_PUBLIC_ROUTES.map((route) => ({
    url: buildCanonicalUrl(route.path),
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  try {
    const courses = await db.course.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      select: {
        slug: true,
        updatedAt: true,
        modules: {
          orderBy: { order: "asc" },
          select: {
            lessons: {
              where: { published: true },
              orderBy: { order: "asc" },
              select: { slug: true, updatedAt: true },
            },
          },
        },
      },
    });

    for (const course of courses) {
      entries.push({
        url: buildCanonicalUrl(`/courses/${course.slug}`),
        lastModified: course.updatedAt,
        changeFrequency: "weekly",
        priority: 0.85,
      });

      for (const mod of course.modules) {
        for (const lesson of mod.lessons) {
          entries.push({
            url: buildCanonicalUrl(`/learn/${course.slug}/${lesson.slug}`),
            lastModified: lesson.updatedAt,
            changeFrequency: "weekly",
            priority: 0.8,
          });
        }
      }
    }
  } catch {
    // Fallback to filesystem curriculum metadata if DB is temporarily unreachable
    const fsCourses = loadContentFromFs();
    for (const course of fsCourses) {
      entries.push({
        url: buildCanonicalUrl(`/courses/${course.slug}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
      });

      for (const mod of course.modules) {
        for (const lesson of mod.lessons) {
          entries.push({
            url: buildCanonicalUrl(`/learn/${course.slug}/${lesson.slug}`),
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.8,
          });
        }
      }
    }
  }

  return entries;
}
