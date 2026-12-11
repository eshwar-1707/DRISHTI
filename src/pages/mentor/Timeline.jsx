import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import { useAuth } from "../../components/AuthContext";
import { useWeek } from "../../components/WeekContext";
import {
  getMentees,
  getStudent,
  getStudents,
  scoreWeek,
} from "../../engine/scoring";

const WEEKS = Array.from({ length: 12 }, (_, idx) => idx + 1);

function findFirstAlertWeek(student) {
  if (!student) return null;
  for (let w = 1; w <= 12; w++) {
    const res = scoreWeek(student, w);
    if (res.level !== "none") {
      return { week: w, result: res };
    }
  }
  return null;
}

function buildStudentLanes(student) {
  if (!student) return null;
  const firstAlert = findFirstAlertWeek(student);
  const crisisWeek = student.noSystemCrisisWeek || 9;
  const w4 = student.weeks?.find((w) => w.week === 4)?.midMarkPct;
  const w8 = student.weeks?.find((w) => w.week === 8)?.midMarkPct;
  const mid2Dropped =
    typeof w4 === "number" && typeof w8 === "number" && w8 <= w4 * 0.85;

  const waitEnd = Math.min(12, crisisWeek + 2);

  if (student.story === "stable") {
    return {
      firstAlertWeek: null,
      crisisWeek: null,
      waitStart: null,
      waitEnd: null,
      mid2Dropped: false,
      withEvents: [
        { week: 1, title: "Baseline started", detail: "Normal weekly rhythm", tone: "steady" },
        { week: 5, title: "Steady across layers", detail: "No mentor check-in needed", tone: "steady" },
        { week: 12, title: "Steady through Week 12", detail: "Completed semester smoothly", tone: "steady" },
      ],
      withoutEvents: [
        { week: 1, title: "Regular semester", detail: "No missed signals", tone: "steady" },
        { week: 12, title: "Completed semester", detail: "No support needed", tone: "steady" },
      ],
    };
  }

  if (student.story === "academic_dip") {
    return {
      firstAlertWeek: null,
      crisisWeek: crisisWeek,
      waitStart: crisisWeek,
      waitEnd,
      mid2Dropped,
      withEvents: [
        { week: 1, title: "Baseline building", detail: "Normal rhythm in Weeks 1–3", tone: "steady" },
        { week: 5, title: "Academic-only dip", detail: "2-layer rule holds: other 4 layers stay steady, so no false alarm", tone: "steady" },
        { week: 8, title: "Mid-2 mark dip noted", detail: "Offered optional remedial session", tone: "steady" },
        { week: 12, title: "Supported without alert fatigue", detail: "Zero unnecessary mentor escalations", tone: "supported" },
      ],
      withoutEvents: [
        { week: 4, title: "Academic dip starts", detail: "No cross-layer context", tone: "neutral" },
        { week: 8, title: "Mid-2 marks drop", detail: "Noticed only after exam results", tone: "amber" },
      ],
    };
  }

  const alertW = firstAlert?.week ?? 5;
  const alertLevel = firstAlert?.result?.level ?? "amber";
  const topReason =
    firstAlert?.result?.reasons?.[0]?.text ||
    "Multi-layer changes vs. 4-week baseline";
  const routeW = Math.min(12, alertW + 1);
  const supportedW = Math.min(12, alertW + 2);

  const isImmediateCrisis = alertLevel === "crisis";

  const withEvents = [
    {
      week: 3,
      title: "Early signals start shifting",
      detail: "Attendance, sleep, or engagement begin drifting from her baseline",
      tone: "neutral",
    },
    {
      week: alertW,
      title: isImmediateCrisis
        ? `Urgent help signal in Week ${alertW}`
        : `Alert appears in Week ${alertW}`,
      detail: topReason,
      tone: alertLevel,
    },
    {
      week: alertW,
      title: isImmediateCrisis
        ? "Counsellor alerted immediately"
        : "Mentor checks in",
      detail: isImmediateCrisis
        ? "Crisis override skips scoring; Tele-MANAS 14416 shown"
        : "Mrs. Lakshmi Rao reaches out calmly with literal context",
      tone: "teal",
    },
    {
      week: routeW,
      title: `Support routed in Week ${routeW}`,
      detail: "Connected to campus counsellor / fee desk / remedial support",
      tone: "teal",
    },
    {
      week: supportedW,
      title: "Supported",
      detail: "Active human care in place ahead of exams and crisis",
      tone: "supported",
    },
  ];

  const withoutEvents = [
    {
      week: 3,
      title: "Signals start slipping",
      detail: "Scattered across ERP, LMS, and hostel—nobody sees the whole picture",
      tone: "neutral",
    },
    {
      week: 5,
      title: "Unnoticed in Week 5",
      detail: "Grades still look normal; no check-in happens",
      tone: "neutral",
    },
    {
      week: 8,
      title: mid2Dropped ? "Mid-2 marks drop" : "Week 8 strain compounds",
      detail: mid2Dropped
        ? `Mid-2 dropped (${w8}% vs Mid-1 ${w4}%)—first visible warning`
        : "Multiple weeks of unaddressed strain",
      tone: "amber",
    },
    {
      week: crisisWeek,
      title: `Crisis at Week ${crisisWeek}`,
      detail: "Reaches crisis before receiving support",
      tone: "crisis",
    },
  ];

  return {
    firstAlertWeek: alertW,
    crisisWeek,
    waitStart: crisisWeek,
    waitEnd,
    mid2Dropped,
    withEvents,
    withoutEvents,
  };
}

