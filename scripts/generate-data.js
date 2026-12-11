/**
 * Deterministic seeded data generator for Drishti.
 * Generates src/data/mentors.json (5 mentors) and src/data/students.json (200 students, 12 weeks).
 * Run: node scripts/generate-data.js
 */
import fs from "node:fs";
import path from "node:path";

// Seeded PRNG (mulberry32, seed 2026) so output is identical on every run
function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(2026);
const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

const MENTORS = [
  { id: "M01", name: "Mrs. Lakshmi Rao", department: "CSE" },
  { id: "M02", name: "Mr. Srinivas Kulkarni", department: "ECE" },
  { id: "M03", name: "Dr. Ananya Sharma", department: "IT" },
  { id: "M04", name: "Mr. Karthik Reddy", department: "AIML" },
  { id: "M05", name: "Mrs. Padma Nair", department: "CSD" },
];

const BRANCHES = ["CSE", "ECE", "IT", "AIML", "CSD"];
const SECTIONS = ["A", "B", "C"];

const FIRST_NAMES = [
  "Aarav", "Aditi", "Akash", "Ananya", "Anirudh", "Anjali", "Arjun", "Aryan",
  "Bhavana", "Chaitanya", "Deepak", "Deepika", "Devika", "Divya", "Esha",
  "Gaurav", "Gayathri", "Harish", "Harshita", "Ishaan", "Janhavi", "Karthik",
  "Kavya", "Keerthi", "Kiran", "Kriti", "Lakshmi", "Madhav", "Manasa", "Meghana",
  "Mihir", "Nandini", "Nikhil", "Nisha", "Nithin", "Pallavi", "Pranav", "Prashanth",
  "Pooja", "Rahul", "Rakesh", "Rashmi", "Revathi", "Rishabh", "Rohan", "Sahithi",
  "Sai", "Saketh", "Sameer", "Sandeep", "Sanjana", "Shruti", "Siddharth",
  "Sneha", "Soumya", "Sravani", "Sreya", "Subham", "Swathi", "Tanvi", "Tarun",
  "Tejas", "Vaishnavi", "Varun", "Vamsi", "Vidya", "Vikram", "Vinay", "Vivek", "Yash",
];

const LAST_NAMES = [
  "Reddy", "Rao", "Sharma", "Verma", "Nair", "Menon", "Iyer", "Subramanian",
  "Kulkarni", "Deshmukh", "Patil", "Joshi", "Patel", "Shah", "Mehta", "Desai",
  "Gupta", "Agarwal", "Mishra", "Tiwari", "Singh", "Kaur", "Chatterjee", "Banerjee",
  "Bose", "Das", "Mohanty", "Patnaik", "Choudhary", "Naidu", "Goud", "Raju",
  "Bhat", "Hegde", "Shetty", "Kamble", "Pawar", "Bhattacharya", "Sen", "Prasad",
];

function buildName(index) {
  const first = FIRST_NAMES[(index * 7 + randInt(0, FIRST_NAMES.length - 1)) % FIRST_NAMES.length];
  const last = LAST_NAMES[(index * 11 + randInt(0, LAST_NAMES.length - 1)) % LAST_NAMES.length];
  return `${first} ${last}`;
}

