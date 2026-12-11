import React from "react";
import { Link, useParams } from "react-router-dom";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import StatChange from "../../components/StatChange";
import { useWeek } from "../../components/WeekContext";
import { getStudent, scoreWeek } from "../../engine/scoring";

export default function StudentDetail() {
  const { id = "DEMO-017" } = useParams();
  const { currentWeek } = useWeek();
  const student = getStudent(id);
  const result = scoreWeek(student, currentWeek);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <Card
        title={student ? `${student.name} (${student.id})` : "Student Detail"}
        subtitle={`Week ${currentWeek} · Placeholder view for Member 3`}
        action={
          <Tag variant={result.level === "none" ? "steady" : result.level} />
        }
      >
        {result.reasons.length > 0 ? (
          <div className="space-y-2">
            {result.reasons.map((r) => (
              <StatChange key={r.signal} text={r.text} direction="down" />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            Signals are steady compared to her 4-week baseline in Week{" "}
            {currentWeek}.
          </p>
        )}
        <div className="mt-4 flex gap-2">
          <Link
            to="/mentor"
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-3.5 py-2"
          >
            Back to Mentor Dashboard
          </Link>
          <Link
            to={`/mentor/timeline/${id}`}
            className="rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-3.5 py-2"
          >
            Open Timeline
          </Link>
        </div>
      </Card>
    </div>
  );
}
