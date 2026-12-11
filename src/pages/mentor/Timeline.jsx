import React from "react";
import { Link, useParams } from "react-router-dom";
import Card from "../../components/Card";
import { getStudent } from "../../engine/scoring";

export default function Timeline() {
  const { id = "DEMO-017" } = useParams();
  const student = getStudent(id);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <Card
        title={`12-Week Timeline · ${student ? student.name : id}`}
        subtitle="Placeholder view for Member 3"
      >
        <p className="text-sm text-slate-600">
          This screen will chart attendance, sleep, and mid-exam trends across
          Weeks 1–12.
        </p>
        <div className="mt-4">
          <Link
            to={`/mentor/student/${id}`}
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-3.5 py-2"
          >
            Back to Student Detail
          </Link>
        </div>
      </Card>
    </div>
  );
}
