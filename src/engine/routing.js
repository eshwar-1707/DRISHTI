/**
 * Support routing rules for Drishti.
 * Maps worry chips, alert reasons, and student context into ordered support suggestions.
 */

const DEPARTMENT_CATALOG = {
  counsellor: {
    department: "Student Counsellor",
    defaultWhy: "Wellbeing, emotional, or family-related strain detected",
    nextStep: "Book a confidential 1-on-1 slot (priority within 48 hours if urgent)",
  },
  academic: {
    department: "Subject Faculty / Remedial Classes",
    defaultWhy: "Attendance, assignments, or mid-exam pattern dipped",
    nextStep: "Connect student with subject faculty or a peer remedial session",
  },
  financial: {
    department: "Fee & Scholarship Desk",
    defaultWhy: "Fee due status or financial worry noted",
    nextStep: "Arrange a quiet conversation on instalments or scholarships",
  },
  tpCell: {
    department: "T&P Cell Mentoring",
    defaultWhy: "Placement preparation worry shared",
    nextStep: "Schedule a mock interview or resume mentoring check-in",
  },
  warden: {
    department: "Hostel Warden",
    defaultWhy: "Hostel-related note raised by a hosteller",
    nextStep: "Coordinate quietly with the hostel warden for room or mess support",
  },
};

/**
 * Returns ordered support suggestions: [{ department, why, nextStep }].
 */
export function getSupportSuggestions(student, result, week, extraNote = "") {
  if (!student) return [];

  const weekData = student.weeks?.find((w) => w.week === week) || {};
  const worryChips = Array.isArray(weekData.worryChips)
    ? weekData.worryChips
    : [];
  const reasons = Array.isArray(result?.reasons) ? result.reasons : [];
  const reasonSignals = new Set(reasons.map((r) => r.signal));

  const combinedNotes = [extraNote, weekData.note || ""]
    .filter(Boolean)
    .join(" ");

  const suggestions = [];
  const seen = new Set();

  function addSuggestion(entry, whyOverride) {
    if (seen.has(entry.department)) return;
    seen.add(entry.department);
    suggestions.push({
      department: entry.department,
      why: whyOverride || entry.defaultWhy,
      nextStep: entry.nextStep,
    });
  }

  // 1. Urgent / Wellbeing / Family / Homesickness / Health -> Student Counsellor
  const counsellorChips = worryChips.filter((c) =>
    ["Family", "Homesickness", "Health"].includes(c)
  );
  const hasWellbeingReason =
    result?.level === "crisis" ||
    result?.level === "red" ||
    reasonSignals.has("urgentHelp") ||
    reasonSignals.has("sleepHrs") ||
    reasonSignals.has("who5") ||
    reasonSignals.has("someoneToTalk") ||
    Boolean(result?.layers?.wellbeing?.declining) ||
    Boolean(result?.layers?.social?.declining);

  if (counsellorChips.length > 0 || hasWellbeingReason) {
    const whyParts = [];
    if (counsellorChips.length > 0) {
      whyParts.push(`Shared worry: ${counsellorChips.join(", ")}`);
    }
    if (reasonSignals.has("sleepHrs")) {
      whyParts.push("Sleep dropped below usual");
    }
    if (reasonSignals.has("someoneToTalk")) {
      whyParts.push("Reported having no one to talk to");
    }
    if (result?.level === "crisis" || result?.level === "red") {
      whyParts.push("High-priority support recommended");
    }
    addSuggestion(DEPARTMENT_CATALOG.counsellor, whyParts.join(" · "));
  }

  // 2. Hosteller with hostel-related notes -> Warden
  const hasHostelNote = /\b(hostel|room|roommate|mess|warden|dorm|curfew)\b/i.test(
    combinedNotes
  );
  if (student.hosteller && hasHostelNote) {
    addSuggestion(
      DEPARTMENT_CATALOG.warden,
      "Hosteller mentioned a hostel-related note"
    );
  }

  // 3. Academic reasons -> Subject faculty or remedial classes
  const hasAcademicReason =
    reasonSignals.has("attendancePct") ||
    reasonSignals.has("submissionsMissed") ||
    reasonSignals.has("midMarkPct") ||
    worryChips.includes("Exams") ||
    Boolean(result?.layers?.academic?.declining);

  if (hasAcademicReason) {
    const whyParts = [];
    if (reasonSignals.has("attendancePct")) whyParts.push("Attendance slipped");
    if (reasonSignals.has("submissionsMissed")) {
      whyParts.push("Assignments missed");
    }
    if (reasonSignals.has("midMarkPct")) whyParts.push("Mid-exam marks dropped");
    if (worryChips.includes("Exams")) whyParts.push("Exams worry selected");
    addSuggestion(DEPARTMENT_CATALOG.academic, whyParts.join(" · "));
  }

  // 4. Money or overdue fees -> Fee and scholarship desk
  const overdueDays = weekData.feesOverdueDays || 0;
  if (
    worryChips.includes("Money") ||
    overdueDays >= 30 ||
    reasonSignals.has("feesOverdueDays")
  ) {
    const whyParts = [];
    if (overdueDays > 0) whyParts.push(`Fees overdue by ${overdueDays} days`);
    if (worryChips.includes("Money")) whyParts.push("Money worry selected");
    addSuggestion(DEPARTMENT_CATALOG.financial, whyParts.join(" · "));
  }

  // 5. Placements -> T&P cell mentoring
  if (worryChips.includes("Placements")) {
    addSuggestion(
      DEPARTMENT_CATALOG.tpCell,
      "Placements worry selected in check-in"
    );
  }

  return suggestions;
}

export function getAllSupportDepartments() {
  return Object.values(DEPARTMENT_CATALOG).map((entry) => ({
    department: entry.department,
    why: entry.defaultWhy,
    nextStep: entry.nextStep,
  }));
}

export function getRecommendedRoute(student, result) {
  if (result?.level === "crisis") {
    return { target: "Student Counsellor", priority: "immediate" };
  }
  if (result?.level === "red") {
    return { target: "Student Counsellor", priority: "high" };
  }
  return { target: "Faculty Mentor", priority: "check_in" };
}
