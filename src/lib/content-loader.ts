import * as fs from "fs";
import * as path from "path";

export interface ExerciseTestContent {
  slug: string;
  description: string;
  checkType:
    | "ELEMENT_EXISTS"
    | "ELEMENT_TEXT"
    | "ATTRIBUTE_VALUE"
    | "ELEMENT_COUNT"
    | "CSS_PROPERTY"
    | "AST_VARIABLE_DECLARED"
    | "AST_FUNCTION_DECLARED";
  checkConfig: Record<string, unknown>;
  order: number;
}

export interface ExerciseContent {
  slug: string;
  title: string;
  instructions: string;
  starterCode?: string | null;
  type?: "HTML" | "CSS" | "JS" | "MULTI";
  maxCodeBytes?: number;
  order: number;
  hints?: string[];
  solution?: string | null;
  tests: ExerciseTestContent[];
}

export interface QuizQuestionContent {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface LessonContent {
  slug: string;
  title: string;
  objective: string;
  content: string;
  codeExample?: string | null;
  starterCode?: string | null;
  youtubeId?: string | null;
  version?: string;
  order: number;
  references?: Array<{ title: string; url: string }>;
  quiz?: QuizQuestionContent[];
  exercises: ExerciseContent[];
}

export interface ModuleContent {
  slug: string;
  title: string;
  description?: string | null;
  order: number;
  lessons: LessonContent[];
}

export interface CourseContent {
  slug: string;
  title: string;
  description: string;
  thumbnail?: string | null;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  order: number;
  modules: ModuleContent[];
}

const DEFAULT_COURSES_DIR = path.join(process.cwd(), "content", "courses");
let cachedDefaultCourses: CourseContent[] | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function safeReadJson<T = any>(filePath: string): T {
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw.replace(/^\uFEFF/, "")) as T;
}

/**
 * Load all courses, modules, lessons, and exercises from the filesystem content directory.
 * Memoizes the default workspace content directory outside development to avoid repeated blocking I/O.
 */
