// Placeholder data generator for Member 2.
// Replace with the full seeded generator producing 5 mentors and 200 students (40 per mentor).
import fs from "node:fs";
import path from "node:path";

const mentorsPath = path.resolve("src/data/mentors.json");
const studentsPath = path.resolve("src/data/students.json");

console.log(
  `Placeholder generator ready. Seeded starter files exist at:\n- ${mentorsPath}\n- ${studentsPath}`
);
if (!fs.existsSync(mentorsPath) || !fs.existsSync(studentsPath)) {
  console.error("Missing starter JSON files in src/data/.");
  process.exit(1);
}
