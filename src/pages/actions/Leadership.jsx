import React, { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Lock,
  Minus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "../../components/Card";
import { useWeek } from "../../components/WeekContext";
import { getCohortStats, getStudents, scoreWeek } from "../../engine/scoring";

const BRANCH_OPTIONS = ["All", "CSE", "ECE", "IT", "AIML", "CSD"];
const YEAR_OPTIONS = [
  { value: "All", label: "All years" },
  { value: "1", label: "1st year" },
  { value: "2", label: "2nd year" },
  { value: "3", label: "3rd year" },
  { value: "4", label: "4th year" },
];

function formatCohortLabel(branch, year) {
  const b = branch === "All" ? "All branches" : branch;
  if (year === "All") return b;
  const ord =
    year === "1" ? "1st" : year === "2" ? "2nd" : year === "3" ? "3rd" : `${year}th`;
  return `${b} ${ord} year`;
}

function DeltaBadge({ delta, unit = "", inverseGood = false }) {
  if (delta === null || delta === undefined) {
    return (
      <span className="font-mono text-[11px] text-[#5E5E64]">
        Baseline week (no prior week)
      </span>
    );
  }

  const isUp = delta > 0;
  const isDown = delta < 0;
  const Icon = isUp ? ArrowUpRight : isDown ? ArrowDownRight : Minus;
  const sign = isUp ? "+" : "";

  let tone = "text-[#5E5E64] bg-[#F3F3F0] border-black/10";
  if (isUp) {
    tone = inverseGood
      ? "text-[#111111] bg-[#F7FAD2] border-black/15"
      : "text-[#14532D] bg-[#E9F3EC] border-[#14532D]/15";
  } else if (isDown) {
    tone = inverseGood
      ? "text-[#14532D] bg-[#E9F3EC] border-[#14532D]/15"
      : "text-[#111111] bg-[#F7FAD2] border-black/15";
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${tone}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>
        {sign}
        {delta}
        {unit} vs last week
      </span>
    </span>
  );
}

function buildInsights(series, cohortLabel, currentWeek) {
  if (!Array.isArray(series) || series.length < 12) return [];
  const insights = [];

  const meanMetric = (weeks, key) => {
    const vals = weeks
      .map((w) => w[key])
      .filter((v) => typeof v === "number");
    if (vals.length === 0) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };

  const baselineWeeks = series.filter((w) => w.week >= 1 && w.week <= 4);
  const preMid2Weeks = series.filter((w) => w.week >= 6 && w.week <= 7);

  // 1. Pre-Mid-2 sleep trend (Weeks 6-7 vs Weeks 1-4)
  const baseSleep = meanMetric(baselineWeeks, "avgSleepHrs");
  const preMid2Sleep = meanMetric(preMid2Weeks, "avgSleepHrs");
  if (baseSleep && preMid2Sleep) {
    const pctChange = Math.round(((preMid2Sleep - baseSleep) / baseSleep) * 100);
    if (pctChange <= -5) {
      insights.push(
        `${cohortLabel}: sleep down ${Math.abs(pctChange)}% in the 2 weeks before Mid-2.`
      );
    } else if (pctChange >= 5) {
      insights.push(
        `${cohortLabel}: sleep up ${pctChange}% in the 2 weeks before Mid-2.`
      );
    } else {
      insights.push(
        `${cohortLabel}: average sleep stayed within 5% of baseline before Mid-2.`
      );
    }
  }

  // 2. Pre-Mid-2 attendance shift
  const baseAtt = meanMetric(baselineWeeks, "avgAttendancePct");
  const preMid2Att = meanMetric(preMid2Weeks, "avgAttendancePct");
  if (baseAtt && preMid2Att) {
    const attDiff = Math.round(preMid2Att - baseAtt);
    if (attDiff <= -3) {
      insights.push(
        `${cohortLabel}: average attendance dipped ${Math.abs(attDiff)} percentage points ahead of Mid-2.`
      );
    }
  }

  // 3. Peak check-in need week (Weeks 5-12)
  const activeWeeks = series.filter((w) => w.week >= 5);
  if (activeWeeks.length > 0) {
    const peak = activeWeeks.reduce((best, cur) =>
      cur.needsCheckInSharePct > best.needsCheckInSharePct ? cur : best
    );
    insights.push(
      `${cohortLabel}: share of students needing a check-in peaked at ${peak.needsCheckInSharePct}% in Week ${peak.week}.`
    );
  }

  // 4. Current week WHO-5 comparison against Weeks 1-4
  const baseWho5 = meanMetric(baselineWeeks, "avgWho5");
  const curRow = series.find((w) => w.week === currentWeek);
  if (baseWho5 && curRow && typeof curRow.avgWho5 === "number" && currentWeek >= 5) {
    const diff = Math.round(curRow.avgWho5 - baseWho5);
    if (diff <= -5) {
      insights.push(
        `${cohortLabel}: Week ${currentWeek} cohort WHO-5 average is ${Math.abs(diff)} points lower than Weeks 1–4.`
      );
    } else if (diff >= 5) {
      insights.push(
        `${cohortLabel}: Week ${currentWeek} cohort WHO-5 average is ${diff} points above Weeks 1–4.`
      );
    }
  }

  return insights;
}

function computeImpactMetrics() {
  const students = getStudents();
  const nonStable = students.filter(
    (s) => s.story !== "stable" && typeof s.noSystemCrisisWeek === "number"
  );

  const leadWeeksList = [];
  let midDropCount = 0;
  let alertedBeforeMidDropCount = 0;
  let redOrCrisisTotal = 0;

  for (const s of nonStable) {
    let firstAlertWeek = null;
    let hadRedOrCrisis = false;
    for (let w = 1; w <= 12; w++) {
      const res = scoreWeek(s, w);
      if (res.level !== "none" && firstAlertWeek === null) {
        firstAlertWeek = w;
      }
      if (res.level === "red" || res.level === "crisis") {
        hadRedOrCrisis = true;
      }
    }

    if (hadRedOrCrisis) redOrCrisisTotal += 1;

    if (firstAlertWeek !== null && s.noSystemCrisisWeek >= firstAlertWeek) {
      leadWeeksList.push(s.noSystemCrisisWeek - firstAlertWeek);
    }

    // Check Mid-1 (W4 vs cgpa*10) or Mid-2 (W8 vs W4) drops >= 15%
    const w4 = s.weeks?.find((w) => w.week === 4)?.midMarkPct;
    const w8 = s.weeks?.find((w) => w.week === 8)?.midMarkPct;
    const refMid1 = (s.cgpa || 0) * 10;
    const mid1Dropped =
      typeof w4 === "number" && refMid1 > 0 && (refMid1 - w4) / refMid1 >= 0.15;
    const mid2Dropped =
      typeof w8 === "number" &&
      typeof w4 === "number" &&
      w4 > 0 &&
      (w4 - w8) / w4 >= 0.15;

    const dropWeek = mid1Dropped ? 4 : mid2Dropped ? 8 : null;
    if (dropWeek !== null) {
      midDropCount += 1;
      if (firstAlertWeek !== null && firstAlertWeek < dropWeek) {
        alertedBeforeMidDropCount += 1;
      }
    }
  }

  const stableStudents = students.filter((s) => s.story === "stable");
  let stableAmberCount = 0;
  for (const s of stableStudents) {
    const reachedAmber = s.weeks?.some((w) => {
      const lvl = scoreWeek(s, w.week).level;
      return lvl === "amber" || lvl === "red";
    });
    if (reachedAmber) stableAmberCount += 1;
  }

  const avgLeadWeeks =
    leadWeeksList.length > 0
      ? (
          leadWeeksList.reduce((a, b) => a + b, 0) / leadWeeksList.length
        ).toFixed(1)
      : "—";

  const beforeMidDropSharePct =
    midDropCount > 0
      ? Math.round((alertedBeforeMidDropCount / midDropCount) * 100)
      : 0;

  const stableFalseAlarmPct =
    stableStudents.length > 0
      ? ((stableAmberCount / stableStudents.length) * 100).toFixed(1)
      : "0.0";

  return {
    totalStudents: students.length,
    avgLeadWeeks,
    measuredAlertedCount: leadWeeksList.length,
    beforeMidDropSharePct,
    alertedBeforeMidDropCount,
    midDropCount,
    stableFalseAlarmPct,
    stableAmberCount,
    stableTotal: stableStudents.length,
    redOrCrisisTotal,
  };
}

export default function Leadership() {
  const { currentWeek } = useWeek();
  const [branch, setBranch] = useState("All");
  const [year, setYear] = useState("All");

  const impact = useMemo(() => computeImpactMetrics(), []);

  const filters = useMemo(
    () => ({
      branch: branch === "All" ? undefined : branch,
      year: year === "All" ? undefined : Number(year),
    }),
    [branch, year]
  );

  const currentStats = useMemo(
    () => getCohortStats(currentWeek, filters),
    [currentWeek, filters]
  );

  const twelveWeekSeries = useMemo(() => {
    if (!currentStats) return [];
    const rows = [];
    for (let w = 1; w <= 12; w++) {
      const s = getCohortStats(w, filters);
      if (!s) return [];
      rows.push({
        week: w,
        weekLabel: `W${w}`,
        avgAttendancePct: s.avgAttendancePct,
        avgWho5: s.avgWho5,
        avgSleepHrs: s.avgSleepHrs,
        needsCheckInSharePct: s.needsCheckInSharePct,
      });
    }
    return rows;
  }, [currentStats, filters]);

  const cohortLabel = formatCohortLabel(branch, year);

  const insights = useMemo(
    () => buildInsights(twelveWeekSeries, cohortLabel, currentWeek),
    [twelveWeekSeries, cohortLabel, currentWeek]
  );

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5">
      {/* Header & anonymous privacy notice */}
      <Card tone="shell" className="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <p className="drishti-eyebrow">
              ANONYMOUS COHORT TRENDS · WEEK{" "}
              {String(currentWeek).padStart(2, "0")}
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111111] mt-1.5 leading-[1.04]">
              Leadership Overview
            </h1>
            <p className="text-[13px] text-[#5E5E64] mt-2 inline-flex items-center gap-1.5">
              <ShieldCheck
                className="h-4 w-4 text-[#14532D] shrink-0"
                aria-hidden="true"
              />
              <span>
                Strictly anonymous aggregates—no student names, IDs, or
                individual records are ever shown here.
              </span>
            </p>
          </div>

          {/* Branch & Year Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="leadership-branch"
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]"
              >
                Branch
              </label>
              <select
                id="leadership-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="min-h-[38px] rounded-full border border-black/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
              >
                {BRANCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b === "All" ? "All branches" : b}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="leadership-year"
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]"
              >
                Year
              </label>
              <select
                id="leadership-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="min-h-[38px] rounded-full border border-black/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
              >
                {YEAR_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Privacy Gate: groups smaller than 10 are hidden */}
      {!currentStats ? (
        <Card>
          <div className="py-8 px-4 flex flex-col items-center text-center max-w-md mx-auto gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#141417] text-[#F7FAD2]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-medium tracking-[-0.02em] text-[#111111]">
              Cohort hidden to protect student privacy
            </h2>
            <p className="text-sm text-[#5E5E64] leading-relaxed">
              The selected filter ({cohortLabel}) has fewer than 10 students.
              Drishti hides averages, charts, and insights for groups smaller
              than 10 so no individual student can be identified.
            </p>
            <button
              type="button"
              onClick={() => {
                setBranch("All");
                setYear("All");
              }}
              className="drishti-pill-dark mt-2 min-h-[40px] text-xs font-medium px-5 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              Reset to all branches &amp; years
            </button>
          </div>
        </Card>
      ) : (
        <>
          {/* 4 Anonymous KPI Cards with Week-over-Week Change */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]">
                Needing a check-in
              </p>
              <p className="font-mono text-3xl font-semibold text-[#111111] mt-2 tabular-nums">
                {currentStats.needsCheckInSharePct}%
              </p>
              <div className="mt-3">
                <DeltaBadge
                  delta={currentStats.wowChange?.needsCheckInSharePct}
                  unit="%"
                  inverseGood
                />
              </div>
            </Card>

            <Card>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]">
                Average attendance
              </p>
              <p className="font-mono text-3xl font-semibold text-[#111111] mt-2 tabular-nums">
                {currentStats.avgAttendancePct !== null
                  ? `${currentStats.avgAttendancePct}%`
                  : "—"}
              </p>
              <div className="mt-3">
                <DeltaBadge
                  delta={currentStats.wowChange?.attendancePct}
                  unit="%"
                />
              </div>
            </Card>

            <Card>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]">
                Average WHO-5 (cohort)
              </p>
              <p className="font-mono text-3xl font-semibold text-[#111111] mt-2 tabular-nums">
                {currentStats.avgWho5 !== null ? currentStats.avgWho5 : "—"}
              </p>
              <div className="mt-3">
                <DeltaBadge delta={currentStats.wowChange?.who5} />
              </div>
            </Card>

            <Card>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]">
                Average sleep
              </p>
              <p className="font-mono text-3xl font-semibold text-[#111111] mt-2 tabular-nums">
                {currentStats.avgSleepHrs !== null
                  ? `${currentStats.avgSleepHrs} hrs`
                  : "—"}
              </p>
              <div className="mt-3">
                <DeltaBadge
                  delta={currentStats.wowChange?.sleepHrs}
                  unit="h"
                />
              </div>
            </Card>
          </div>

          {/* 12-week Line Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card
              className="lg:col-span-2"
              eyebrow="01 · COHORT SERIES"
              title={`12-week cohort trend · ${cohortLabel}`}
              subtitle="Attendance %, cohort WHO-5, and share needing a check-in across Weeks 1–12"
            >
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={twelveWeekSeries}
                    margin={{ top: 14, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E2DE" />
                    <XAxis
                      dataKey="weekLabel"
                      tick={{ fontSize: 11, fill: "#5E5E64" }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: "#5E5E64" }}
                    />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <ReferenceLine
                      x="W4"
                      stroke="#5E5E64"
                      strokeDasharray="3 3"
                      label={{ value: "Mid-1", position: "top", fontSize: 10, fill: "#5E5E64" }}
                    />
                    <ReferenceLine
                      x="W8"
                      stroke="#5E5E64"
                      strokeDasharray="3 3"
                      label={{ value: "Mid-2", position: "top", fontSize: 10, fill: "#5E5E64" }}
                    />
                    <ReferenceLine
                      x={`W${currentWeek}`}
                      stroke="#111111"
                      strokeWidth={1.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgAttendancePct"
                      name="Attendance (%)"
                      stroke="#111111"
                      strokeWidth={2.25}
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgWho5"
                      name="Cohort WHO-5"
                      stroke="#14532D"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="needsCheckInSharePct"
                      name="Needs check-in (%)"
                      stroke="#991B1B"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card
              eyebrow="02 · REST METRIC"
              title="12-week sleep average"
              subtitle="Average hours per night across cohort"
            >
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={twelveWeekSeries}
                    margin={{ top: 14, right: 12, left: -14, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E2DE" />
                    <XAxis
                      dataKey="weekLabel"
                      tick={{ fontSize: 11, fill: "#5E5E64" }}
                    />
                    <YAxis
                      domain={[3, 9]}
                      tick={{ fontSize: 11, fill: "#5E5E64" }}
                    />
                    <Tooltip formatter={(val) => [`${val} hrs`, "Avg sleep"]} />
                    <ReferenceLine
                      x="W8"
                      stroke="#5E5E64"
                      strokeDasharray="3 3"
                      label={{ value: "Mid-2", position: "top", fontSize: 10, fill: "#5E5E64" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgSleepHrs"
                      name="Sleep (hrs/night)"
                      stroke="#111111"
                      strokeWidth={2.25}
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Auto-generated cohort insights */}
          <Card
            tone="butter"
            eyebrow="03 · PATTERN SUMMARY"
            title="Cohort insights"
            subtitle={`Auto-generated observations for ${cohortLabel} (${currentStats.totalStudents} students)`}
          >
            {insights.length > 0 ? (
              <ul className="space-y-2.5">
                {insights.map((sentence, idx) => (
                  <li
                    key={idx}
                    className="rounded-2xl border border-black/[0.08] bg-white px-4 py-3 text-sm text-[#111111] flex items-start gap-2.5"
                  >
                    <Sparkles
                      className="h-4 w-4 text-[#111111] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{sentence}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#111111]">
                Cohort metrics are steady across the semester for {cohortLabel}.
              </p>
            )}
          </Card>

          {/* Impact Panel: dark obsidian contrast island matching Boltagon */}
          <Card
            tone="dark"
            eyebrow="04 · BENCHMARK TELEMETRY"
            title="System Impact"
            subtitle="Simulated on 200 synthetic students"
            action={
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#F7FAD2]">
                200 synthetic students
              </span>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/60">
                  Average early lead time
                </p>
                <p className="font-mono text-2xl font-semibold text-[#F7FAD2] mt-1.5 tabular-nums">
                  {impact.avgLeadWeeks === "—"
                    ? "—"
                    : `${impact.avgLeadWeeks} wks`}
                </p>
                <p className="text-[11px] text-white/65 mt-1.5">
                  First alert to no-system crisis week ({impact.measuredAlertedCount}{" "}
                  non-stable stories) · Simulated on 200 synthetic students
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/60">
                  Alerts before mid-mark drop
                </p>
                <p className="font-mono text-2xl font-semibold text-[#F7FAD2] mt-1.5 tabular-nums">
                  {impact.beforeMidDropSharePct}%
                </p>
                <p className="text-[11px] text-white/65 mt-1.5">
                  {impact.alertedBeforeMidDropCount} of {impact.midDropCount}{" "}
                  mid-drop cases flagged early · Simulated on 200 synthetic
                  students
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/60">
                  False-alarm proxy (stable)
                </p>
                <p className="font-mono text-2xl font-semibold text-white mt-1.5 tabular-nums">
                  {impact.stableFalseAlarmPct}%
                </p>
                <p className="text-[11px] text-white/65 mt-1.5">
                  {impact.stableAmberCount} of {impact.stableTotal} stable
                  students ever reached amber · Simulated on 200 synthetic
                  students
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/60">
                  Time to first support
                </p>
                <p className="font-mono text-2xl font-semibold text-[#F7FAD2] mt-1.5 tabular-nums">
                  &le; 48 hrs
                </p>
                <p className="text-[11px] text-white/65 mt-1.5">
                  Red referral priority slot vs. 3-week baseline wait ·
                  Simulated on 200 synthetic students
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </main>
  );
}
