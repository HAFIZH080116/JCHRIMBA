/* eslint-disable no-console */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { loadContentFromFs } from "../src/lib/content-loader";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const rawDatabaseUrl = process.env.DATABASE_URL;
if (!rawDatabaseUrl) {
  console.error("❌ DATABASE_URL is not defined in environment.");
  process.exit(1);
}

const databaseUrl = rawDatabaseUrl.includes("uselibpqcompat=")
  ? rawDatabaseUrl
  : rawDatabaseUrl.replace(
      /([?&])sslmode=(?:prefer|require|verify-ca)(?=&|$)/i,
      "$1sslmode=verify-full"
    );

const adapter = new PrismaPg({ connectionString: databaseUrl });
const db = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Starting content-driven database seed...\n");

  const contentBaseDir = path.resolve(__dirname, "../content/courses");
  const courses = loadContentFromFs(contentBaseDir);

  if (courses.length === 0) {
    console.warn("⚠️ No courses found in content/courses directory.");
    return;
  }

  let totalModules = 0;
  let totalLessons = 0;
  let totalExercises = 0;
  let totalTests = 0;

  for (const courseData of courses) {
    console.log(`📦 Seeding course: [${courseData.slug}] ${courseData.title}`);

    const course = await db.course.upsert({
      where: { slug: courseData.slug },
      update: {
        title: courseData.title,
        description: courseData.description,
        thumbnail: courseData.thumbnail,
        level: courseData.level,
        order: courseData.order,
        published: true,
      },
      create: {
        slug: courseData.slug,
        title: courseData.title,
        description: courseData.description,
        thumbnail: courseData.thumbnail,
        level: courseData.level,
        order: courseData.order,
        published: true,
      },
    });

    for (const modData of courseData.modules) {
      totalModules++;
      const mod = await db.module.upsert({
        where: { slug: modData.slug },
        update: {
          title: modData.title,
          description: modData.description,
          order: modData.order,
          courseId: course.id,
        },
        create: {
          slug: modData.slug,
          courseId: course.id,
          title: modData.title,
          description: modData.description,
          order: modData.order,
        },
      });

      for (const lessonData of modData.lessons) {
        totalLessons++;
        const lesson = await db.lesson.upsert({
          where: { slug: lessonData.slug },
          update: {
            title: lessonData.title,
            objective: lessonData.objective,
            content: lessonData.content,
            codeExample: lessonData.codeExample,
            starterCode: lessonData.starterCode,
            youtubeId: lessonData.youtubeId,
            version: lessonData.version ?? "1.0.0",
            order: lessonData.order,
            moduleId: mod.id,
            published: true,
          },
          create: {
            slug: lessonData.slug,
            moduleId: mod.id,
            title: lessonData.title,
            objective: lessonData.objective,
            content: lessonData.content,
            codeExample: lessonData.codeExample,
            starterCode: lessonData.starterCode,
            youtubeId: lessonData.youtubeId,
            version: lessonData.version ?? "1.0.0",
            order: lessonData.order,
            published: true,
          },
        });

        for (const exData of lessonData.exercises) {
          totalExercises++;
          const exercise = await db.exercise.upsert({
            where: { slug: exData.slug },
            update: {
              lessonId: lesson.id,
              title: exData.title,
              instructions: exData.instructions,
              starterCode: exData.starterCode ?? undefined,
              type: exData.type ?? "HTML",
              maxCodeBytes: exData.maxCodeBytes ?? 10240,
              order: exData.order,
            },
            create: {
              slug: exData.slug,
              lessonId: lesson.id,
              title: exData.title,
              instructions: exData.instructions,
              starterCode: exData.starterCode ?? undefined,
              type: exData.type ?? "HTML",
              maxCodeBytes: exData.maxCodeBytes ?? 10240,
              order: exData.order,
            },
          });

          for (const testData of exData.tests) {
            totalTests++;
            await db.exerciseTest.upsert({
              where: {
                exerciseId_slug: {
                  exerciseId: exercise.id,
                  slug: testData.slug,
                },
              },
              update: {
                description: testData.description,
                checkType: testData.checkType,
                checkConfig: testData.checkConfig as object,
                order: testData.order,
              },
              create: {
                exerciseId: exercise.id,
                slug: testData.slug,
                description: testData.description,
                checkType: testData.checkType,
                checkConfig: testData.checkConfig as object,
                order: testData.order,
              },
            });
          }
        }
      }
    }
  }

  console.log(`\n🎉 Seed completed successfully!`);
  console.log(`- Courses:   ${courses.length}`);
  console.log(`- Modules:   ${totalModules}`);
  console.log(`- Lessons:   ${totalLessons}`);
  console.log(`- Exercises: ${totalExercises}`);
  console.log(`- Tests:     ${totalTests}\n`);

  if (process.env.NODE_ENV !== "production") {
    const devPasswordHash = await bcrypt.hash("Password123!", 12);
    await db.user.deleteMany({
      where: { email: "lead@jchrimba.dev" },
    });
    await db.user.upsert({
      where: { email: "mfauzan.al45@smk.belajar.id" },
      update: { role: "ADMIN" },
      create: {
        name: "M Fauzan (Developer)",
        email: "mfauzan.al45@smk.belajar.id",
        passwordHash: devPasswordHash,
        role: "ADMIN",
      },
    });
    console.log("🔑 Admin developer ready: mfauzan.al45@smk.belajar.id (Password123!)");
  }

  const prodAdminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  if (prodAdminEmail) {
    const existingAdmin = await db.user.findUnique({ where: { email: prodAdminEmail } });
    if (existingAdmin) {
      await db.user.update({
        where: { email: prodAdminEmail },
        data: { role: "ADMIN" },
      });
      console.log(`🛡️ Promoted existing user to ADMIN: ${prodAdminEmail}`);
    } else {
      console.warn(
        `⚠️ SEED_ADMIN_EMAIL (${prodAdminEmail}) belum terdaftar di tabel User. Daftarkan akun terlebih dahulu di /register lalu jalankan ulang seed.`
      );
    }
  }
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
