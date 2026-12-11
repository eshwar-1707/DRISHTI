import React from "react";
import { Link } from "react-router-dom";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import { useWeek } from "../../components/WeekContext";
import { getMentorAlerts } from "../../engine/scoring";

export default function Dashboard() {
  const { currentWeek } = useWeek();
  const alerts = getMentorAlerts("M01", currentWeek);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
      <Card
        title={`Mentor Dashboard · Week ${currentWeek}`}
        subtitle="Mrs. Lakshmi Rao (M01) · Placeholder view for Member 3"
        action={<Tag variant={alerts.length > 0 ? "amber" : "steady"} />}
      >
        <p className="text-sm text-slate-600">
          {alerts.length === 0
            ? `No multi-layer check-ins flagged for Week ${currentWeek}.`
            : `${alerts.length} mentee(s) flagged for a gentle check-in in Week ${currentWeek}.`}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/mentor/student/DEMO-017"
            className="rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-3.5 py-2"
          >
            Open Priya Reddy (DEMO-017)
          </Link>
          <Link
            to="/mentor/timeline/DEMO-017"
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-3.5 py-2"
          >
            View 12-week Timeline
          </Link>
        </div>
      </Card>
    </div>
  );
}