function buildPriyaReddy() {
  // Hand-crafted DEMO-017: first alert is amber in Week 5 with exact 3 stub reasons,
  // Mid-2 drops from 82 (Week 4) to 60 (Week 8), noSystemCrisisWeek = 9.
  const weeks = [
    { week: 1, attendancePct: 92, submissionsMissed: 0, midMarkPct: null, lmsLogins: 6, libraryVisits: 3, feesOverdueDays: 0, worryChips: [], who5: 76, sleepHrs: 7.0, someoneToTalk: true, checkinSkipped: false, urgentHelp: false },
    { week: 2, attendancePct: 91, submissionsMissed: 0, midMarkPct: null, lmsLogins: 6, libraryVisits: 3, feesOverdueDays: 0, worryChips: [], who5: 72, sleepHrs: 7.0, someoneToTalk: true, checkinSkipped: false, urgentHelp: false },
    { week: 3, attendancePct: 89, submissionsMissed: 0, midMarkPct: null, lmsLogins: 6, libraryVisits: 3, feesOverdueDays: 0, worryChips: [], who5: 68, sleepHrs: 6.5, someoneToTalk: true, checkinSkipped: false, urgentHelp: false },
    { week: 4, attendancePct: 88, submissionsMissed: 1, midMarkPct: 82, lmsLogins: 6, libraryVisits: 3, feesOverdueDays: 0, worryChips: ["Exams"], who5: 60, sleepHrs: 6.0, someoneToTalk: true, checkinSkipped: false, urgentHelp: false },
    { week: 5, attendancePct: 65, submissionsMissed: 1, midMarkPct: null, lmsLogins: 4, libraryVisits: 2, feesOverdueDays: 0, worryChips: ["Exams", "Homesickness"], who5: 44, sleepHrs: 4.5, someoneToTalk: false, checkinSkipped: false, urgentHelp: false },
    { week: 6, attendancePct: 60, submissionsMissed: 1, midMarkPct: null, lmsLogins: 3, libraryVisits: 1, feesOverdueDays: 0, worryChips: ["Exams", "Placements"], who5: 40, sleepHrs: 4.5, someoneToTalk: false, checkinSkipped: false, urgentHelp: false },
    { week: 7, attendancePct: 56, submissionsMissed: 1, midMarkPct: null, lmsLogins: 2, libraryVisits: 1, feesOverdueDays: 0, worryChips: null, who5: null, sleepHrs: null, someoneToTalk: null, checkinSkipped: true, urgentHelp: false },
    { week: 8, attendancePct: 52, submissionsMissed: 2, midMarkPct: 60, lmsLogins: 2, libraryVisits: 0, feesOverdueDays: 0, worryChips: ["Exams", "Homesickness"], who5: 32, sleepHrs: 4.0, someoneToTalk: false, checkinSkipped: false, urgentHelp: false },
    { week: 9, attendancePct: 30, submissionsMissed: 2, midMarkPct: null, lmsLogins: 1, libraryVisits: 0, feesOverdueDays: 0, worryChips: ["Exams", "Health"], who5: 24, sleepHrs: 4.0, someoneToTalk: false, checkinSkipped: false, urgentHelp: false },
    { week: 10, attendancePct: 68, submissionsMissed: 0, midMarkPct: null, lmsLogins: 4, libraryVisits: 2, feesOverdueDays: 0, worryChips: ["Exams"], who5: 48, sleepHrs: 5.5, someoneToTalk: true, checkinSkipped: false, urgentHelp: false },
    { week: 11, attendancePct: 78, submissionsMissed: 0, midMarkPct: null, lmsLogins: 5, libraryVisits: 2, feesOverdueDays: 0, worryChips: [], who5: 60, sleepHrs: 6.5, someoneToTalk: true, checkinSkipped: false, urgentHelp: false },
    { week: 12, attendancePct: 86, submissionsMissed: 0, midMarkPct: null, lmsLogins: 6, libraryVisits: 3, feesOverdueDays: 0, worryChips: [], who5: 68, sleepHrs: 7.0, someoneToTalk: true, checkinSkipped: false, urgentHelp: false },
  ];

  return {
    id: "DEMO-017",
    name: "Priya Reddy",
    branch: "CSE",
    year: 3,
    section: "A",
    hosteller: true,
    mentorId: "M01",
    cgpa: 8.6,
    backlogs: 0,
    story: "withdrawal",
    consent: {
      academic: true,
      engagement: true,
      financial: true,
      wellbeing: true,
      social: true,
    },
    noSystemCrisisWeek: 9,
    weeks,
  };
}

