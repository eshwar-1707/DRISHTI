/**
 * Drishti 5-layer self-baseline scoring engine.
 * Compares each student strictly against her own prior 4-week baseline.
 */
import studentsData from "../data/students.json";
import {
  LAYERS,
  LAYER_WEIGHTS,
  scoreCheckinSkipped,
  scoreDropPercentage,
  scoreFeesOverdue,
  scoreMidMark,
  scoreSleepHrs,
  scoreSomeoneToTalk,
  scoreSubmissionsMissed,
  scoreWho5,
  scoreWorryChips,
} from "./signals.js";

const AMBER_MENTOR_CAP = 5;
const MIN_COHORT_PRIVACY_SIZE = 10;

// Memoisation cache keyed by student id, week, and active consent flags
const scoreWeekCache = new Map();

function buildCacheKey(student, week) {
  const consentKey = LAYERS.map((l) =>
    student.consent?.[l] === false ? "0" : "1"
  ).join("");
  const liveSuffix = student._liveVersion ? `:${student._liveVersion}` : "";
  return `${student.id}:${week}:${consentKey}${liveSuffix}`;
}

export function getStudents() {
  return studentsData;
}

export function getStudent(studentId) {
  return studentsData.find((s) => s.id === studentId) || null;
}

export function getMentees(mentorId) {
  return studentsData.filter((s) => s.mentorId === mentorId);
}

/**
 * Mean of the previous 4 weeks for a numeric signal. Returns null when unavailable (e.g. Week 1).
 */
export function getBaseline(student, signal, week) {
  if (!student?.weeks || week <= 1) return null;
  const startWeek = Math.max(1, week - 4);
  const values = student.weeks
    .filter(
      (w) =>
        w.week >= startWeek && w.week < week && typeof w[signal] === "number"
    )
    .map((w) => w[signal]);

  if (values.length === 0) return null;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  return Math.round(mean * 10) / 10;
}

function getEmptyLayers(consent = {}) {
  const out = {};
  for (const layer of LAYERS) {
    out[layer] = {
      score: 0,
      declining: false,
      consented: consent[layer] !== false,
    };
  }
  return out;
}

function roundWhole(n) {
  return Math.round(n);
}

function formatHoursOneDecimal(hrs) {
  return Number(hrs).toFixed(1);
}