export function loadContentFromFs(contentBaseDir?: string): CourseContent[] {
  if (!contentBaseDir && cachedDefaultCourses && process.env.NODE_ENV !== "development") {
    return cachedDefaultCourses;
  }

  const coursesDir = contentBaseDir ?? DEFAULT_COURSES_DIR;

  if (!fs.existsSync(/* turbopackIgnore: true */ coursesDir)) {
    return [];
  }

  const courseFolders = fs
    .readdirSync(/* turbopackIgnore: true */ coursesDir, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name);

  const courses: CourseContent[] = [];

  for (const courseSlug of courseFolders) {
    const courseDirPath = path.join(/* turbopackIgnore: true */ coursesDir, courseSlug);
    const courseJsonPath = path.join(courseDirPath, "course.json");

    if (!fs.existsSync(courseJsonPath)) {
      continue;
    }

    const courseRaw = safeReadJson(courseJsonPath);
    const modules: ModuleContent[] = [];

    const modulesDirPath = path.join(courseDirPath, "modules");
    if (fs.existsSync(modulesDirPath)) {
      const moduleFolders = fs
        .readdirSync(modulesDirPath, { withFileTypes: true })
        .filter((dirent) => dirent.isDirectory())
        .map((dirent) => dirent.name);

      for (const modSlug of moduleFolders) {
        const modDirPath = path.join(modulesDirPath, modSlug);
        const modJsonPath = path.join(modDirPath, "module.json");

        if (!fs.existsSync(modJsonPath)) {
          continue;
        }

        const modRaw = safeReadJson(modJsonPath);
        const lessons: LessonContent[] = [];

        const lessonsDirPath = path.join(modDirPath, "lessons");
        if (fs.existsSync(lessonsDirPath)) {
          const lessonFolders = fs
            .readdirSync(lessonsDirPath, { withFileTypes: true })
            .filter((dirent) => dirent.isDirectory())
            .map((dirent) => dirent.name);

          for (const lSlug of lessonFolders) {
            const lDirPath = path.join(lessonsDirPath, lSlug);
            const lJsonPath = path.join(lDirPath, "lesson.json");

            if (!fs.existsSync(lJsonPath)) {
              continue;
            }

            const lRaw = safeReadJson(lJsonPath);
            const exercises: ExerciseContent[] = [];

            const exercisesDirPath = path.join(lDirPath, "exercises");
            if (fs.existsSync(exercisesDirPath)) {
              const exerciseFiles = fs
                .readdirSync(exercisesDirPath, { withFileTypes: true })
                .filter(
                  (dirent) => dirent.isFile() && dirent.name.endsWith(".json")
                )
                .map((dirent) => dirent.name);

              for (const exFile of exerciseFiles) {
                const exJsonPath = path.join(exercisesDirPath, exFile);
                const exRaw = safeReadJson(exJsonPath);

                exercises.push({
                  slug: exRaw.slug,
                  title: exRaw.title,
                  instructions: exRaw.instructions,
                  starterCode: exRaw.starterCode ?? null,
                  type: exRaw.type ?? "HTML",
                  maxCodeBytes: exRaw.maxCodeBytes ?? 10240,
                  order: exRaw.order ?? 1,
                  hints: exRaw.hints ?? [],
                  solution: exRaw.solution ?? null,
                  tests: (exRaw.tests ?? []).map((t: ExerciseTestContent) => ({
                    slug: t.slug,
                    description: t.description,
                    checkType: t.checkType,
                    checkConfig: t.checkConfig,
                    order: t.order ?? 1,
                  })),
                });
              }
              exercises.sort((a, b) => a.order - b.order);
            }

            const quiz: QuizQuestionContent[] = Array.isArray(lRaw.quiz)
              ? lRaw.quiz
                  .filter(
                    (q: QuizQuestionContent) =>
                      Boolean(q) &&
                      typeof q.id === "string" &&
                      typeof q.question === "string" &&
                      Array.isArray(q.options) &&
                      q.options.length >= 2 &&
                      typeof q.answerIndex === "number" &&
                      Number.isInteger(q.answerIndex) &&
                      q.answerIndex >= 0 &&
                      q.answerIndex < q.options.length &&
                      typeof q.explanation === "string"
                  )
                  .map((q: QuizQuestionContent) => ({
                    id: q.id,
                    question: q.question,
                    options: q.options.map((opt) => String(opt)),
                    answerIndex: q.answerIndex,
                    explanation: q.explanation,
                  }))
              : [];

            lessons.push({
              slug: lRaw.slug,
              title: lRaw.title,
              objective: lRaw.objective,
              content: lRaw.content,
              codeExample: lRaw.codeExample ?? null,
              starterCode: lRaw.starterCode ?? null,
              youtubeId: lRaw.youtubeId ?? null,
              version: lRaw.version ?? "1.0.0",
              order: lRaw.order ?? 1,
              references: lRaw.references ?? [],
              quiz,
              exercises,
            });
          }
          lessons.sort((a, b) => a.order - b.order);
        }

        modules.push({
          slug: modRaw.slug,
          title: modRaw.title,
          description: modRaw.description ?? null,
          order: modRaw.order ?? 1,
          lessons,
        });
      }
      modules.sort((a, b) => a.order - b.order);
    }

    courses.push({
      slug: courseRaw.slug,
      title: courseRaw.title,
      description: courseRaw.description,
      thumbnail: courseRaw.thumbnail ?? null,
      level: courseRaw.level ?? "BEGINNER",
      order: courseRaw.order ?? 1,
      modules,
    });
  }

  courses.sort((a, b) => a.order - b.order);
  if (!contentBaseDir && process.env.NODE_ENV !== "development") {
    cachedDefaultCourses = courses;
  }
  return courses;
}

export function getExerciseContentBySlug(
  slug: string,
  contentBaseDir?: string
): ExerciseContent | null {
  const courses = loadContentFromFs(contentBaseDir);
  for (const course of courses) {
    for (const mod of course.modules) {
      for (const lesson of mod.lessons) {
        for (const ex of lesson.exercises) {
          if (ex.slug === slug) {
            return ex;
          }
        }
      }
    }
  }
  return null;
}

export function getLessonContentBySlug(
  slug: string,
  contentBaseDir?: string
): LessonContent | null {
  const courses = loadContentFromFs(contentBaseDir);
  for (const course of courses) {
    for (const mod of course.modules) {
      for (const lesson of mod.lessons) {
        if (lesson.slug === slug) {
          return lesson;
        }
      }
    }
  }
  return null;
}
