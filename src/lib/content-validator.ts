import { z } from "zod";
import type { CourseContent } from "./content-loader";

const SLUG_REGEX = /^[a-z0-9-]+$/;
const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const MOJIBAKE_REGEX = /â€[”’“™–—¦]|â†’|Ã[©×]|Â[©·]|âœ[“”]/;

const checkTypeSchema = z.enum([
  "ELEMENT_EXISTS",
  "ELEMENT_TEXT",
  "ATTRIBUTE_VALUE",
  "ELEMENT_COUNT",
  "CSS_PROPERTY",
  "AST_VARIABLE_DECLARED",
  "AST_FUNCTION_DECLARED",
]);

const exerciseTestSchema = z
  .object({
    slug: z.string().regex(SLUG_REGEX, "Slug test hanya boleh huruf kecil, angka, dan tanda hubung"),
    description: z.string().min(4),
    checkType: checkTypeSchema,
    checkConfig: z.record(z.string(), z.unknown()),
    order: z.number().int().min(1),
  })
  .superRefine((val, ctx) => {
    const cfg = val.checkConfig;
    const selector = cfg.selector;
    if (typeof selector !== "string" || selector.trim().length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["checkConfig", "selector"],
        message: `Test ${val.slug} (${val.checkType}) wajib memiliki selector string.`,
      });
    }
    if (val.checkType === "ELEMENT_COUNT" && typeof cfg.count !== "number") {
      ctx.addIssue({
        code: "custom",
        path: ["checkConfig", "count"],
        message: `Test ${val.slug} (ELEMENT_COUNT) wajib memiliki count angka.`,
      });
    }
    if (val.checkType === "CSS_PROPERTY" && (typeof cfg.property !== "string" || !cfg.property.trim())) {
      ctx.addIssue({
        code: "custom",
        path: ["checkConfig", "property"],
        message: `Test ${val.slug} (CSS_PROPERTY) wajib memiliki property CSS.`,
      });
    }
    if (val.checkType === "ATTRIBUTE_VALUE" && (typeof cfg.attribute !== "string" || !cfg.attribute.trim())) {
      ctx.addIssue({
        code: "custom",
        path: ["checkConfig", "attribute"],
        message: `Test ${val.slug} (ATTRIBUTE_VALUE) wajib memiliki attribute HTML.`,
      });
    }
  });

const exerciseSchema = z.object({
  slug: z.string().regex(SLUG_REGEX),
  title: z.string().min(3),
  instructions: z.string().min(10),
  starterCode: z.string().nullable().optional(),
  type: z.enum(["HTML", "CSS", "JS", "MULTI"]).optional(),
  maxCodeBytes: z.number().int().min(1024).max(102400).optional(),
  order: z.number().int().min(1),
  hints: z.array(z.string().min(3)).optional(),
  solution: z.string().nullable().optional(),
  tests: z.array(exerciseTestSchema).min(1),
});

const quizQuestionSchema = z
  .object({
    id: z.string().min(2),
    question: z.string().min(5),
    options: z.array(z.string().min(1)).min(2),
    answerIndex: z.number().int().min(0),
    explanation: z.string().min(5),
  })
  .superRefine((q, ctx) => {
    if (q.answerIndex >= q.options.length) {
      ctx.addIssue({
        code: "custom",
        path: ["answerIndex"],
        message: `Quiz ${q.id}: answerIndex (${q.answerIndex}) melebihi jumlah opsi (${q.options.length}).`,
      });
    }
  });

const lessonSchema = z.object({
  slug: z.string().regex(SLUG_REGEX),
  title: z.string().min(3),
  objective: z.string().min(10),
  content: z.string().min(20),
  codeExample: z.string().nullable().optional(),
  starterCode: z.string().nullable().optional(),
  youtubeId: z
    .string()
    .regex(YOUTUBE_ID_REGEX, "youtubeId harus 11 karakter YouTube yang valid")
    .nullable()
    .optional(),
  version: z.string().min(1).optional(),
  order: z.number().int().min(1),
  references: z
    .array(
      z.object({
        title: z.string().min(2),
        url: z.string().url().refine((u) => u.startsWith("https://"), {
          message: "URL referensi wajib memakai HTTPS.",
        }),
      })
    )
    .optional(),
  quiz: z.array(quizQuestionSchema).optional(),
  exercises: z.array(exerciseSchema),
});

const moduleSchema = z.object({
  slug: z.string().regex(SLUG_REGEX),
  title: z.string().min(3),
  description: z.string().nullable().optional(),
  order: z.number().int().min(1),
  lessons: z.array(lessonSchema).min(1),
});

