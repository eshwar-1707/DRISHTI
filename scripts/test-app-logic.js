/**
 * Verification tests for Drishti authentication, support routing, and live-state scoring sync.
 */
import assert from "node:assert/strict";
import path from "node:path";
import { build } from "esbuild";

async function bundleAndImport(entryFile) {
  const result = await build({
    entryPoints: [path.resolve(entryFile)],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
  });
  const code = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
  return import(dataUrl);
}

async function runTests() {
  const auth = await bundleAndImport("src/auth/auth.js");
  const routing = await bundleAndImport("src/engine/routing.js");
  const scoring = await bundleAndImport("src/engine/scoring.js");
  const liveState = await bundleAndImport("src/engine/liveState.js");

  // 1. Authentication checks (Student, Mentor, Counsellor + rejections)
  assert.equal(auth.authenticateUser("DEMO-017", "student123").ok, true);
  assert.equal(auth.authenticateUser("priya@drishti.edu", "student123").user.id, "DEMO-017");
  assert.equal(auth.authenticateUser("M01", "mentor123").user.role, "mentor");
  assert.equal(auth.authenticateUser("lakshmi.rao@drishti.edu", "mentor123").user.id, "M01");
  assert.equal(auth.authenticateUser("counsellor@drishti.edu", "counsellor123").user.role, "counsellor");
  assert.equal(auth.authenticateUser("DEMO-017", "badpass").ok, false);
  assert.equal(auth.authenticateUser("M01", "badpass").ok, false);
  assert.equal(auth.authenticateUser("NO-SUCH-ID", "student123").ok, false);

  // 2. Support routing checks
  const priya = scoring.getStudent("DEMO-017");
  const priyaRes = scoring.scoreWeek(priya, 5);
  const suggestions = routing.getSupportSuggestions(priya, priyaRes, 5, "Worried about hostel mess");
  assert.ok(suggestions.some((s) => s.department === "Student Counsellor"));
  assert.ok(suggestions.some((s) => s.department === "Subject Faculty / Remedial Classes"));
  if (priya.hosteller) {
    assert.ok(suggestions.some((s) => s.department === "Hostel Warden"));
  }
  assert.equal(routing.getRecommendedRoute(priya, { level: "crisis" }).priority, "immediate");

  // 3. Live-state check-in + consent + crisis overlay isolation
  const baseRes = scoring.scoreWeek(priya, 5);
  const updatedPriya = liveState.applyStudentLiveState(priya, {
    checkIns: [
      {
        studentId: "DEMO-017",
        week: 5,
        who5: 16,
        sleepHrs: 4,
        someoneToTalk: false,
        worryChips: ["Exams", "Money"],
        note: "Struggling before midterms",
        submittedAt: "2026-12-11T21:25:00.000Z",
      },
    ],
  });
  const liveRes = scoring.scoreWeek(updatedPriya, 5);
  assert.ok(liveRes.overall > baseRes.overall, "Live check-in should update scoreWeek output");
  assert.equal(scoring.scoreWeek(priya, 5).overall, baseRes.overall, "Cached baseline must stay isolated");

  const crisisPriya = liveState.applyStudentLiveState(priya, {
    crisisEvents: [{ studentId: "DEMO-017", week: 5, time: "2026-12-11T21:30:00.000Z" }],
  });
  assert.equal(scoring.scoreWeek(crisisPriya, 5).level, "crisis");

  console.log("All Drishti auth, routing, and live-state assertions passed.");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
