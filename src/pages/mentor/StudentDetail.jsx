import React, { useEffect, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  Home,
  Laptop,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import { useAuth } from "../../components/AuthContext";
import { useWeek } from "../../components/WeekContext";
import { applyStudentLiveState } from "../../engine/liveState";
import { getBaseline, getStudent, scoreWeek } from "../../engine/scoring";

const LAYER_META = [
  { key: "academic", label: "Academic", Icon: BookOpen },
  { key: "engagement", label: "Engagement", Icon: Laptop },
  { key: "financial", label: "Financial & life", Icon: Wallet },
  { key: "wellbeing", label: "Wellbeing", Icon: HeartHandshake },
  { key: "social", label: "Social", Icon: Users },
];

const CONSENTED_CHARTS = [
  {
    layer: "academic",
    signal: "attendancePct",
    title: "Attendance (%)",
    unit: "%",
    domain: [0, 100],
  },
  {
    layer: "academic",
    signal: "submissionsMissed",
    title: "Missed assignments (count)",
    unit: "",
    domain: [0, "auto"],
  },
  {
    layer: "academic",
    signal: "midMarkPct",
    title: "Mid-exam marks (%)",
    unit: "%",
    domain: [0, 100],
    connectNulls: true,
  },
  {
    layer: "engagement",
    signal: "lmsLogins",
    title: "LMS logins (per week)",
    unit: "",
    domain: [0, "auto"],
  },
  {
    layer: "engagement",
    signal: "libraryVisits",
    title: "Library visits (per week)",
    unit: "",
    domain: [0, "auto"],
  },
  {
    layer: "financial",
    signal: "feesOverdueDays",
    title: "Fee payment overdue (days)",
    unit: "d",
    domain: [0, "auto"],
  },
  {
    layer: "wellbeing",
    signal: "sleepHrs",
    title: "Average sleep (hrs / night)",
    unit: "h",
    domain: [0, 10],
  },
];

function formatYearOrdinal(year) {
  if (year === 1) return "1st";
  if (year === 2) return "2nd";
  if (year === 3) return "3rd";
  return `${year}th`;
}

export default function StudentDetail() {
  const { id = "DEMO-017" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    currentWeek,
    setCurrentWeek,
    consentByStudent,
    checkIns,
    crisisEvents,
    studentMessages,
    supportRequests,
  } = useWeek();

  // Keyboard shortcuts: Right arrow = next week, Left arrow = previous week
  useEffect(() => {
    function onKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        e.target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentWeek(Math.min(12, currentWeek + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentWeek(Math.max(1, currentWeek - 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentWeek, setCurrentWeek]);

  function handleDemoJump() {
    setCurrentWeek(5);
    navigate("/mentor?demo=priya");
  }

  const rawStudent = useMemo(() => {
    const found = getStudent(id);
    if (!found) return null;
    if (user?.role === "mentor" && found.mentorId !== user.id) return null;
    return found;
  }, [id, user]);

  // Apply live consent, check-in, and crisis overrides from WeekContext
  const student = useMemo(
    () =>
      applyStudentLiveState(rawStudent, {
        checkIns,
        consentByStudent,
        crisisEvents,
      }),
    [rawStudent, checkIns, consentByStudent, crisisEvents]
  );

  const studentNotesAndRequests = useMemo(() => {
    if (!student) return { checkInNote: "", messages: [], requests: [] };
    const weekCheckIn = (checkIns || []).find(
      (c) => c.studentId === student.id && c.week === currentWeek
    );
    const messages = (studentMessages || []).filter(
      (m) => m.studentId === student.id && m.week === currentWeek
    );
    const requests = (supportRequests || []).filter(
      (r) => r.studentId === student.id && r.week === currentWeek
    );
    return {
      checkInNote: weekCheckIn?.note || "",
      messages,
      requests,
    };
  }, [student, checkIns, studentMessages, supportRequests, currentWeek]);

  const result = useMemo(
    () => (student ? scoreWeek(student, currentWeek) : null),
    [student, currentWeek]
  );

  const hasLiveCrisis = useMemo(
    () =>
      Boolean(
        student &&
          (crisisEvents || []).some(
            (ev) => ev.studentId === student.id && ev.week === currentWeek
          )
      ),
    [student, crisisEvents, currentWeek]
  );

  const effectiveLevel = hasLiveCrisis
    ? "crisis"
    : result?.level || "none";

  const displayReasons = useMemo(() => {
    if (!result) return [];
    const base = [...(result.reasons || [])];
    if (hasLiveCrisis && !base.some((r) => r.signal === "urgentHelp")) {
      return [
        { signal: "urgentHelp", text: "Requested immediate help" },
        ...base,
      ].slice(0, 3);
    }
    return base.slice(0, 3);
  }, [result, hasLiveCrisis]);

  const currentWeekData = useMemo(
    () => student?.weeks?.find((w) => w.week === currentWeek) || null,
    [student, currentWeek]
  );

  // Build Recharts series for weeks 1..currentWeek for each consented chartable signal
  const signalCharts = useMemo(() => {
    if (!student) return [];
    const consent = student.consent || {};
    const weeksSlice = (student.weeks || []).filter(
      (w) => w.week >= 1 && w.week <= currentWeek
    );

    return CONSENTED_CHARTS.filter((cfg) => consent[cfg.layer] !== false).map(
      (cfg) => {
        const data = weeksSlice.map((w) => {
          const val = typeof w[cfg.signal] === "number" ? w[cfg.signal] : null;
          const usual = getBaseline(student, cfg.signal, w.week);
          return {
            weekLabel: `W${w.week}`,
            week: w.week,
            value: val,
            usual,
          };
        });
        return { ...cfg, data };
      }
    );
  }, [student, currentWeek]);

  if (!student) {
    return (
      <main className="max-w-5xl mx-auto px-3 sm:px-5 py-8">
        <Card title="Student not found">
          <p className="text-sm text-[#5E5E64]">
            Could not locate a student record for ID &ldquo;{id}&rdquo;.
          </p>
          <Link
            to="/mentor"
            className="drishti-pill-dark mt-4 inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Mentor Dashboard</span>
          </Link>
        </Card>
      </main>
    );
  }

  const consent = student.consent || {};
  const consentedLayerList = LAYER_META.filter(
    ({ key }) => consent[key] !== false
  );

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5">
      {/* Top breadcrumb + primary actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/mentor"
          className="drishti-pill-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Mentor Dashboard</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {user?.id === "M01" ? (
            <button
              type="button"
              onClick={handleDemoJump}
              className="drishti-pill-butter min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo</span>
            </button>
          ) : null}
          <Link
            to={`/mentor/timeline/${student.id}`}
            className="drishti-pill-ghost min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View 12-week timeline</span>
          </Link>
          <Link
            to={`/actions?studentId=${encodeURIComponent(student.id)}`}
            state={{ studentId: student.id }}
            className="drishti-pill-dark min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
          >
            <span>Take action</span>
          </Link>
        </div>
      </div>

      {/* Profile card */}
      <Card tone="shell" className="p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-3xl font-medium tracking-[-0.03em] text-[#111111]">
                {student.name}
              </h1>
              <span className="rounded-full bg-white border border-black/[0.08] px-3 py-1 font-mono text-xs text-[#111111]">
                {student.id}
              </span>
              <Tag
                variant={effectiveLevel === "none" ? "steady" : effectiveLevel}
              />
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#5E5E64] mt-2">
              {formatYearOrdinal(student.year)} Year {student.branch} · Section{" "}
              {student.section} · Week {String(currentWeek).padStart(2, "0")}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl border border-black/[0.08] bg-white px-4 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5E5E64]">
                CGPA
              </p>
              <p className="font-mono text-base font-semibold text-[#111111] mt-1 flex items-center gap-1.5 tabular-nums">
                <GraduationCap
                  className="h-4 w-4 text-[#14532D]"
                  aria-hidden="true"
                />
                <span>{student.cgpa}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.08] bg-white px-4 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5E5E64]">
                Backlogs
              </p>
              <p className="font-mono text-base font-semibold text-[#111111] mt-1 tabular-nums">
                {student.backlogs}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.08] bg-white px-4 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5E5E64]">
                Stay
              </p>
              <p className="text-sm font-semibold text-[#111111] mt-1 flex items-center gap-1">
                <Home className="h-3.5 w-3.5 text-[#5E5E64]" aria-hidden="true" />
                <span>{student.hosteller ? "Hosteller" : "Day scholar"}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Consented layers summary */}
        <div className="mt-5 pt-4 border-t border-black/[0.06] flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#111111] inline-flex items-center gap-1.5 mr-1">
            <ShieldCheck className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
            <span>Consented layers:</span>
          </span>
          {consentedLayerList.length > 0 ? (
            consentedLayerList.map(({ key, label }) => (
              <span
                key={key}
                className="rounded-full border border-[#14532D]/15 bg-[#E9F3EC] px-3 py-0.5 text-xs font-medium text-[#14532D]"
              >
                {label}
              </span>
            ))
          ) : (
            <span className="text-xs text-[#5E5E64]">
              All layers paused by student
            </span>
          )}
        </div>
      </Card>

      {/* Top 3 reasons + 5 Layer status rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card
          eyebrow="01 · SELF-BASELINE SHIFTS"
          title="Top reasons this week"
          subtitle="Plain-language changes compared with her own 4-week baseline"
          tone={displayReasons.length > 0 ? "butter" : "default"}
        >
          {displayReasons.length > 0 ? (
            <ul className="space-y-2.5">
              {displayReasons.map((reason, idx) => (
                <li
                  key={`${reason.signal}-${idx}`}
                  className="rounded-2xl border border-black/[0.08] bg-white px-4 py-3 flex items-start gap-3"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[#F7FAD2] font-mono text-[11px] font-semibold">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-medium text-[#111111] leading-snug">
                    {reason.text}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-[#14532D]/15 bg-[#E9F3EC] px-4 py-4 text-sm text-[#14532D] flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 text-[#14532D] shrink-0"
                aria-hidden="true"
              />
              <span>
                {currentWeek <= 4
                  ? `Weeks 1–4 build ${student.name}'s baseline. No check-in alert flagged.`
                  : "No multi-layer changes flagged this week."}
              </span>
            </div>
          )}

          {/* Literal non-numeric context from Financial / Social check-in when consented */}
          {currentWeekData ? (
            <div className="mt-4 pt-3 border-t border-black/[0.08] flex flex-wrap gap-2 text-xs text-[#111111]">
              {consent.financial !== false &&
              Array.isArray(currentWeekData.worryChips) &&
              currentWeekData.worryChips.length > 0 ? (
                <span className="rounded-full bg-white border border-black/[0.08] px-3 py-1">
                  Shared worry topics: {currentWeekData.worryChips.join(", ")}
                </span>
              ) : null}
              {consent.social !== false ? (
                <span className="rounded-full bg-white border border-black/[0.08] px-3 py-1">
                  Weekly check-in:{" "}
                  {currentWeekData.checkinSkipped ? "Skipped" : "Completed"}
                </span>
              ) : null}
            </div>
          ) : null}
        </Card>

        <Card
          eyebrow="02 · LAYER OVERVIEW"
          title="Five-layer status"
          subtitle="Text-and-icon pattern summary only (no scores shown)"
        >
          <ul className="divide-y divide-black/[0.06] rounded-2xl border border-black/[0.08] overflow-hidden bg-white">
            {LAYER_META.map(({ key, label, Icon }) => {
              const isConsented = consent[key] !== false;
              const isChanging =
                isConsented && Boolean(result?.layers?.[key]?.declining);
              return (
                <li
                  key={key}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-[#111111]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold text-[#111111]">
                      {label}
                    </span>
                  </div>

                  {!isConsented ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#F3F3F0] px-2.5 py-1 text-xs font-medium text-[#5E5E64]">
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Not shared</span>
                    </span>
                  ) : isChanging ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-[#F7FAD2] px-2.5 py-1 text-xs font-semibold text-[#111111]">
                      <AlertTriangle
                        className="h-3.5 w-3.5 text-[#111111]"
                        aria-hidden="true"
                      />
                      <span>Changing</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/15 bg-[#E9F3EC] px-2.5 py-1 text-xs font-semibold text-[#14532D]">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-[#14532D]"
                        aria-hidden="true"
                      />
                      <span>Steady</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      {/* Student messages & support requests when present */}
      {studentNotesAndRequests.checkInNote ||
      studentNotesAndRequests.messages.length > 0 ||
      studentNotesAndRequests.requests.length > 0 ? (
        <Card
          eyebrow={`WEEK ${String(currentWeek).padStart(2, "0")} · STUDENT VOICE`}
          title="Messages & support requests from student"
          subtitle="Shared directly from check-in, urgent help, or My Week options"
        >
          <div className="flex flex-col gap-2.5">
            {studentNotesAndRequests.checkInNote ? (
              <div className="rounded-2xl border border-black/[0.08] bg-[#F8F8F6] px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5E5E64]">
                  Check-in note
                </p>
                <p className="text-sm text-[#111111] mt-1">
                  &ldquo;{studentNotesAndRequests.checkInNote}&rdquo;
                </p>
              </div>
            ) : null}

            {studentNotesAndRequests.messages.map((msg, idx) => (
              <div
                key={`${msg.time || idx}`}
                className="rounded-2xl border border-[#991B1B]/20 bg-[#FEECEC] px-4 py-3"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#991B1B]">
                  Direct message to mentor
                </p>
                <p className="text-sm text-[#111111] mt-1">
                  &ldquo;{msg.message}&rdquo;
                </p>
              </div>
            ))}

            {studentNotesAndRequests.requests.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {studentNotesAndRequests.requests.map((req, idx) => (
                  <span
                    key={`${req.type || idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#F7FAD2] px-3.5 py-1.5 text-xs font-semibold text-[#111111]"
                  >
                    Requested: {req.label || req.type}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}

      {/* Consented Signal Charts (Weeks 1 to currentWeek) */}
      <Card
        eyebrow="03 · SIGNAL TELEMETRY"
        title={`Consented signals (Weeks 1–${currentWeek})`}
        subtitle="Solid ink line: weekly value · Dashed grey line: her 4-week usual baseline · Mid exams marked at W4 and W8"
      >
        {signalCharts.length === 0 ? (
          <p className="text-sm text-[#5E5E64]">
            No consented signals are currently shared for charts.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {signalCharts.map((chart) => (
              <div
                key={chart.signal}
                className="rounded-2xl border border-black/[0.08] bg-[#F8F8F6] p-4"
              >
                <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] font-semibold text-[#111111] mb-2">
                  {chart.title}
                </h3>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chart.data}
                      margin={{ top: 14, right: 12, left: -14, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E2DE" />
                      <XAxis
                        dataKey="weekLabel"
                        tick={{ fontSize: 11, fill: "#5E5E64" }}
                      />
                      <YAxis
                        domain={chart.domain}
                        tick={{ fontSize: 11, fill: "#5E5E64" }}
                        allowDecimals={chart.signal === "sleepHrs"}
                      />
                      <Tooltip
                        formatter={(val, name) => [
                          val === null ? "—" : `${val}${chart.unit}`,
                          name,
                        ]}
                      />
                      {currentWeek >= 4 ? (
                        <ReferenceLine
                          x="W4"
                          stroke="#111111"
                          strokeDasharray="2 2"
                          label={{
                            value: "Mid-1",
                            position: "top",
                            fill: "#111111",
                            fontSize: 10,
                          }}
                        />
                      ) : null}
                      {currentWeek >= 8 ? (
                        <ReferenceLine
                          x="W8"
                          stroke="#111111"
                          strokeDasharray="2 2"
                          label={{
                            value: "Mid-2",
                            position: "top",
                            fill: "#111111",
                            fontSize: 10,
                          }}
                        />
                      ) : null}
                      <Line
                        type="monotone"
                        dataKey="usual"
                        name="Usual (baseline)"
                        stroke="#5E5E64"
                        strokeWidth={1.75}
                        strokeDasharray="5 5"
                        dot={false}
                        connectNulls
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        name="This week"
                        stroke="#111111"
                        strokeWidth={2.25}
                        dot={{ r: 3.5, fill: "#111111" }}
                        activeDot={{ r: 5 }}
                        connectNulls={Boolean(chart.connectNulls)}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </main>
  );
}
