// Temporary scoring stub matching the shared engine API from the master prompt.
// Member 2 will replace this with the full 5-layer self-baseline scoring engine.
import studentsData from "../data/students.json";

const DEMO_017_WEEK5_STUB = {
  level: "amber",
  overall: 45,
  layers: {
    academic: { score: 60, declining: true },
    engagement: { score: 60, declining: true },
    financial: { score: 30, declining: false },
    wellbeing: { score: 60, declining: true },
    social: { score: 0, declining: false },
  },
  reasons: [
    { signal: "attendancePct", text: "Attendance 65% (usually 90%)" },
    { signal: "sleepHrs", text: "Sleeping about 4.5 hrs a night" },
    { signal: "submissionsMissed", text: "2 assignments missed in 3 weeks" },
  ],
};

const STEADY_STUB = {
  level: "none",
  overall: 0,
  layers: {
    academic: { score: 0, declining: false },
    engagement: { score: 0, declining: false },
    financial: { score: 0, declining: false },
    wellbeing: { score: 0, declining: false },
    social: { score: 0, declining: false },
  },
  reasons: [],
};

export function getStudents() {
  return studentsData;
}

export function getStudent(studentId) {
  return studentsData.find((s) => s.id === studentId) || null;
}

export function getMentees(mentorId) {
  return studentsData.filter((s) => s.mentorId === mentorId);
}

export function getBaseline(student, signal, week) {
  if (!student?.weeks || week <= 1) return null;
  const startWeek = Math.max(1, week - 4);
  const prior = student.weeks.filter(
    (w) =>
      w.week >= startWeek && w.week < week && typeof w[signal] === "number"
  );
  if (prior.length === 0) return null;
  const total = prior.reduce((sum, w) => sum + w[signal], 0);
  return Math.round((total / prior.length) * 10) / 10;
}

export function scoreWeek(student, week) {
  if (!student) return STEADY_STUB;
  const weekEntry = student.weeks?.find((w) => w.week === week);

  if (weekEntry?.urgentHelp) {
    return {
      level: "crisis",
      overall: 100,
      layers: {
        academic: { score: 60, declining: true },
        engagement: { score: 60, declining: true },
        financial: { score: 60, declining: true },
        wellbeing: { score: 100, declining: true },
        social: { score: 60, declining: true },
      },
      reasons: [
        { signal: "urgentHelp", text: "Requested immediate support" },
        { signal: "sleepHrs", text: "Sleeping about 4 hrs a night" },
        { signal: "someoneToTalk", text: "No one to talk to right now" },
      ],
    };
  }

  if (student.id === "DEMO-017" && week >= 5 && week <= 9) {
    return DEMO_017_WEEK5_STUB;
  }

  return STEADY_STUB;
}

export function getMentorAlerts(mentorId, week) {
  const mentees = getMentees(mentorId);
  return mentees
    .map((student) => ({ student, result: scoreWeek(student, week) }))
    .filter(({ result }) => result.level !== "none")
    .sort((a, b) => b.result.overall - a.result.overall);
}

export function getCohortStats(week, { branch, year } = {}) {
  const filtered = studentsData.filter((s) => {
    if (branch && s.branch !== branch) return false;
    if (year && s.year !== year) return false;
    return true;
  });
  return {
    week,
    totalStudents: filtered.length,
    flaggedCount: filtered.filter((s) => scoreWeek(s, week).level !== "none")
      .length,
  };
}