export default function Timeline() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentWeek, setCurrentWeek } = useWeek();
  const allStudents = useMemo(() => getStudents(), []);
  const scopedStudents = useMemo(
    () => (user?.role === "mentor" ? getMentees(user.id) : allStudents),
    [user, allStudents]
  );

  const [selectedId, setSelectedId] = useState(
    () =>
      id ||
      (user?.id === "M01"
        ? "DEMO-017"
        : scopedStudents[0]?.id || "DEMO-017")
  );
  const [viewWeek, setViewWeek] = useState(() =>
    id ? currentWeek : 5
  );
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (id) {
      setSelectedId(id);
    }
  }, [id]);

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
        setIsPlaying(false);
        setViewWeek((prev) => Math.min(12, prev + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIsPlaying(false);
        setViewWeek((prev) => Math.max(1, prev - 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleDemoJump() {
    setIsPlaying(false);
    setCurrentWeek(5);
    navigate("/mentor?demo=priya");
  }

  // Advance one week every 1.5 seconds while playing
  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => {
      setViewWeek((prev) => {
        if (prev >= 12) {
          setIsPlaying(false);
          return 12;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const student = useMemo(() => {
    const found = getStudent(selectedId);
    if (found && (user?.role !== "mentor" || found.mentorId === user.id)) {
      return found;
    }
    return scopedStudents[0] || getStudent("DEMO-017") || allStudents[0];
  }, [selectedId, user, scopedStudents, allStudents]);

  const lanes = useMemo(() => buildStudentLanes(student), [student]);

  const withActiveEvents = useMemo(
    () => (lanes?.withEvents || []).filter((e) => e.week <= viewWeek),
    [lanes, viewWeek]
  );

  const withoutActiveEvents = useMemo(
    () => (lanes?.withoutEvents || []).filter((e) => e.week <= viewWeek),
    [lanes, viewWeek]
  );

  const isSupportedNow = useMemo(() => {
    if (!lanes || student?.story === "stable") return false;
    const supportedEvent = lanes.withEvents.find((e) => e.title === "Supported");
    return Boolean(supportedEvent && viewWeek >= supportedEvent.week);
  }, [lanes, student, viewWeek]);

  const inThreeWeekWait = Boolean(
    lanes?.waitStart &&
      viewWeek >= lanes.waitStart &&
      viewWeek <= lanes.waitEnd
  );

  function handleTogglePlay() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (viewWeek >= 12) {
      setViewWeek(1);
    }
    setIsPlaying(true);
  }

  function handleReset() {
    setIsPlaying(false);
    setViewWeek(1);
  }

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5">
      {/* Top navigation & student selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/mentor"
            className="drishti-pill-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mentor Dashboard</span>
          </Link>
          {student ? (
            <Link
              to={`/mentor/student/${student.id}`}
              className="drishti-pill-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <span>Open Student Detail</span>
            </Link>
          ) : null}
          {user?.id === "M01" ? (
            <button
              type="button"
              onClick={handleDemoJump}
              className="drishti-pill-butter inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo</span>
            </button>
          ) : null}
          {student ? (
            <Link
              to={`/actions?studentId=${encodeURIComponent(student.id)}`}
              state={{ studentId: student.id }}
              className="drishti-pill-dark inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1"
            >
              <span>Take action</span>
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="timeline-student-select"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]"
          >
            Student
          </label>
          <select
            id="timeline-student-select"
            value={student?.id || scopedStudents[0]?.id || "DEMO-017"}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setIsPlaying(false);
            }}
            className="min-h-[38px] rounded-full border border-black/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
          >
            {scopedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id}) · {s.story}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Controls: Week 1-12 slider + Play (1.5s/week) */}
      <Card tone="shell" className="p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="drishti-eyebrow">
              12-WEEK COMPARISON · {student?.name} ({student?.id})
            </p>
            <h1 className="text-3xl font-medium tracking-[-0.03em] text-[#111111] mt-1">
              With Drishti vs. Without Drishti
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="drishti-pill-dark min-h-[40px] text-xs font-medium px-4 py-2 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{viewWeek >= 12 ? "Replay" : "Play"} (1.5s/wk)</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset timeline to Week 1"
              className="drishti-pill-ghost min-h-[40px] text-xs font-semibold px-3.5 py-2 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Week 1</span>
            </button>
          </div>
        </div>

        {/* Week slider + clickable W1..W12 ticks */}
        <div className="mt-5 pt-4 border-t border-black/[0.06]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#111111] mb-2">
            <span>
              Viewing through{" "}
              <span className="font-mono bg-[#F7FAD2] border border-black/10 rounded-full px-2 py-0.5">
                Week {viewWeek}
              </span>{" "}
              of 12
            </span>
            <span className="font-mono text-[11px] text-[#5E5E64] font-normal">
              Drag slider or click any week
            </span>
          </div>
          <label htmlFor="timeline-week-slider" className="sr-only">
            Timeline week slider from 1 to 12
          </label>
          <input
            id="timeline-week-slider"
            type="range"
            min={1}
            max={12}
            step={1}
            value={viewWeek}
            onChange={(e) => {
              setIsPlaying(false);
              setViewWeek(Number(e.target.value));
            }}
            className="w-full accent-[#111111] h-2 cursor-pointer"
          />
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 mt-3">
            {WEEKS.map((w) => {
              const isCurrent = w === viewWeek;
              const isPast = w < viewWeek;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setViewWeek(w);
                  }}
                  className={`rounded-full py-1.5 font-mono text-[11px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                    isCurrent
                      ? "bg-[#111111] text-white"
                      : isPast
                        ? "bg-[#F7FAD2] text-[#111111] border border-black/10"
                        : "bg-white text-[#5E5E64] border border-black/[0.06] hover:bg-[#F3F3F0]"
                  }`}
                >
                  W{w}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Week 8 callout */}
      {viewWeek >= 8 &&
      student?.story !== "stable" &&
      student?.story !== "academic_dip" ? (
        <div
          role="status"
          className="rounded-[24px] border border-black/15 bg-[#F7FAD2] px-5 py-4 flex items-center gap-3 text-sm font-semibold text-[#111111]"
        >
          <AlertTriangle
            className="h-5 w-5 text-[#111111] shrink-0"
            aria-hidden="true"
          />
          <span>
            Mid-2 marks dropped. Drishti flagged this 3 weeks earlier.
          </span>
        </div>
      ) : null}

      {/* Week 12 closing callout */}
      {viewWeek === 12 &&
      student?.story !== "stable" &&
      student?.story !== "academic_dip" ? (
        <div
          role="status"
          className="rounded-[24px] border border-white/10 bg-[#141417] text-white px-6 py-4 flex items-center gap-3 shadow-[0_18px_48px_rgba(17,17,17,0.14)]"
        >
          <Sparkles className="h-5 w-5 text-[#F7FAD2] shrink-0" aria-hidden="true" />
          <p className="text-base font-medium">
            Caught 4 weeks earlier. 3 weeks of waiting avoided.
          </p>
        </div>
      ) : null}

      {/* Two synced lanes: visual 12-week track + milestone events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Lane 1: With Drishti */}
        <Card
          eyebrow="01 · EARLY DETECTION"
          title="With Drishti"
          subtitle="Events and early human care—no invented recovery metrics"
          action={
            isSupportedNow ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/15 bg-[#E9F3EC] px-2.5 py-1 text-xs font-semibold text-[#14532D]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                <span>Supported</span>
              </span>
            ) : lanes?.firstAlertWeek && viewWeek >= lanes.firstAlertWeek ? (
              <Tag variant="amber" />
            ) : (
              <Tag variant="steady" />
            )
          }
        >
          {/* 12-week synced bar */}
          <div className="grid grid-cols-12 gap-1 mb-4" aria-hidden="true">
            {WEEKS.map((w) => {
              const reached = w <= viewWeek;
              const isAlertW = lanes?.firstAlertWeek === w;
              const isRouteW =
                lanes?.firstAlertWeek && w === lanes.firstAlertWeek + 1;
              const isSuppW =
                lanes?.firstAlertWeek && w >= lanes.firstAlertWeek + 2;

              let barColor = "bg-[#F3F3F0]";
              if (reached) {
                if (isAlertW) barColor = "bg-[#F7FAD2] border border-black/15";
                else if (isRouteW) barColor = "bg-[#14532D]/60";
                else if (isSuppW) barColor = "bg-[#14532D]";
                else barColor = "bg-[#111111]/20";
              }
              return <div key={w} className={`h-3 rounded-full ${barColor}`} />;
            })}
          </div>

          <ul className="space-y-2.5">
            {withActiveEvents.map((ev, idx) => (
              <li
                key={`${ev.week}-${ev.title}-${idx}`}
                className={`rounded-2xl border px-4 py-3 flex items-start gap-3 ${
                  ev.tone === "supported" || ev.tone === "teal"
                    ? "border-[#14532D]/15 bg-[#E9F3EC]"
                    : ev.tone === "amber"
                      ? "border-black/15 bg-[#F7FAD2]"
                      : ev.tone === "crisis"
                        ? "border-[#991B1B]/20 bg-[#FEECEC]"
                        : "border-black/[0.06] bg-[#F8F8F6]"
                }`}
              >
                <span className="mt-0.5 font-mono text-xs font-bold text-[#111111] shrink-0 w-9">
                  W{ev.week}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111111]">
                    {ev.title}
                  </p>
                  <p className="text-xs text-[#5E5E64] mt-0.5 leading-relaxed">
                    {ev.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {/* Lane 2: Without Drishti */}
        <Card
          eyebrow="02 · SILOED BASELINE"
          title="Without Drishti"
          subtitle="Siloed signals miss early shifts until crisis and a 3-week wait"
          action={
            lanes?.crisisWeek && viewWeek >= lanes.crisisWeek ? (
              <Tag variant="crisis" />
            ) : viewWeek >= 8 && lanes?.mid2Dropped ? (
              <Tag variant="red" />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#F3F3F0] px-2.5 py-1 text-xs font-medium text-[#5E5E64]">
                <Clock className="h-3.5 w-3.5 text-[#5E5E64]" aria-hidden="true" />
                <span>Unspotted</span>
              </span>
            )
          }
        >
          {/* 12-week synced bar with 3-week grey wait bar after noSystemCrisisWeek */}
          <div className="grid grid-cols-12 gap-1 mb-4" aria-hidden="true">
            {WEEKS.map((w) => {
              const reached = w <= viewWeek;
              const isCrisisW = lanes?.crisisWeek === w;
              const isWaitW =
                lanes?.waitStart &&
                w > lanes.waitStart &&
                w <= lanes.waitEnd;

              let barColor = "bg-[#F3F3F0]";
              if (reached) {
                if (isCrisisW) barColor = "bg-[#991B1B]";
                else if (isWaitW) barColor = "bg-[#5E5E64]";
                else if (w >= 8 && lanes?.mid2Dropped) barColor = "bg-[#F7FAD2] border border-black/15";
                else barColor = "bg-[#111111]/15";
              }
              return <div key={w} className={`h-3 rounded-full ${barColor}`} />;
            })}
          </div>

          <ul className="space-y-2.5">
            {withoutActiveEvents.map((ev, idx) => (
              <li
                key={`${ev.week}-${ev.title}-${idx}`}
                className={`rounded-2xl border px-4 py-3 flex items-start gap-3 ${
                  ev.tone === "crisis"
                    ? "border-[#991B1B]/20 bg-[#FEECEC]"
                    : ev.tone === "amber"
                      ? "border-black/15 bg-[#F7FAD2]"
                      : "border-black/[0.06] bg-[#F8F8F6]"
                }`}
              >
                <span className="mt-0.5 font-mono text-xs font-bold text-[#111111] shrink-0 w-9">
                  W{ev.week}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111111]">
                    {ev.title}
                  </p>
                  <p className="text-xs text-[#5E5E64] mt-0.5 leading-relaxed">
                    {ev.detail}
                  </p>
                </div>
              </li>
            ))}

            {/* Explicit 3-week grey wait bar once crisis week is reached */}
            {lanes?.waitStart && viewWeek >= lanes.waitStart ? (
              <li className="rounded-2xl border border-white/10 bg-[#141417] text-white px-4 py-3.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#F7FAD2]" aria-hidden="true" />
                    <span>3-week wait for first counselling appointment</span>
                  </span>
                  <span className="font-mono text-[#F7FAD2]">
                    W{lanes.waitStart}–W{lanes.waitEnd}
                  </span>
                </div>
                <div className="mt-2.5 h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-[#F7FAD2] transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        ((viewWeek - lanes.waitStart + 1) / 3) * 100
                      )}%`,
                    }}
                  />
                </div>
                {inThreeWeekWait ? (
                  <p className="text-[11px] text-white/75 mt-2">
                    Currently waiting in Week {viewWeek} without an appointment.
                  </p>
                ) : null}
              </li>
            ) : null}
          </ul>
        </Card>
      </div>
    </main>
  );
}