function evaluateSignals(student, week) {
  const weekData = student.weeks?.find((w) => w.week === week);
  if (!weekData) return null;

  const prevWeekData =
    week > 1 ? student.weeks?.find((w) => w.week === week - 1) : null;

  // --- Academic signals ---
  const attBaseline = getBaseline(student, "attendancePct", week);
  const attPts = scoreDropPercentage(weekData.attendancePct, attBaseline);

  const min3Week = Math.max(1, week - 2);
  const missed3 = student.weeks
    .filter((w) => w.week >= min3Week && w.week <= week)
    .reduce((sum, w) => sum + (w.submissionsMissed || 0), 0);
  const subPts = scoreSubmissionsMissed(missed3);

  // Most recent mid mark carried forward: Week 4 vs cgpa*10, Week 8 vs Week 4
  const mid1Week = student.weeks.find(
    (w) => w.week === 4 && typeof w.midMarkPct === "number"
  );
  const mid2Week = student.weeks.find(
    (w) => w.week === 8 && typeof w.midMarkPct === "number"
  );
  let midPts = 0;
  let midReason = null;

  if (week >= 8 && mid2Week) {
    const ref = mid1Week ? mid1Week.midMarkPct : (student.cgpa || 0) * 10;
    midPts = scoreMidMark(mid2Week.midMarkPct, ref);
    midReason = mid1Week
      ? `Mid-2: ${roundWhole(mid2Week.midMarkPct)}% (Mid-1: ${roundWhole(mid1Week.midMarkPct)}%)`
      : `Mid-2: ${roundWhole(mid2Week.midMarkPct)}%`;
  } else if (week >= 4 && mid1Week) {
    const ref = (student.cgpa || 0) * 10;
    midPts = scoreMidMark(mid1Week.midMarkPct, ref);
    midReason = `Mid-1: ${roundWhole(mid1Week.midMarkPct)}% (usually around ${roundWhole(ref)}%)`;
  }

  // --- Engagement signals ---
  const lmsBaseline = getBaseline(student, "lmsLogins", week);
  const lmsPts = scoreDropPercentage(weekData.lmsLogins, lmsBaseline);

  const libBaseline = getBaseline(student, "libraryVisits", week);
  const libPts = scoreDropPercentage(weekData.libraryVisits, libBaseline);

  // --- Financial & life signals ---
  const feePts = scoreFeesOverdue(weekData.feesOverdueDays);
  const worryPts = scoreWorryChips(weekData.worryChips);

  // --- Wellbeing signals (ordered with sleepHrs before who5 so literal sleep reason wins ties) ---
  const sleepPts = scoreSleepHrs(weekData.sleepHrs);
  const who5Pts = scoreWho5(weekData.who5);

  // --- Social signals ---
  const talkPts = scoreSomeoneToTalk(weekData.someoneToTalk);
  const skipPts = scoreCheckinSkipped(
    Boolean(weekData.checkinSkipped),
    Boolean(prevWeekData?.checkinSkipped)
  );

  const signalEntries = [
    {
      layer: "academic",
      signal: "attendancePct",
      points: attPts,
      text:
        attBaseline !== null
          ? `Attendance ${roundWhole(weekData.attendancePct)}% (usually ${roundWhole(attBaseline)}%)`
          : `Attendance ${roundWhole(weekData.attendancePct)}%`,
    },
    {
      layer: "academic",
      signal: "submissionsMissed",
      points: subPts,
      text: `${missed3} assignment${missed3 === 1 ? "" : "s"} missed in 3 weeks`,
    },
    {
      layer: "academic",
      signal: "midMarkPct",
      points: midPts,
      text: midReason || "Mid-exam marks steady",
    },
    {
      layer: "wellbeing",
      signal: "sleepHrs",
      points: sleepPts,
      text:
        typeof weekData.sleepHrs === "number"
          ? `Sleeping about ${formatHoursOneDecimal(weekData.sleepHrs)} hrs a night`
          : null,
    },
    {
      layer: "wellbeing",
      signal: "who5",
      points: who5Pts,
      text: "Weekly check-in wellbeing lower than usual",
    },
    {
      layer: "financial",
      signal: "feesOverdueDays",
      points: feePts,
      text: `Fees overdue by ${roundWhole(weekData.feesOverdueDays)} days`,
    },
    {
      layer: "financial",
      signal: "worryChips",
      points: worryPts,
      text: Array.isArray(weekData.worryChips) && weekData.worryChips.length > 0
        ? `Worries shared: ${weekData.worryChips.join(", ")}`
        : null,
    },
    {
      layer: "engagement",
      signal: "lmsLogins",
      points: lmsPts,
      text:
        lmsBaseline !== null
          ? `LMS logins ${roundWhole(weekData.lmsLogins)} this week (usually ${roundWhole(lmsBaseline)})`
          : `LMS logins ${roundWhole(weekData.lmsLogins)} this week`,
    },
    {
      layer: "engagement",
      signal: "libraryVisits",
      points: libPts,
      text:
        libBaseline !== null
          ? `Library visits ${roundWhole(weekData.libraryVisits)} this week (usually ${roundWhole(libBaseline)})`
          : `Library visits ${roundWhole(weekData.libraryVisits)} this week`,
    },
    {
      layer: "social",
      signal: "someoneToTalk",
      points: talkPts,
      text: "No one to talk to right now",
    },
    {
      layer: "social",
      signal: "checkinSkipped",
      points: skipPts,
      text:
        skipPts >= 60
          ? "Skipped weekly check-in 2 weeks in a row"
          : "Skipped this week's check-in",
    },
  ];

  return { weekData, signalEntries };
}

/**
 * Score a single student for a given week (1-12).
 * Memoised per student, week, and consent configuration.
 */
export function scoreWeek(student, week) {
  if (!student || !Array.isArray(student.weeks)) {
    return {
      level: "none",
      overall: 0,
      layers: getEmptyLayers(),
      reasons: [],
    };
  }

  const cacheKey = buildCacheKey(student, week);
  if (scoreWeekCache.has(cacheKey)) {
    return scoreWeekCache.get(cacheKey);
  }

  const evaluated = evaluateSignals(student, week);
  if (!evaluated) {
    const empty = {
      level: "none",
      overall: 0,
      layers: getEmptyLayers(student.consent),
      reasons: [],
    };
    scoreWeekCache.set(cacheKey, empty);
    return empty;
  }

  const { weekData, signalEntries } = evaluated;
  const consent = student.consent || {};
  const layers = {};
  let consentedWeightSum = 0;
  let weightedPointsSum = 0;
  let decliningLayerCount = 0;

  for (const layer of LAYERS) {
    const isConsented = consent[layer] !== false;
    if (!isConsented) {
      layers[layer] = { score: 0, declining: false, consented: false };
      continue;
    }

    const available = signalEntries.filter(
      (entry) => entry.layer === layer && typeof entry.points === "number"
    );

    if (available.length === 0) {
      layers[layer] = { score: 0, declining: false, consented: true };
      continue;
    }

    const avgScore =
      available.reduce((sum, entry) => sum + entry.points, 0) / available.length;
    const roundedScore = Math.round(avgScore);
    const declining = avgScore >= 40;

    layers[layer] = {
      score: roundedScore,
      declining,
      consented: true,
    };

    consentedWeightSum += LAYER_WEIGHTS[layer];
    weightedPointsSum += avgScore * LAYER_WEIGHTS[layer];
    if (declining) decliningLayerCount += 1;
  }

  // Renormalise over consented layers that have available signals
  const overall =
    consentedWeightSum > 0
      ? Math.round(weightedPointsSum / consentedWeightSum)
      : 0;

  // Crisis override works from Week 1 regardless of baseline
  let level = "none";
  if (weekData.urgentHelp) {
    level = "crisis";
  } else if (week >= 5) {
    if (decliningLayerCount >= 2 && overall >= 70) {
      level = "red";
    } else if (decliningLayerCount >= 2 && overall >= 40) {
      level = "amber";
    }
  }

  // Top 3 reasons: highest points first, tie-broken by higher layer weight
  const candidateReasons = signalEntries
    .filter(
      (entry) =>
        consent[entry.layer] !== false &&
        typeof entry.points === "number" &&
        entry.points > 0 &&
        entry.text
    )
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return LAYER_WEIGHTS[b.layer] - LAYER_WEIGHTS[a.layer];
    })
    .slice(0, 3)
    .map(({ signal, text }) => ({ signal, text }));

  if (weekData.urgentHelp) {
    candidateReasons.unshift({
      signal: "urgentHelp",
      text: "Requested immediate help",
    });
  }

  const result = {
    level,
    overall,
    layers,
    reasons: candidateReasons.slice(0, 3),
  };

  scoreWeekCache.set(cacheKey, result);
  return result;
}