function generateStudentWeeks({ story, cgpa, forcedStartWeek = null, forcedCrisisWeek = null }) {
  // Personal healthy baseline
  const baseAtt = randInt(82, 95);
  const baseLms = randInt(5, 8);
  const baseLib = randInt(2, 4);
  const baseWho5 = randInt(68, 84);
  const baseSleep = 6.5 + randInt(0, 2) * 0.5; // 6.5, 7.0, or 7.5
  const mid1Base = clamp(Math.round(cgpa * 10 + randInt(-4, 4)), 52, 96);

  const startWeek = forcedStartWeek ?? randInt(3, 6);
  const crisisWeek =
    story === "crisis"
      ? forcedCrisisWeek ?? clamp(startWeek + randInt(1, 3), startWeek + 1, 10)
      : null;

  const withdrawalChip = rng() < 0.5 ? "Family" : "Placements";
  const weeks = [];
  let prevSkipped = false;

  for (let week = 1; week <= 12; week++) {
    const inDecline = story !== "stable" && week >= startWeek;
    const stepsIntoDecline = inDecline ? week - startWeek : 0;

    // Gentle recovery after Week 10 for demo arc realism
    const recoveryFactor = week >= 10 && story !== "stable" ? 0.45 : 1.0;

    let attendancePct = clamp(baseAtt + randInt(-2, 2), 68, 98);
    let submissionsMissed = 0;
    let midMarkPct = null;
    let lmsLogins = clamp(baseLms + randInt(-1, 1), 3, 10);
    let libraryVisits = clamp(baseLib + (rng() < 0.2 ? -1 : 0), 1, 5);
    let feesOverdueDays = 0;
    let worryChips = [];
    let who5 = clamp(baseWho5 + randInt(-4, 4), 56, 92);
    let sleepHrs = clamp(Math.round((baseSleep + (rng() < 0.25 ? -0.5 : 0)) * 2) / 2, 5.5, 8.5);
    let someoneToTalk = true;
    let checkinSkipped = false;
    let urgentHelp = false;

    // Occasional skipped check-in (never 2 in a row for stable so stable stays quiet)
    if (story === "stable") {
      if (week >= 4 && !prevSkipped && rng() < 0.04) {
        checkinSkipped = true;
      }
      if (week === 4) midMarkPct = mid1Base;
      if (week === 8) midMarkPct = clamp(mid1Base + randInt(-4, 4), 50, 96);
    } else if (story === "academic_dip") {
      // ONLY academic signals fall; all other 4 layers stay strictly healthy
      if (inDecline) {
        const dropPct = clamp(0.18 + stepsIntoDecline * 0.08, 0.18, 0.45) * recoveryFactor;
        attendancePct = clamp(Math.round(baseAtt * (1 - dropPct)), 45, 80);
        submissionsMissed = week >= 10 ? 0 : stepsIntoDecline >= 1 ? randInt(1, 2) : 1;
      }
      if (week === 4) {
        midMarkPct = inDecline ? clamp(Math.round(mid1Base * 0.8), 35, 85) : mid1Base;
      }
      if (week === 8) {
        midMarkPct = clamp(Math.round(mid1Base * 0.72), 35, 78);
      }
      // Keep non-academic signals steady so 2nd layer never declines
      lmsLogins = baseLms;
      libraryVisits = baseLib;
      feesOverdueDays = 0;
      worryChips = [];
      who5 = baseWho5;
      sleepHrs = baseSleep;
      someoneToTalk = true;
      checkinSkipped = false;
    } else if (story === "withdrawal") {
      if (inDecline) {
        const drop = clamp(0.10 + stepsIntoDecline * 0.16, 0.10, 0.72) * recoveryFactor;
        attendancePct = clamp(Math.round(baseAtt * (1 - drop)), 24, 84);
        lmsLogins = clamp(Math.round(baseLms * (1 - drop)), 0, baseLms);
        libraryVisits = clamp(Math.round(baseLib * (1 - drop)), 0, baseLib);
        submissionsMissed = week >= 10 ? 0 : stepsIntoDecline >= 2 ? 2 : stepsIntoDecline >= 1 ? 1 : 0;
        who5 = week >= 10 ? 52 : clamp(52 - stepsIntoDecline * 7, 20, 50);
        sleepHrs = week >= 10 ? 5.5 : 4.5;
        worryChips = week >= 10 ? [] : [withdrawalChip, "Exams"];
        someoneToTalk = week >= 10 ? true : stepsIntoDecline >= 2 ? false : true;
        if (stepsIntoDecline >= 4 && week < 10 && rng() < 0.2) {
          checkinSkipped = true;
        }
      }
      if (week === 4) midMarkPct = mid1Base;
      if (week === 8) midMarkPct = clamp(Math.round(mid1Base * 0.70), 35, 80);
    } else if (story === "financial") {
      // Fees overdue from about week 3, Money chip, then attendance drops
      if (week >= 3 && week < 10) {
        feesOverdueDays = 30 + (week - 3) * 7;
        worryChips = week >= startWeek + 2 ? ["Money", "Family"] : ["Money"];
      }
      if (inDecline) {
        const drop = clamp(0.10 + stepsIntoDecline * 0.16, 0.10, 0.70) * recoveryFactor;
        attendancePct = clamp(Math.round(baseAtt * (1 - drop)), 25, 84);
        submissionsMissed = week >= 10 ? 0 : stepsIntoDecline >= 2 ? 2 : stepsIntoDecline >= 1 ? 1 : 0;
        lmsLogins = clamp(Math.round(baseLms * (1 - drop)), 0, baseLms);
        libraryVisits = clamp(Math.round(baseLib * (1 - drop)), 0, baseLib);
        who5 = week >= 10 ? 54 : clamp(50 - stepsIntoDecline * 7, 22, 50);
        sleepHrs = week >= 10 ? 6.0 : 4.5;
        someoneToTalk = week >= 10 ? true : stepsIntoDecline >= 2 ? false : true;
      }
      if (week === 4) midMarkPct = mid1Base;
      if (week === 8) midMarkPct = clamp(Math.round(mid1Base * 0.72), 38, 82);
    } else if (story === "placement") {
      // 3rd/4th years only: Placements chip, WHO-5 & sleep fall, Mid-2 drops
      if (inDecline) {
        const drop = clamp(0.10 + stepsIntoDecline * 0.15, 0.10, 0.68) * recoveryFactor;
        worryChips = week >= 10 ? [] : ["Placements", "Exams"];
        who5 = week >= 10 ? 56 : clamp(50 - stepsIntoDecline * 7, 20, 50);
        sleepHrs = week >= 10 ? 6.0 : 4.5;
        attendancePct = clamp(Math.round(baseAtt * (1 - drop)), 28, 84);
        submissionsMissed = week >= 10 ? 0 : stepsIntoDecline >= 2 ? 2 : stepsIntoDecline >= 1 ? 1 : 0;
        lmsLogins = clamp(Math.round(baseLms * (1 - drop)), 0, baseLms);
        libraryVisits = clamp(Math.round(baseLib * (1 - drop)), 0, baseLib);
        someoneToTalk = week >= 10 ? true : stepsIntoDecline >= 2 ? false : true;
      }
      if (week === 4) midMarkPct = mid1Base;
      if (week === 8) midMarkPct = clamp(Math.round(mid1Base * 0.68), 34, 78);
    } else if (story === "crisis") {
      if (inDecline) {
        const drop = clamp(0.16 + stepsIntoDecline * 0.17, 0.16, 0.74) * recoveryFactor;
        attendancePct = clamp(Math.round(baseAtt * (1 - drop)), 22, 82);
        submissionsMissed = week >= 10 ? 0 : 2;
        lmsLogins = clamp(Math.round(baseLms * (1 - drop)), 0, baseLms);
        libraryVisits = clamp(Math.round(baseLib * (1 - drop)), 0, baseLib);
        who5 = week >= 10 ? 54 : clamp(44 - stepsIntoDecline * 8, 16, 44);
        sleepHrs = week >= 10 ? 6.0 : 4.0;
        someoneToTalk = week >= 10;
        worryChips = week >= 10 ? [] : ["Family", "Health"];
      }
      if (week === crisisWeek) {
        urgentHelp = true;
      } else if (inDecline && week > crisisWeek && week < 10 && rng() < 0.3) {
        checkinSkipped = true;
      }
      if (week === 4) midMarkPct = mid1Base;
      if (week === 8) midMarkPct = clamp(Math.round(mid1Base * 0.65), 30, 74);
    }

    prevSkipped = checkinSkipped;

    weeks.push({
      week,
      attendancePct,
      submissionsMissed,
      midMarkPct,
      lmsLogins,
      libraryVisits,
      feesOverdueDays,
      worryChips: checkinSkipped ? null : worryChips,
      who5: checkinSkipped ? null : who5,
      sleepHrs: checkinSkipped ? null : sleepHrs,
      someoneToTalk: checkinSkipped ? null : someoneToTalk,
      checkinSkipped,
      urgentHelp,
    });
  }

  return {
    weeks,
    noSystemCrisisWeek:
      story === "stable"
        ? undefined
        : story === "crisis"
          ? clamp(crisisWeek + 1, 6, 11)
          : clamp(startWeek + 4, 7, 11),
  };
}

