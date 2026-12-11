/**
 * Merges live browser-persisted check-ins, consent updates, and crisis events
 * onto simulated student records so all dashboards reflect real-time changes.
 */
export function applyStudentLiveState(
  student,
  { checkIns = [], consentByStudent = {}, crisisEvents = [] } = {}
) {
  if (!student) return null;

  const liveConsent = consentByStudent?.[student.id];
  const studentCheckIns = (checkIns || []).filter(
    (c) => c.studentId === student.id
  );
  const studentCrises = (crisisEvents || []).filter(
    (ev) => ev.studentId === student.id
  );

  if (
    !liveConsent &&
    studentCheckIns.length === 0 &&
    studentCrises.length === 0
  ) {
    return student;
  }

  const checkInByWeek = new Map();
  for (const entry of studentCheckIns) {
    checkInByWeek.set(entry.week, entry);
  }
  const crisisWeeks = new Set(studentCrises.map((ev) => ev.week));

  const mergedWeeks = (student.weeks || []).map((weekRow) => {
    const liveCheckIn = checkInByWeek.get(weekRow.week);
    const hasCrisis = crisisWeeks.has(weekRow.week);
    if (!liveCheckIn && !hasCrisis) return weekRow;

    return {
      ...weekRow,
      ...(liveCheckIn
        ? {
            who5: liveCheckIn.who5,
            sleepHrs: liveCheckIn.sleepHrs,
            someoneToTalk: liveCheckIn.someoneToTalk,
            worryChips: Array.isArray(liveCheckIn.worryChips)
              ? liveCheckIn.worryChips
              : weekRow.worryChips,
            note: liveCheckIn.note || weekRow.note || "",
            checkinSkipped: false,
            submittedAt: liveCheckIn.submittedAt || null,
          }
        : null),
      ...(hasCrisis ? { urgentHelp: true } : null),
    };
  });

  const versionParts = [
    ...studentCheckIns.map((c) => `${c.week}@${c.submittedAt || "1"}`),
    ...studentCrises.map((ev) => `c${ev.week}@${ev.time || "1"}`),
  ];

  return {
    ...student,
    consent: liveConsent
      ? { ...(student.consent || {}), ...liveConsent }
      : student.consent,
    weeks: mergedWeeks,
    _liveVersion: versionParts.join("|"),
  };
}

export function applyCohortLiveState(students, liveState) {
  return (students || []).map((s) => applyStudentLiveState(s, liveState));
}