const courseSchema = z.object({
  slug: z.string().regex(SLUG_REGEX),
  title: z.string().min(3),
  description: z.string().min(10),
  thumbnail: z.string().nullable().optional(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  order: z.number().int().min(1),
  modules: z.array(moduleSchema).min(1),
});

export interface ContentValidationReport {
  valid: boolean;
  courses: number;
  modules: number;
  lessons: number;
  exercises: number;
  tests: number;
  quizQuestions: number;
  errors: string[];
}

function checkTextForMojibake(pathLabel: string, value: string | null | undefined, errors: string[]) {
  if (!value) return;
  const match = value.match(MOJIBAKE_REGEX);
  if (match) {
    errors.push(`${pathLabel}: terdeteksi karakter UTF-8 rusak (mojibake) "${match[0]}".`);
  }
}

/**
 * Validates the full curriculum tree loaded from `content/courses` for schema
 * integrity, global slug uniqueness, HTTPS references, quiz bounds, test config
 * completeness, and UTF-8 mojibake.
 */
export function validateCurriculumContent(courses: CourseContent[]): ContentValidationReport {
  const errors: string[] = [];
  const seenCourseSlugs = new Set<string>();
  const seenModuleSlugs = new Set<string>();
  const seenLessonSlugs = new Set<string>();
  const seenExerciseSlugs = new Set<string>();
  const seenQuizIds = new Set<string>();

  let modulesCount = 0;
  let lessonsCount = 0;
  let exercisesCount = 0;
  let testsCount = 0;
  let quizCount = 0;

  for (const rawCourse of courses) {
    const parsed = courseSchema.safeParse(rawCourse);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(`course(${rawCourse?.slug ?? "?"}).${issue.path.join(".")}: ${issue.message}`);
      }
      continue;
    }

    const course = parsed.data;
    if (seenCourseSlugs.has(course.slug)) {
      errors.push(`Duplikat slug kursus: ${course.slug}`);
    }
    seenCourseSlugs.add(course.slug);
    checkTextForMojibake(`course(${course.slug}).title`, course.title, errors);
    checkTextForMojibake(`course(${course.slug}).description`, course.description, errors);

    for (const mod of course.modules) {
      modulesCount++;
      if (seenModuleSlugs.has(mod.slug)) {
        errors.push(`Duplikat slug modul: ${mod.slug}`);
      }
      seenModuleSlugs.add(mod.slug);
      checkTextForMojibake(`module(${mod.slug}).title`, mod.title, errors);

      for (const lesson of mod.lessons) {
        lessonsCount++;
        if (seenLessonSlugs.has(lesson.slug)) {
          errors.push(`Duplikat slug pelajaran: ${lesson.slug}`);
        }
        seenLessonSlugs.add(lesson.slug);
        checkTextForMojibake(`lesson(${lesson.slug}).title`, lesson.title, errors);
        checkTextForMojibake(`lesson(${lesson.slug}).objective`, lesson.objective, errors);
        checkTextForMojibake(`lesson(${lesson.slug}).content`, lesson.content, errors);

        for (const ref of lesson.references ?? []) {
          checkTextForMojibake(`lesson(${lesson.slug}).references.title`, ref.title, errors);
        }

        for (const q of lesson.quiz ?? []) {
          quizCount++;
          if (seenQuizIds.has(q.id)) {
            errors.push(`Duplikat ID kuis: ${q.id}`);
          }
          seenQuizIds.add(q.id);
          checkTextForMojibake(`quiz(${q.id}).question`, q.question, errors);
          checkTextForMojibake(`quiz(${q.id}).explanation`, q.explanation, errors);
        }

        for (const ex of lesson.exercises) {
          exercisesCount++;
          if (seenExerciseSlugs.has(ex.slug)) {
            errors.push(`Duplikat slug latihan: ${ex.slug}`);
          }
          seenExerciseSlugs.add(ex.slug);
          checkTextForMojibake(`exercise(${ex.slug}).title`, ex.title, errors);
          checkTextForMojibake(`exercise(${ex.slug}).instructions`, ex.instructions, errors);

          const seenTestSlugs = new Set<string>();
          for (const t of ex.tests) {
            testsCount++;
            if (seenTestSlugs.has(t.slug)) {
              errors.push(`Duplikat slug tes dalam latihan ${ex.slug}: ${t.slug}`);
            }
            seenTestSlugs.add(t.slug);
            checkTextForMojibake(`exercise(${ex.slug}).test(${t.slug}).description`, t.description, errors);
          }
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    courses: courses.length,
    modules: modulesCount,
    lessons: lessonsCount,
    exercises: exercisesCount,
    tests: testsCount,
    quizQuestions: quizCount,
    errors,
  };
}
