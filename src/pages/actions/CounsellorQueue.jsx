import React from "react";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import { useWeek } from "../../components/WeekContext";

export default function CounsellorQueue() {
  const { currentWeek, crisisEvents } = useWeek();

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
      <Card
        title={`Counsellor Queue · Week ${currentWeek}`}
        subtitle="Placeholder view for Member 4"
        action={<Tag variant={crisisEvents.length > 0 ? "crisis" : "steady"} />}
      >
        <p className="text-sm text-slate-600">
          Crisis events currently in shared queue: {crisisEvents.length}.
        </p>
        {crisisEvents.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {crisisEvents.map((ev, idx) => (
              <li
                key={`${ev.studentId}-${ev.time}-${idx}`}
                className="rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-slate-900 flex items-center justify-between gap-2"
              >
                <span>
                  <strong>{ev.studentId}</strong> · Week {ev.week}
                </span>
                <Tag variant="crisis" />
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
    </div>
  );
}
