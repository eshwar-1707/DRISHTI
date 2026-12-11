import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  PhoneCall,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import { useAuth } from "../../components/AuthContext";
import { useWeek } from "../../components/WeekContext";
import mentorsData from "../../data/mentors.json";
import { applyCohortLiveState } from "../../engine/liveState";
import { getMentees, getMentorAlerts } from "../../engine/scoring";

const LEVEL_RANK = {
  crisis: 0,
  red: 1,
  amber: 2,
  none: 3,
};

const FILTER_OPTIONS = [
  { key: "all", label: "All" },
  { key: "crisis", label: "Urgent" },
  { key: "red", label: "Refer to counsellor" },
  { key: "amber", label: "Needs a check-in" },
  { key: "none", label: "Steady" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const {
    currentWeek,
    setCurrentWeek,
    crisisEvents,
    mentorOutcomes,
    checkIns,
    consentByStudent,
  } = useWeek();
  const mentorId = user?.role === "mentor" ? user.id : "M01";
  const [searchParams, setSearchParams] = useSearchParams();
  const [levelFilter, setLevelFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedId, setHighlightedId] = useState(() =>
    mentorId === "M01" && searchParams.get("demo") === "priya"
      ? "DEMO-017"
      : null
  );
  const rowRefs = useRef({});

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
    setLevelFilter("all");
    setSearchQuery("");
    setHighlightedId("DEMO-017");
    if (searchParams.get("demo") !== "priya") {
      setSearchParams({ demo: "priya" });
    }
    window.setTimeout(() => {
      rowRefs.current["DEMO-017"]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 60);
  }

  const mentor = useMemo(
    () =>
      mentorsData.find((m) => m.id === mentorId) || {
        id: mentorId,
        name: user?.name || "Faculty Mentor",
        department: user?.department || "CSE",
      },
    [mentorId, user?.name, user?.department]
  );

  // Build ranked list: crisis -> red -> amber (capped at 5 by getMentorAlerts) -> steady
  const rankedMentees = useMemo(() => {
    const allMentees = applyCohortLiveState(getMentees(mentorId), {
      checkIns,
      consentByStudent,
      crisisEvents,
    });
    const engineAlerts = getMentorAlerts(mentorId, currentWeek, {
      mentees: allMentees,
    });
    const alertMap = new Map(
      engineAlerts.map(({ student, result }) => [student.id, result])
    );

    const liveCrisisIds = new Set(
      (crisisEvents || [])
        .filter((ev) => ev.week === currentWeek)
        .map((ev) => ev.studentId)
    );

    const outcomeMap = new Map(
      (mentorOutcomes || [])
        .filter((o) => o.week === currentWeek)
        .map((o) => [o.studentId, o])
    );

    // Keep engine alert ordering for alerted students, then append steady students
    const alertOrderIndex = new Map(
      engineAlerts.map(({ student }, idx) => [student.id, idx])
    );

    const rows = allMentees.map((student) => {
      const engineResult = alertMap.get(student.id);
      const isLiveCrisis = liveCrisisIds.has(student.id);

      let level = engineResult?.level || "none";
      let firstReason =
        engineResult?.reasons?.[0]?.text ||
        (currentWeek <= 4
          ? "Building personal 4-week baseline"
          : "Tracking close to her usual 4-week rhythm");

      if (isLiveCrisis && level !== "crisis") {
        level = "crisis";
        firstReason = "Requested immediate help";
      }

      return {
        student,
        level,
        firstReason,
        outcome: outcomeMap.get(student.id) || null,
        engineOrder: alertOrderIndex.has(student.id)
          ? alertOrderIndex.get(student.id)
          : Number.MAX_SAFE_INTEGER,
      };
    });

    return rows.sort((a, b) => {
      const rankDiff = LEVEL_RANK[a.level] - LEVEL_RANK[b.level];
      if (rankDiff !== 0) return rankDiff;
      if (a.engineOrder !== b.engineOrder) {
        return a.engineOrder - b.engineOrder;
      }
      return a.student.name.localeCompare(b.student.name);
    });
  }, [mentorId, currentWeek, crisisEvents, mentorOutcomes, checkIns, consentByStudent]);

  const counts = useMemo(() => {
    const summary = {
      crisis: 0,
      red: 0,
      amber: 0,
      none: 0,
      total: rankedMentees.length,
    };
    for (const row of rankedMentees) {
      summary[row.level] = (summary[row.level] || 0) + 1;
    }
    return summary;
  }, [rankedMentees]);

  const alertCount = counts.crisis + counts.red + counts.amber;

  const filteredMentees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedMentees.filter(({ student, level }) => {
      if (levelFilter !== "all" && level !== levelFilter) return false;
      if (!q) return true;
      return (
        student.name.toLowerCase().includes(q) ||
        student.id.toLowerCase().includes(q)
      );
    });
  }, [rankedMentees, levelFilter, searchQuery]);

  function getFilterCount(key) {
    if (key === "all") return counts.total;
    return counts[key] || 0;
  }

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5">
      {/* Mentor Header + 4 Level Counts */}
      <Card tone="shell" className="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div>
            <p className="drishti-eyebrow">
              FACULTY MENTOR · {mentor.department} · WEEK{" "}
              {String(currentWeek).padStart(2, "0")}
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111111] mt-1.5 leading-[1.04]">
              {mentor.name}
            </h1>
            <p className="text-[13px] text-[#5E5E64] mt-2 inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#111111]" aria-hidden="true" />
              <span>
                {counts.total} mentees · compared only with each student&apos;s
                own 4-week baseline
              </span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {mentorId === "M01" ? (
                <button
                  type="button"
                  onClick={handleDemoJump}
                  className="drishti-pill-butter min-h-[36px] px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Demo: Priya Week 5</span>
                </button>
              ) : null}
              <span className="font-mono text-[11px] text-[#5E5E64]">
                SHORTCUT: &larr; / &rarr; KEYS SWITCH WEEKS
              </span>
            </div>
          </div>

          <div
            aria-label="Mentee summary counts"
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0"
          >
            <div className="rounded-[20px] border border-white/10 bg-[#141417] text-white px-4 py-3 shadow-sm">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#F7FAD2]">
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Urgent</span>
              </div>
              <p className="font-mono text-2xl font-semibold text-white mt-1.5 tabular-nums">
                {counts.crisis}
              </p>
            </div>

            <div className="rounded-[20px] border border-[#991B1B]/15 bg-[#FEECEC] px-4 py-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#991B1B]">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Refer</span>
              </div>
              <p className="font-mono text-2xl font-semibold text-[#991B1B] mt-1.5 tabular-nums">
                {counts.red}
              </p>
            </div>

            <div className="rounded-[20px] border border-black/10 bg-[#F7FAD2] px-4 py-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#111111]">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Check-in</span>
              </div>
              <p className="font-mono text-2xl font-semibold text-[#111111] mt-1.5 tabular-nums">
                {counts.amber}
              </p>
            </div>

            <div className="rounded-[20px] border border-[#14532D]/15 bg-[#E9F3EC] px-4 py-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#14532D]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Steady</span>
              </div>
              <p className="font-mono text-2xl font-semibold text-[#14532D] mt-1.5 tabular-nums">
                {counts.none}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Calm all-steady callout when zero alerts in this week */}
      {alertCount === 0 ? (
        <div
          role="status"
          className="rounded-[24px] border border-[#14532D]/15 bg-[#E9F3EC] px-5 py-4 flex items-center gap-2.5 text-sm font-medium text-[#14532D]"
        >
          <CheckCircle2
            className="h-5 w-5 text-[#14532D] shrink-0"
            aria-hidden="true"
          />
          <span>All {counts.total} mentees look steady this week.</span>
        </div>
      ) : null}

      {/* Filter chips + Search */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div
            role="group"
            aria-label="Filter mentees by status"
            className="flex flex-wrap items-center gap-2"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = levelFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevelFilter(opt.key)}
                  className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                    active
                      ? "bg-[#111111] border-[#111111] text-white shadow-sm"
                      : "bg-[#F3F3F0] border-black/[0.06] text-[#5E5E64] hover:bg-[#EAEAE5] hover:text-[#111111]"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      active
                        ? "bg-[#F7FAD2] text-[#111111]"
                        : "bg-white text-[#5E5E64]"
                    }`}
                  >
                    {getFilterCount(opt.key)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <label htmlFor="mentee-search" className="sr-only">
              Search mentees by name or ID
            </label>
            <Search
              className="h-4 w-4 text-[#5E5E64] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="mentee-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or ID (e.g. Priya)"
              className="w-full min-h-[40px] rounded-full border border-black/15 bg-[#F8F8F6] pl-10 pr-9 py-1.5 text-sm text-[#111111] placeholder:text-[#5E5E64]/65 focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#5E5E64] hover:text-[#111111] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Ranked mentee list */}
        <div className="mt-5">
          {filteredMentees.length === 0 ? (
            <div className="rounded-2xl border border-black/[0.06] bg-[#F8F8F6] px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#111111]">
                {alertCount === 0 && !searchQuery.trim()
                  ? `All ${counts.total} mentees look steady this week.`
                  : "No mentees match your current filter or search."}
              </p>
              {(levelFilter !== "all" || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setLevelFilter("all");
                    setSearchQuery("");
                  }}
                  className="drishti-pill-ghost mt-3 px-4 py-1.5 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  Show all mentees
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.06] rounded-[20px] border border-black/[0.08] overflow-hidden bg-white">
              {filteredMentees.map(({ student, level, firstReason, outcome }) => {
                const tagVariant = level === "none" ? "steady" : level;
                const isHighlighted = highlightedId === student.id;
                return (
                  <li
                    key={student.id}
                    ref={(el) => {
                      rowRefs.current[student.id] = el;
                    }}
                    className={`px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                      isHighlighted
                        ? "bg-[#F7FAD2]/60 ring-2 ring-inset ring-[#111111]"
                        : "hover:bg-[#F8F8F6]"
                    }`}
                  >
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#111111]">
                          {student.name}
                        </span>
                        <span className="font-mono text-[11px] text-[#5E5E64]">
                          {student.id}
                        </span>
                        <Tag variant={tagVariant} />
                        {isHighlighted ? (
                          <span className="rounded-full bg-[#111111] text-[#F7FAD2] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em]">
                            Demo focus
                          </span>
                        ) : null}
                        {outcome ? (
                          <span className="rounded-full bg-[#F3F3F0] border border-black/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#5E5E64]">
                            Logged: {outcome.action.replace("_", " ")}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-[#5E5E64] truncate sm:whitespace-normal">
                        {firstReason}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <Link
                        to={`/mentor/student/${student.id}`}
                        className="drishti-pill-dark min-h-[38px] px-4 py-2 text-xs font-medium inline-flex items-center justify-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1"
                      >
                        <span>Open</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </main>
  );
}
