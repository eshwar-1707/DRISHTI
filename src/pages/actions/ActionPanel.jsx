import React from "react";
import Card from "../../components/Card";
import { useWeek } from "../../components/WeekContext";

export default function ActionPanel() {
  const { currentWeek, mentorOutcomes } = useWeek();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <Card
        title={`Mentor Action Panel · Week ${currentWeek}`}
        subtitle="Placeholder view for Member 4"
      >
        <p className="text-sm text-slate-600">
          Logged mentor outcomes in shared state: {mentorOutcomes.length}.
        </p>
      </Card>
    </div>
  );
}
