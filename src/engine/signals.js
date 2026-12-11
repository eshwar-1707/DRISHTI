/**
 * Signal definitions, weights, and pure signal-scoring helpers for Drishti.
 * Internal scores and weights are strictly for engine calculations and never shown in UI.
 */

export const LAYER_WEIGHTS = {
  academic: 0.25,
  wellbeing: 0.25,
  financial: 0.2,
  engagement: 0.15,
  social: 0.15,
};

export const LAYERS = [
  "academic",
  "engagement",
  "financial",
  "wellbeing",
  "social",
];

export const WORRY_CHIPS = [
  "Exams",
  "Money",
  "Family",
  "Placements",
  "Homesickness",
  "Health",
];

export function scoreDropPercentage(current, baseline) {
  if (
    typeof current !== "number" ||
    typeof baseline !== "number" ||
    baseline <= 0
  ) {
    return 0;
  }
  const drop = (baseline - current) / baseline;
  if (drop >= 0.5) return 100;
  if (drop >= 0.25) return 60;
  if (drop >= 0.1) return 30;
  return 0;
}

export function scoreSubmissionsMissed(sumLast3Weeks) {
  if (typeof sumLast3Weeks !== "number" || sumLast3Weeks <= 0) return 0;
  if (sumLast3Weeks === 1) return 30;
  if (sumLast3Weeks === 2) return 60;
  return 100;
}

export function scoreMidMark(currentMid, referenceMark) {
  if (
    typeof currentMid !== "number" ||
    typeof referenceMark !== "number" ||
    referenceMark <= 0
  ) {
    return 0;
  }
  const drop = (referenceMark - currentMid) / referenceMark;
  if (drop >= 0.3) return 100;
  if (drop >= 0.15) return 60;
  return 0;
}

export function scoreWho5(who5) {
  if (typeof who5 !== "number") return null;
  if (who5 <= 28) return 100;
  if (who5 <= 50) return 60;
  return 0;
}

export function scoreSleepHrs(sleepHrs) {
  if (typeof sleepHrs !== "number") return null;
  return sleepHrs < 5 ? 60 : 0;
}

export function scoreWorryChips(worryChips) {
  if (!Array.isArray(worryChips)) return null;
  if (worryChips.length === 0) return 0;
  if (worryChips.length === 1) return 30;
  return 60;
}

export function scoreFeesOverdue(feesOverdueDays) {
  if (typeof feesOverdueDays !== "number") return 0;
  return feesOverdueDays >= 30 ? 60 : 0;
}

export function scoreSomeoneToTalk(someoneToTalk) {
  if (typeof someoneToTalk !== "boolean") return null;
  return someoneToTalk ? 0 : 60;
}

export function scoreCheckinSkipped(currentSkipped, previousSkipped) {
  if (!currentSkipped) return 0;
  return previousSkipped ? 60 : 30;
}
