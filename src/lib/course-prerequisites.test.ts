import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  COURSE_PREREQUISITES,
  PREREQUISITE_TITLES,
  getCoursePrerequisites,
  computeCourseLockStatus,
  checkCoursePrerequisites,
} from "./course-prerequisites";
import { db } from "@/lib/db";

vi.mock("@/lib/db", () => ({
  db: {
    course: { findMany: vi.fn() },
    lessonProgress: { findMany: vi.fn() },
  },
}));

describe("course-prerequisites", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("constants and mapping", () => {
    it("defines prerequisites for proyek-akhir-web", () => {
      expect(COURSE_PREREQUISITES["proyek-akhir-web"]).toEqual([
        "html-dasar",
        "css-dasar",
        "javascript-dasar",
      ]);
    });

    it("defines human-readable titles for each prerequisite course", () => {
      expect(PREREQUISITE_TITLES["html-dasar"]).toBe("HTML Dasar");
      expect(PREREQUISITE_TITLES["css-dasar"]).toBe("CSS Dasar");
      expect(PREREQUISITE_TITLES["javascript-dasar"]).toBe("JavaScript Dasar");
    });
  });

  describe("getCoursePrerequisites", () => {
    it("returns [html-dasar, css-dasar, javascript-dasar] for proyek-akhir-web", () => {
      const prereqs = getCoursePrerequisites("proyek-akhir-web");
      expect(prereqs).toEqual(["html-dasar", "css-dasar", "javascript-dasar"]);
    });

    it("returns empty array for courses without prerequisites", () => {
      expect(getCoursePrerequisites("html-dasar")).toEqual([]);
      expect(getCoursePrerequisites("css-dasar")).toEqual([]);
      expect(getCoursePrerequisites("javascript-dasar")).toEqual([]);
      expect(getCoursePrerequisites("unknown-course")).toEqual([]);
    });
  });

  describe("computeCourseLockStatus", () => {
    it("reports unlocked when course has no prerequisites", () => {
      const status = computeCourseLockStatus("html-dasar", new Set());
      expect(status.isLocked).toBe(false);
      expect(status.hasPrerequisites).toBe(false);
      expect(status.prerequisites).toEqual([]);
    });

    it("reports locked when proyek-akhir-web prerequisites are not completed", () => {
      const status = computeCourseLockStatus("proyek-akhir-web", new Set(["html-dasar"]));
      expect(status.isLocked).toBe(true);
      expect(status.hasPrerequisites).toBe(true);
      expect(status.prerequisites).toEqual([
        { slug: "html-dasar", title: "HTML Dasar", completed: true },
        { slug: "css-dasar", title: "CSS Dasar", completed: false },
        { slug: "javascript-dasar", title: "JavaScript Dasar", completed: false },
      ]);
    });

    it("reports unlocked when all 3 prerequisites (html, css, js) are completed", () => {
      const status = computeCourseLockStatus(
        "proyek-akhir-web",
        ["html-dasar", "css-dasar", "javascript-dasar"]
      );
      expect(status.isLocked).toBe(false);
      expect(status.hasPrerequisites).toBe(true);
      expect(status.prerequisites.every((p) => p.completed)).toBe(true);
    });
  });

  describe("checkCoursePrerequisites (database integrated)", () => {
    it("returns locked for unauthenticated users on proyek-akhir-web", async () => {
      const result = await checkCoursePrerequisites(null, "proyek-akhir-web");
      expect(result.isLocked).toBe(true);
      expect(result.hasPrerequisites).toBe(true);
      expect(result.completedCount).toBe(0);
      expect(result.prerequisites.length).toBe(3);
      expect(result.prerequisites.every((p) => !p.completed)).toBe(true);
      expect(db.course.findMany).not.toHaveBeenCalled();
    });

    it("returns unlocked for courses with no prerequisites even if guest", async () => {
      const result = await checkCoursePrerequisites(null, "html-dasar");
      expect(result.isLocked).toBe(false);
      expect(result.hasPrerequisites).toBe(false);
      expect(result.allCompleted).toBe(true);
    });

    it("evaluates completed lessons from db correctly for logged in users", async () => {
      // Mock db response: HTML (2 lessons, all done), CSS (1 lesson, none done), JS (1 lesson, done)
      vi.mocked(db.course.findMany).mockResolvedValueOnce([
        {
          id: "c_html",
          slug: "html-dasar",
          title: "HTML Dasar",
          modules: [
            { lessons: [{ id: "l_html_1" }, { id: "l_html_2" }] },
          ],
        },
        {
          id: "c_css",
          slug: "css-dasar",
          title: "CSS Dasar",
          modules: [
            { lessons: [{ id: "l_css_1" }] },
          ],
        },
        {
          id: "c_js",
          slug: "javascript-dasar",
          title: "JavaScript Dasar",
          modules: [
            { lessons: [{ id: "l_js_1" }] },
          ],
        },
      ] as never);

      // User completed l_html_1, l_html_2, and l_js_1 (CSS not completed)
      vi.mocked(db.lessonProgress.findMany).mockResolvedValueOnce([
        { lessonId: "l_html_1" },
        { lessonId: "l_html_2" },
        { lessonId: "l_js_1" },
      ] as never);

      const result = await checkCoursePrerequisites("usr_42", "proyek-akhir-web");
      expect(result.isLocked).toBe(true);
      expect(result.completedCount).toBe(2);
      expect(result.totalPrerequisites).toBe(3);

      const htmlPrereq = result.prerequisites.find((p) => p.slug === "html-dasar");
      const cssPrereq = result.prerequisites.find((p) => p.slug === "css-dasar");
      const jsPrereq = result.prerequisites.find((p) => p.slug === "javascript-dasar");

      expect(htmlPrereq?.completed).toBe(true);
      expect(cssPrereq?.completed).toBe(false);
      expect(jsPrereq?.completed).toBe(true);
    });

    it("unlocks proyek-akhir-web when all 3 prerequisites are 100% completed in db", async () => {
      vi.mocked(db.course.findMany).mockResolvedValueOnce([
        {
          id: "c_html",
          slug: "html-dasar",
          title: "HTML Dasar",
          modules: [{ lessons: [{ id: "l_html_1" }] }],
        },
        {
          id: "c_css",
          slug: "css-dasar",
          title: "CSS Dasar",
          modules: [{ lessons: [{ id: "l_css_1" }] }],
        },
        {
          id: "c_js",
          slug: "javascript-dasar",
          title: "JavaScript Dasar",
          modules: [{ lessons: [{ id: "l_js_1" }] }],
        },
      ] as never);

      vi.mocked(db.lessonProgress.findMany).mockResolvedValueOnce([
        { lessonId: "l_html_1" },
        { lessonId: "l_css_1" },
        { lessonId: "l_js_1" },
      ] as never);

      const result = await checkCoursePrerequisites("usr_42", "proyek-akhir-web");
      expect(result.isLocked).toBe(false);
      expect(result.allCompleted).toBe(true);
      expect(result.completedCount).toBe(3);
    });
  });
});
