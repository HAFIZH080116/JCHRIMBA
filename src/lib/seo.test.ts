import { describe, it, expect } from "vitest";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildCourseJsonLd,
  buildLessonJsonLd,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from "./seo";
import robots from "@/app/robots";
import manifest from "@/app/manifest";

describe("SEO Helpers & Robots (src/lib/seo.ts, src/app/robots.ts)", () => {
  it("normalizes canonical URLs without trailing slash on subpaths", () => {
    expect(buildCanonicalUrl("/")).toMatch(/^https?:\/\/[^/]+\/$/);
    expect(buildCanonicalUrl("/courses/html-dasar/")).toMatch(/\/courses\/html-dasar$/);
    expect(buildCanonicalUrl("cheatsheet")).toMatch(/\/cheatsheet$/);
  });

  it("escapes < characters in serialized JSON-LD to prevent script tag breakout", () => {
    const raw = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(raw).not.toContain("</script>");
    expect(raw).toContain("\\u003c/script>");
  });

  it("builds valid Course, LearningResource, and BreadcrumbList JSON-LD schemas", () => {
    const course = buildCourseJsonLd({
      slug: "html-dasar",
      title: "HTML Dasar",
      description: "Belajar kerangka HTML5.",
      level: "BEGINNER",
    });
    expect(course["@type"]).toBe("Course");
    expect(course.isAccessibleForFree).toBe(true);

    const lesson = buildLessonJsonLd({
      courseSlug: "html-dasar",
      courseTitle: "HTML Dasar",
      slug: "apa-itu-html",
      title: "Apa Itu HTML?",
      objective: "Memahami struktur dokumen HTML dasar.",
      estimatedMinutes: 8,
    });
    expect(lesson["@type"]).toBe("LearningResource");
    expect(lesson.timeRequired).toBe("PT8M");

    const bc = buildBreadcrumbJsonLd([
      { name: "Beranda", path: "/" },
      { name: "Kurikulum", path: "/courses" },
    ]);
    expect(bc.itemListElement).toHaveLength(2);
    expect(bc.itemListElement[1]?.position).toBe(2);
  });

  it("blocks private paths in robots.txt and references sitemap.xml", () => {
    const cfg = robots();
    expect(cfg.sitemap).toMatch(/\/sitemap\.xml$/);
    const rules = Array.isArray(cfg.rules) ? cfg.rules : [cfg.rules];
    const disallow = rules[0]?.disallow;
    expect(disallow).toContain("/admin");
    expect(disallow).toContain("/dashboard");
    expect(disallow).toContain("/api/");
    expect(disallow).toContain("/exercise/");
  });

  it("builds WebSite JSON-LD and valid web app manifest metadata", () => {
    const ws = buildWebSiteJsonLd();
    expect(ws["@type"]).toBe("WebSite");
    expect(ws.name).toBe("JCHRIMBA");
    expect(ws.inLanguage).toBe("id");

    const mf = manifest();
    expect(mf.name).toContain("JCHRIMBA");
    expect(mf.start_url).toBe("/");
    expect(mf.lang).toBe("id");
  });
});
