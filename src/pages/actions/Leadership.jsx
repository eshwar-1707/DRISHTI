import React from "react";
import Card from "../../components/Card";
import { useWeek } from "../../components/WeekContext";
import { getCohortStats } from "../../engine/scoring";

export default function Leadership() {
  const { currentWeek } = useWeek();
  const stats = getCohortStats(currentWeek);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
      <Card
        title={`Leadership Overview · Week ${currentWeek}`}
        subtitle="Anonymous cohort view · Placeholder for Member 4"
      >
        <p className="text-sm text-slate-600">
          Active cohort sample: {stats.totalStudents} students ·{" "}
          {stats.flaggedCount} flagged for mentor check-in in Week {currentWeek}.
        </p>
      </Card>
    </div>
  );
}
