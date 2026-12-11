/**
 * Verification test script for the Drishti scoring engine.
 * Run after npm install and data generation:
 *   node scripts/generate-data.js && node scripts/test-scoring.js
 */
import assert from "node:assert/strict";
import path from "node:path";

async function loadScoringModule() {
  try {
    return await import("../src/engine/scoring.js");
  } catch (err) {
    // Fallback for Node ESM when importing JSON without an import attribute:
    // bundle src/engine/scoring.js in memory using Vite's installed esbuild.
    const { build } = await import("esbuild");
    const result = await build({
      entryPoints: [path.resolve("src/engine/scoring.js")],
      bundle: true,
      write: false,
      format: "esm",
      platform: "neutral",
    });
    const code = result.outputFiles[0].text;
    const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
    return import(dataUrl);
  }
}

const {
  getCohortStats,
  getMentorAlerts,
  getStudent,
  getStudents,
  scoreWeek,
} = await loadScoringModule();

const students = getStudents();
assert.ok(
  students.length === 200,
  `Expected 200 generated students (found ${students.length}). Run "node scripts/generate-data.js" first.`
);

// 1. Priya Reddy (DEMO-017) is amber in Week 5 with the exact 3 reasons
const priya = getStudent("DEMO-017");
assert.ok(priya, "DEMO-017 Priya Reddy must exist");
const priyaW5 = scoreWeek(priya, 5);
assert.equal(priyaW5.level, "amber", `Expected Priya Week 5 level=amber, got ${priyaW5.level}`);
assert.equal(priyaW5.reasons.length, 3, "Expected exactly 3 reasons for Priya in Week 5");

const expectedReasons = [
  "Attendance 65% (usually 90%)",
  "Sleeping about 4.5 hrs a night",
  "2 assignments missed in 3 weeks",
];
for (const expectedText of expectedReasons) {
  assert.ok(
    priyaW5.reasons.some((r) => r.text === expectedText),
    `Expected reason "${expectedText}", got: ${JSON.stringify(priyaW5.reasons)}`
  );
}

// Memoisation check: identical reference returned on repeated call
assert.strictEqual(scoreWeek(priya, 5), priyaW5, "scoreWeek should memoise per student and week");

// 2. Every academic_dip student never triggers an alert across Weeks 1-12
const academicDipStudents = students.filter((s) => s.story === "academic_dip");
assert.ok(academicDipStudents.length > 0, "Expected academic_dip students in dataset");
for (const s of academicDipStudents) {
  for (let week = 1; week <= 12; week++) {
    const res = scoreWeek(s, week);
    assert.equal(
      res.level,
      "none",
      `academic_dip student ${s.id} alerted in week ${week} (${res.level})`
    );
  }
}

// 3. Every crisis student returns "crisis" in their urgentHelp week
const crisisStudents = students.filter((s) => s.story === "crisis");
assert.ok(crisisStudents.length > 0, "Expected crisis students in dataset");
for (const s of crisisStudents) {
  const urgentWeeks = s.weeks.filter((w) => w.urgentHelp).map((w) => w.week);
  assert.ok(urgentWeeks.length >= 1, `crisis student ${s.id} must have an urgentHelp week`);
  for (const uw of urgentWeeks) {
    const res = scoreWeek(s, uw);
    assert.equal(
      res.level,
      "crisis",
      `crisis student ${s.id} should return "crisis" in week ${uw}, got ${res.level}`
    );
  }
}

// 4. Fewer than 5% of stable students ever reach amber/red/crisis across Weeks 1-12
const stableStudents = students.filter((s) => s.story === "stable");
let stableFlaggedCount = 0;
for (const s of stableStudents) {
  const everAlerted = s.weeks.some((w) => scoreWeek(s, w.week).level !== "none");
  if (everAlerted) stableFlaggedCount += 1;
}
const stableFlagPct = (stableFlaggedCount / stableStudents.length) * 100;
assert.ok(
  stableFlagPct < 5,
  `Expected <5% of stable students to ever alert, got ${stableFlagPct.toFixed(2)}%`
);

// 5. Privacy threshold (< 10 students -> null) and mentor amber cap (<= 5)
const tinyGroup = getCohortStats(5, { branch: "NON_EXISTENT_BRANCH" });
assert.equal(tinyGroup, null, "getCohortStats must return null for groups < 10 students");

const cohortAllW5 = getCohortStats(5);
assert.ok(cohortAllW5 && cohortAllW5.totalStudents === 200, "getCohortStats(5) must return aggregate stats");

const m01AlertsW5 = getMentorAlerts("M01", 5);
const m01AmberCount = m01AlertsW5.filter((a) => a.result.level === "amber").length;
assert.ok(m01AmberCount <= 5, `Mentor amber cap exceeded: ${m01AmberCount}`);

console.log("All Drishti scoring assertions passed:");
console.log(`- Priya DEMO-017 Week 5: level=${priyaW5.level}, overall=${priyaW5.overall}`);
console.log(`  Reasons: ${priyaW5.reasons.map((r) => r.text).join(" | ")}`);
console.log(`- academic_dip students checked: ${academicDipStudents.length} (0 alerts)`);
console.log(`- crisis students checked: ${crisisStudents.length} (all returned "crisis")`);
console.log(
  `- stable students reaching alert: ${stableFlaggedCount}/${stableStudents.length} (${stableFlagPct.toFixed(2)}%)`
);
console.log(`- M01 Week 5 alerts: ${m01AlertsW5.length} (amber=${m01AmberCount})`);
console.log(`- Cohort Week 5: avgAtt=${cohortAllW5.avgAttendancePct}%, avgSleep=${cohortAllW5.avgSleepHrs}h, needsCheckIn=${cohortAllW5.needsCheckInSharePct}%`);