// --- Scoring evaluator for the summary printout (mirrors master prompt rules) ---
const WEIGHTS = {
  academic: 0.25,
  wellbeing: 0.25,
  financial: 0.2,
  engagement: 0.15,
  social: 0.15,
};

function dropPoints(current, baseline) {
  if (baseline === null || baseline <= 0 || current === null) return 0;
  const drop = (baseline - current) / baseline;
  if (drop >= 0.5) return 100;
  if (drop >= 0.25) return 60;
  if (drop >= 0.1) return 30;
  return 0;
}

function getBaseline(student, signal, week) {
  if (week <= 1) return null;
  const start = Math.max(1, week - 4);
  const vals = student.weeks
    .filter((w) => w.week >= start && w.week < week && typeof w[signal] === "number")
    .map((w) => w[signal]);
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function scoreWeekSummary(student, week) {
  const cur = student.weeks.find((w) => w.week === week);
  if (!cur) return "none";
  if (cur.urgentHelp) return "crisis";
  if (week < 5) return "none";

  const attPts = dropPoints(cur.attendancePct, getBaseline(student, "attendancePct", week));
  const missed3 = student.weeks
    .filter((w) => w.week >= Math.max(1, week - 2) && w.week <= week)
    .reduce((s, w) => s + (w.submissionsMissed || 0), 0);
  const subPts = missed3 === 0 ? 0 : missed3 === 1 ? 30 : missed3 === 2 ? 60 : 100;

  // Most recent mid exam carried forward
  let midPts = 0;
  if (week >= 8) {
    const w4 = student.weeks.find((w) => w.week === 4)?.midMarkPct;
    const w8 = student.weeks.find((w) => w.week === 8)?.midMarkPct;
    if (typeof w4 === "number" && typeof w8 === "number" && w4 > 0) {
      const drop = (w4 - w8) / w4;
      midPts = drop >= 0.3 ? 100 : drop >= 0.15 ? 60 : 0;
    }
  } else if (week >= 4) {
    const w4 = student.weeks.find((w) => w.week === 4)?.midMarkPct;
    const ref = student.cgpa * 10;
    if (typeof w4 === "number" && ref > 0) {
      const drop = (ref - w4) / ref;
      midPts = drop >= 0.3 ? 100 : drop >= 0.15 ? 60 : 0;
    }
  }

  const academicScore = (attPts + subPts + midPts) / 3;
  const engagementScore =
    (dropPoints(cur.lmsLogins, getBaseline(student, "lmsLogins", week)) +
      dropPoints(cur.libraryVisits, getBaseline(student, "libraryVisits", week))) /
    2;

  const feePts = cur.feesOverdueDays >= 30 ? 60 : 0;
  const finSignals = [feePts];
  if (Array.isArray(cur.worryChips)) {
    finSignals.push(cur.worryChips.length === 0 ? 0 : cur.worryChips.length === 1 ? 30 : 60);
  }
  const financialScore = finSignals.reduce((a, b) => a + b, 0) / finSignals.length;

  const wbSignals = [];
  if (typeof cur.who5 === "number") {
    wbSignals.push(cur.who5 <= 28 ? 100 : cur.who5 <= 50 ? 60 : 0);
  }
  if (typeof cur.sleepHrs === "number") {
    wbSignals.push(cur.sleepHrs < 5 ? 60 : 0);
  }
  const wellbeingScore =
    wbSignals.length > 0 ? wbSignals.reduce((a, b) => a + b, 0) / wbSignals.length : null;

  const prevSkipped = student.weeks.find((w) => w.week === week - 1)?.checkinSkipped;
  const skipPts = cur.checkinSkipped ? (prevSkipped ? 60 : 30) : 0;
  const socSignals = [skipPts];
  if (typeof cur.someoneToTalk === "boolean") {
    socSignals.push(cur.someoneToTalk ? 0 : 60);
  }
  const socialScore = socSignals.reduce((a, b) => a + b, 0) / socSignals.length;

  const layerScores = {
    academic: academicScore,
    engagement: engagementScore,
    financial: financialScore,
    wellbeing: wellbeingScore,
    social: socialScore,
  };

  let weightSum = 0;
  let weightedTotal = 0;
  let decliningCount = 0;

  for (const [layer, score] of Object.entries(layerScores)) {
    if (student.consent[layer] && typeof score === "number") {
      weightSum += WEIGHTS[layer];
      weightedTotal += score * WEIGHTS[layer];
      if (score >= 40) decliningCount++;
    }
  }

  const overall = weightSum > 0 ? weightedTotal / weightSum : 0;
  if (decliningCount >= 2 && overall >= 70) return "red";
  if (decliningCount >= 2 && overall >= 40) return "amber";
  return "none";
}

// --- Build 200 students (40 per mentor) ---
// Target total story counts: 140 stable (70%), 16 withdrawal (8%), 12 financial (6%),
// 12 placement (6%), 12 academic_dip (6%), 8 crisis (4%).
// M01 gets: Priya (withdrawal, Wk 5 amber), 3 other Week 5 alerts (withdrawal/financial/placement starting Wk 3),
// 1 academic_dip, 1 crisis (urgentHelp in Wk 6), and 34 stable mentees.
const M01_STORIES = [
  { story: "withdrawal", slot: "priya" },
  { story: "withdrawal", forcedStartWeek: 3 },
  { story: "financial", forcedStartWeek: 3 },
  { story: "placement", forcedStartWeek: 3 },
  { story: "academic_dip", forcedStartWeek: 4 },
  { story: "crisis", forcedStartWeek: 4, forcedCrisisWeek: 6 },
  ...Array.from({ length: 34 }, () => ({ story: "stable" })),
];

const remainingPool = [
  ...Array.from({ length: 14 }, () => "withdrawal"),
  ...Array.from({ length: 11 }, () => "financial"),
  ...Array.from({ length: 11 }, () => "placement"),
  ...Array.from({ length: 11 }, () => "academic_dip"),
  ...Array.from({ length: 7 }, () => "crisis"),
  ...Array.from({ length: 106 }, () => "stable"),
];

// Deterministic Fisher-Yates shuffle for remaining 160 students
for (let i = remainingPool.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1));
  [remainingPool[i], remainingPool[j]] = [remainingPool[j], remainingPool[i]];
}

