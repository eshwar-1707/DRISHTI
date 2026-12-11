// Placeholder routing engine for Member 4.
export function getRecommendedRoute(student, result) {
  if (result?.level === "crisis") {
    return { target: "Campus Counsellor", priority: "immediate" };
  }
  if (result?.level === "red") {
    return { target: "Campus Counsellor", priority: "high" };
  }
  return { target: "Faculty Mentor", priority: "check_in" };
}