/**
 * Returns sorted mentor alerts for a week.
 * Crisis and red alerts are never capped; amber alerts are capped at 5 per mentor per week (highest overall first).
 */
export function getMentorAlerts(mentorId, week, options = {}) {
  const mentees = Array.isArray(options?.mentees)
    ? options.mentees
    : getMentees(mentorId);
  const scored = mentees
    .map((student) => ({ student, result: scoreWeek(student, week) }))
    .filter(({ result }) => result.level !== "none");

  const crisis = scored
    .filter(({ result }) => result.level === "crisis")
    .sort((a, b) => b.result.overall - a.result.overall);

  const red = scored
    .filter(({ result }) => result.level === "red")
    .sort((a, b) => b.result.overall - a.result.overall);

  const amber = scored
    .filter(({ result }) => result.level === "amber")
    .sort((a, b) => b.result.overall - a.result.overall)
    .slice(0, AMBER_MENTOR_CAP);

  return [...crisis, ...red, ...amber];
}

function computeAggregateForWeek(group, week) {
  const attVals = [];
  const who5Vals = [];
  const sleepVals = [];
  let needsCheckInCount = 0;
  const byLevel = { amber: 0, red: 0, crisis: 0, none: 0 };

  for (const student of group) {
    const w = student.weeks?.find((item) => item.week === week);
    if (w) {
      if (typeof w.attendancePct === "number") attVals.push(w.attendancePct);
      if (typeof w.who5 === "number") who5Vals.push(w.who5);
      if (typeof w.sleepHrs === "number") sleepVals.push(w.sleepHrs);
    }
    const { level } = scoreWeek(student, week);
    byLevel[level] = (byLevel[level] || 0) + 1;
    if (level !== "none") needsCheckInCount += 1;
  }

  const mean = (arr) =>
    arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

  const avgAttRaw = mean(attVals);
  const avgWho5Raw = mean(who5Vals);
  const avgSleepRaw = mean(sleepVals);
  const shareRaw = (needsCheckInCount / group.length) * 100;

  return {
    avgAttendancePct: avgAttRaw !== null ? Math.round(avgAttRaw) : null,
    avgWho5: avgWho5Raw !== null ? Math.round(avgWho5Raw) : null,
    avgSleepHrs:
      avgSleepRaw !== null ? Math.round(avgSleepRaw * 10) / 10 : null,
    needsCheckInCount,
    needsCheckInSharePct: Math.round(shareRaw),
    byLevel,
  };
}

/**
 * Anonymous cohort statistics for Leadership view.
 * Returns null for any group smaller than 10 students to protect privacy.
 */
export function getCohortStats(week, { branch, year } = {}) {
  const group = studentsData.filter((s) => {
    if (branch && branch !== "All" && s.branch !== branch) return false;
    if (year && year !== "All" && Number(s.year) !== Number(year)) return false;
    return true;
  });

  if (group.length < MIN_COHORT_PRIVACY_SIZE) {
    return null;
  }

  const current = computeAggregateForWeek(group, week);
  const previous = week > 1 ? computeAggregateForWeek(group, week - 1) : null;

  const wowChange = previous
    ? {
        attendancePct:
          current.avgAttendancePct !== null && previous.avgAttendancePct !== null
            ? current.avgAttendancePct - previous.avgAttendancePct
            : null,
        who5:
          current.avgWho5 !== null && previous.avgWho5 !== null
            ? current.avgWho5 - previous.avgWho5
            : null,
        sleepHrs:
          current.avgSleepHrs !== null && previous.avgSleepHrs !== null
            ? Math.round((current.avgSleepHrs - previous.avgSleepHrs) * 10) / 10
            : null,
        needsCheckInSharePct:
          current.needsCheckInSharePct - previous.needsCheckInSharePct,
      }
    : null;

  return {
    week,
    totalStudents: group.length,
    ...current,
    wowChange,
  };
}