const students = [];
let poolCursor = 0;

for (let mIdx = 0; mIdx < MENTORS.length; mIdx++) {
  const mentor = MENTORS[mIdx];
  for (let slot = 0; slot < 40; slot++) {
    const num = mIdx * 40 + slot + 1;
    const id = `DEMO-${String(num).padStart(3, "0")}`;

    // Place Priya Reddy at DEMO-017 inside M01
    if (id === "DEMO-017") {
      students.push(buildPriyaReddy());
      continue;
    }

    let spec;
    if (mentor.id === "M01") {
      // Slot 16 corresponds to DEMO-017 (Priya), so map non-Priya slots cleanly
      const m01Idx = slot < 16 ? slot + 1 : slot;
      spec = M01_STORIES[m01Idx];
    } else {
      spec = { story: remainingPool[poolCursor++] };
    }

    const story = spec.story;
    const branch = mentor.id === "M01" ? "CSE" : BRANCHES[(num + mIdx) % BRANCHES.length];
    const year =
      mentor.id === "M01"
        ? 3
        : story === "placement"
          ? randInt(3, 4)
          : randInt(1, 4);
    const section = SECTIONS[num % SECTIONS.length];
    const hosteller = rng() < 0.55;
    const cgpa = Number((6.4 + rng() * 3.1).toFixed(1));
    const backlogs = story === "stable" ? 0 : cgpa < 7.0 ? randInt(0, 2) : 0;

    const { weeks, noSystemCrisisWeek } = generateStudentWeeks({
      story,
      cgpa,
      forcedStartWeek: spec.forcedStartWeek ?? null,
      forcedCrisisWeek: spec.forcedCrisisWeek ?? null,
    });

    const studentObj = {
      id,
      name: buildName(num),
      branch,
      year,
      section,
      hosteller,
      mentorId: mentor.id,
      cgpa,
      backlogs,
      story,
      consent: {
        academic: true,
        engagement: true,
        financial: true,
        wellbeing: true,
        social: true,
      },
      weeks,
    };

    if (noSystemCrisisWeek !== undefined) {
      studentObj.noSystemCrisisWeek = noSystemCrisisWeek;
    }

    students.push(studentObj);
  }
}

// Write JSON files
const dataDir = path.resolve("src/data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(
  path.join(dataDir, "mentors.json"),
  JSON.stringify(MENTORS, null, 2) + "\n"
);
fs.writeFileSync(
  path.join(dataDir, "students.json"),
  JSON.stringify(students, null, 2) + "\n"
);

// Print summary: counts per story and alerts per week by level
const storyCounts = {};
for (const s of students) {
  storyCounts[s.story] = (storyCounts[s.story] || 0) + 1;
}

console.log(`Generated ${students.length} students across ${MENTORS.length} mentors.`);
console.log("\nCounts per story:");
for (const [story, count] of Object.entries(storyCounts)) {
  console.log(`  ${story}: ${count}`);
}

console.log("\nAlerts per week by level:");
for (let week = 1; week <= 12; week++) {
  const counts = { amber: 0, red: 0, crisis: 0 };
  for (const s of students) {
    const level = scoreWeekSummary(s, week);
    if (level !== "none") counts[level]++;
  }
  console.log(
    `  Week ${String(week).padStart(2, " ")}: amber=${counts.amber}, red=${counts.red}, crisis=${counts.crisis}`
  );
}
