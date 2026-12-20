import { loadContentFromFs } from "../src/lib/content-loader";
import { validateCurriculumContent } from "../src/lib/content-validator";

const courses = loadContentFromFs();
const report = validateCurriculumContent(courses);

process.stdout.write(
  `Curriculum Summary: ${report.courses} courses, ${report.modules} modules, ${report.lessons} lessons, ${report.exercises} exercises, ${report.tests} tests, ${report.quizQuestions} quiz questions\n`
);

if (!report.valid) {
  console.error(`Validation FAILED with ${report.errors.length} error(s):`);
  for (const err of report.errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

process.stdout.write("Validation PASSED: All curriculum JSON files are valid and clean UTF-8.\n");
