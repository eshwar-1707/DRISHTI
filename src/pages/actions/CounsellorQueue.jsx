import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  Check,
  Forward,
  PhoneCall,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import { useWeek } from "../../components/WeekContext";
import mentorsData from "../../data/mentors.json";
import { applyCohortLiveState } from "../../engine/liveState";
import { getSupportSuggestions } from "../../engine/routing";
import { getStudents, scoreWeek } from "../../engine/scoring";

const BOOKINGS_STORAGE_KEY = "drishti_counsellor_bookings";

function readStoredBookings() {
  try {
    const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredBookings(map) {
  try {
    window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

const QUEUE_FILTERS = [
  { key: "all", label: "All" },
  { key: "crisis", label: "Urgent" },
  { key: "red", label: "Referrals" },
  { key: "amber", label: "Escalated" },
];

export default function CounsellorQueue() {
  const {
    currentWeek,
    crisisEvents,
    mentorOutcomes,
    checkIns,
    consentByStudent,
    supportRequests,
    studentMessages,
  } = useWeek();
  const [bookings, setBookings] = useState(() => readStoredBookings());
  const [tierFilter, setTierFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    writeStoredBookings(bookings);
  }, [bookings]);

  const mentorMap = useMemo(
    () => new Map(mentorsData.map((m) => [m.id, m])),
    []
  );

  // Build prioritized queue:
  // 1. Crisis events first (live crisisEvents + urgentHelp in students.json)
  // 2. Red referrals (mentor-referred to Student Counsellor + engine level === "red")
  // 3. Escalated amber alerts (unaddressed amber alerts or amber alerts persisted >1 week)
  const queueItems = useMemo(() => {
    const students = applyCohortLiveState(getStudents(), {
      checkIns,
      consentByStudent,
      crisisEvents,
    });
    const studentById = new Map(students.map((s) => [s.id, s]));

    const outcomeByStudent = new Map();
    for (const o of mentorOutcomes || []) {
      if (o.week === currentWeek && !outcomeByStudent.has(o.studentId)) {
        outcomeByStudent.set(o.studentId, o);
      }
    }

    const checkInNoteByStudent = new Map();
    for (const c of checkIns || []) {
      if (c.week === currentWeek && c.note) {
        checkInNoteByStudent.set(c.studentId, c.note);
      }
    }

    const liveCrisisByStudent = new Map();
    for (const ev of crisisEvents || []) {
      if (ev.week === currentWeek && !liveCrisisByStudent.has(ev.studentId)) {
        liveCrisisByStudent.set(ev.studentId, ev);
      }
    }

    const callbackSet = new Set(
      (supportRequests || [])
        .filter((r) => r.week === currentWeek && r.type === "counsellor")
        .map((r) => r.studentId)
    );

    const messageByStudent = new Map();
    for (const m of studentMessages || []) {
      if (m.week === currentWeek && m.message && !messageByStudent.has(m.studentId)) {
        messageByStudent.set(m.studentId, m.message);
      }
    }

    const tier1Crisis = [];
    const tier2RedOrReferred = [];
    const tier3EscalatedAmber = [];
    const addedIds = new Set();

    // First ensure live crisisEvents appear at the very top (newest first)
    for (const ev of crisisEvents || []) {
      if (ev.week !== currentWeek || addedIds.has(ev.studentId)) continue;
      const student = studentById.get(ev.studentId);
      if (!student) continue;
      const result = scoreWeek(student, currentWeek);
      const reasons = [
        { signal: "urgentHelp", text: "Requested immediate help" },
        ...(result.reasons || []).filter((r) => r.signal !== "urgentHelp"),
      ].slice(0, 3);
      const suggestions = getSupportSuggestions(
        student,
        { ...result, level: "crisis", reasons },
        currentWeek,
        checkInNoteByStudent.get(student.id) || ""
      );

      tier1Crisis.push({
        student,
        tier: "crisis",
        tagVariant: "crisis",
        badgeText: `Urgent event · ${new Date(ev.time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`,
        reasons,
        suggestions,
        outcome: outcomeByStudent.get(student.id) || null,
        hasCallback: callbackSet.has(student.id),
        directMessage: messageByStudent.get(student.id) || "",
      });
      addedIds.add(student.id);
    }

    // Score remaining students for currentWeek
    for (const student of students) {
      if (addedIds.has(student.id)) continue;

      const result = scoreWeek(student, currentWeek);
      const outcome = outcomeByStudent.get(student.id) || null;
      const isCounsellorReferral =
        outcome?.action === "referred" &&
        outcome?.routedTo === "Student Counsellor";
      const hasCallback = callbackSet.has(student.id);
      const extraNote = checkInNoteByStudent.get(student.id) || "";
      const suggestions = getSupportSuggestions(
        student,
        result,
        currentWeek,
        extraNote
      );

      if (result.level === "crisis") {
        tier1Crisis.push({
          student,
          tier: "crisis",
          tagVariant: "crisis",
          badgeText: "Urgent-help override triggered",
          reasons: result.reasons,
          suggestions,
          outcome,
          hasCallback,
          directMessage: messageByStudent.get(student.id) || "",
        });
        addedIds.add(student.id);
      } else if (result.level === "red" || isCounsellorReferral || hasCallback) {
        const badgeText = hasCallback && !isCounsellorReferral && result.level !== "red"
          ? "Student requested callback"
          : isCounsellorReferral
            ? "Referred by mentor"
            : "Multi-layer escalation";
        const reasons = hasCallback
          ? [
              { signal: "callbackRequest", text: "Requested counsellor callback" },
              ...(result.reasons || []),
            ].slice(0, 3)
          : result.reasons;
        tier2RedOrReferred.push({
          student,
          tier: "red",
          tagVariant: "red",
          badgeText,
          reasons,
          suggestions,
          outcome,
          hasCallback,
          directMessage: messageByStudent.get(student.id) || "",
          overallSort: result.overall,
        });
        addedIds.add(student.id);
      } else if (result.level === "amber" && outcome?.action !== "false_alarm") {
        const prevResult =
          currentWeek > 1 ? scoreWeek(student, currentWeek - 1) : null;
        const multiWeekUnactioned =
          prevResult && prevResult.level !== "none" && !outcome;

        tier3EscalatedAmber.push({
          student,
          tier: "amber",
          tagVariant: "amber",
          badgeText: multiWeekUnactioned
            ? "Escalated after 5 days without mentor action"
            : "Escalated amber watch",
          reasons: result.reasons,
          suggestions,
          outcome,
          hasCallback: false,
          directMessage: messageByStudent.get(student.id) || "",
          overallSort: result.overall,
        });
        addedIds.add(student.id);
      }
    }

    tier2RedOrReferred.sort((a, b) => (b.overallSort || 0) - (a.overallSort || 0));
    tier3EscalatedAmber.sort((a, b) => (b.overallSort || 0) - (a.overallSort || 0));

    return [...tier1Crisis, ...tier2RedOrReferred, ...tier3EscalatedAmber];
  }, [
    currentWeek,
    crisisEvents,
    mentorOutcomes,
    checkIns,
    consentByStudent,
    supportRequests,
    studentMessages,
  ]);

  const counts = useMemo(() => {
    const out = { all: queueItems.length, crisis: 0, red: 0, amber: 0 };
    for (const item of queueItems) {
      out[item.tier] = (out[item.tier] || 0) + 1;
    }
    return out;
  }, [queueItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return queueItems.filter((item) => {
      if (tierFilter !== "all" && item.tier !== tierFilter) return false;
      if (!q) return true;
      const mentorName = mentorMap.get(item.student.mentorId)?.name || "";
      return (
        item.student.name.toLowerCase().includes(q) ||
        item.student.id.toLowerCase().includes(q) ||
        item.student.branch.toLowerCase().includes(q) ||
        mentorName.toLowerCase().includes(q)
      );
    });
  }, [queueItems, tierFilter, searchQuery, mentorMap]);

  function handleBookSlot(studentId) {
    const key = `${studentId}:${currentWeek}`;
    setBookings((prev) => ({
      ...prev,
      [key]: {
        studentId,
        week: currentWeek,
        bookedAt: new Date().toISOString(),
        slotWindow: "Priority slot within 48 hours",
      },
    }));
  }

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5">
      {/* Header summary */}
      <Card tone="shell" className="p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="drishti-eyebrow">
              CAMPUS COUNSELLING CELL · WEEK{" "}
              {String(currentWeek).padStart(2, "0")}
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111111] mt-1.5 leading-[1.04]">
              Counsellor Triage Queue
            </h1>
            <p className="text-[13px] text-[#5E5E64] mt-2">
              Ordered strictly: Crisis events first, then Red referrals, then
              escalated Amber alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Tag variant="crisis">Urgent: {counts.crisis}</Tag>
            <Tag variant="red">Referrals: {counts.red}</Tag>
            <Tag variant="amber">Escalated: {counts.amber}</Tag>
          </div>
        </div>
      </Card>

      {/* Tele-MANAS banner when urgent crisis items are present */}
      {counts.crisis > 0 ? (
        <div
          role="status"
          className="rounded-[24px] border border-white/10 bg-[#141417] text-white px-5 py-4 shadow-[0_18px_48px_rgba(17,17,17,0.14)] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 text-sm font-medium text-white">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#991B1B] text-[#F7FAD2]">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              {counts.crisis} urgent crisis signal(s) awaiting immediate outreach
              · National helpline: Tele-MANAS 14416
            </span>
          </div>
          <a
            href="tel:14416"
            className="drishti-pill-butter min-h-[40px] text-xs font-semibold px-4 py-2 inline-flex items-center gap-1.5"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tele-MANAS 14416</span>
          </a>
        </div>
      ) : null}

      {/* Filter chips + Search */}
      {queueItems.length > 0 ? (
        <Card>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div
              role="group"
              aria-label="Filter queue by priority tier"
              className="flex flex-wrap items-center gap-2"
            >
              {QUEUE_FILTERS.map((opt) => {
                const active = tierFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTierFilter(opt.key)}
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
                      {counts[opt.key] || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-80 shrink-0">
              <label htmlFor="counsellor-search" className="sr-only">
                Search queue by student name, ID, branch, or mentor
              </label>
              <Search
                className="h-4 w-4 text-[#5E5E64] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="counsellor-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, ID, branch, or mentor"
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
        </Card>
      ) : null}

      {/* Queue list */}
      {queueItems.length === 0 ? (
        <Card title="Queue clear">
          <p className="text-sm text-[#5E5E64]">
            No crisis events, referrals, or escalated alerts in Week{" "}
            {currentWeek}.
          </p>
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card title="No matching students">
          <p className="text-sm text-[#5E5E64]">
            No queue entries match your current filter or search.
          </p>
          <button
            type="button"
            onClick={() => {
              setTierFilter("all");
              setSearchQuery("");
            }}
            className="drishti-pill-ghost mt-3 px-4 py-1.5 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            Show full queue
          </button>
        </Card>
      ) : (
        <div className="flex flex-col gap-3.5">
          {filteredItems.map((item) => {
            const {
              student,
              tagVariant,
              badgeText,
              reasons,
              suggestions,
              outcome,
              hasCallback,
              directMessage,
            } = item;
            const mentor = mentorMap.get(student.mentorId);
            const bookingKey = `${student.id}:${currentWeek}`;
            const booked = bookings[bookingKey];

            return (
              <Card key={student.id}>
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                  {/* Left: identity, reasons, routing */}
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-medium tracking-[-0.02em] text-[#111111]">
                        {student.name}
                      </h2>
                      <span className="font-mono text-xs text-[#5E5E64]">
                        {student.id}
                      </span>
                      <Tag variant={tagVariant} />
                      <span className="rounded-full bg-[#F3F3F0] border border-black/[0.06] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#5E5E64]">
                        {badgeText}
                      </span>
                      {hasCallback && badgeText !== "Student requested callback" ? (
                        <span className="rounded-full bg-[#F7FAD2] border border-black/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#111111]">
                          Callback requested
                        </span>
                      ) : null}
                    </div>

                    {directMessage ? (
                      <div className="rounded-2xl border border-[#991B1B]/20 bg-[#FEECEC] px-3.5 py-2 text-xs text-[#111111]">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#991B1B] mr-2">
                          Student note:
                        </span>
                        <span>&ldquo;{directMessage}&rdquo;</span>
                      </div>
                    ) : null}

                    <p className="text-xs text-[#5E5E64]">
                      Year {student.year} {student.branch} · Mentor:{" "}
                      {mentor?.name || student.mentorId}
                      {outcome
                        ? ` · Mentor logged: ${outcome.action.replace("_", " ")}${
                            outcome.routedTo ? ` → ${outcome.routedTo}` : ""
                          }`
                        : ""}
                    </p>

                    {/* Reasons */}
                    {reasons.length > 0 ? (
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64] mb-1.5">
                          Reasons
                        </p>
                        <ul className="flex flex-wrap gap-2">
                          {reasons.map((r, idx) => (
                            <li
                              key={`${r.signal}-${idx}`}
                              className="rounded-full border border-black/[0.06] bg-[#F8F8F6] px-3.5 py-1.5 text-xs font-medium text-[#111111]"
                            >
                              {r.text}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {/* Routing suggestions */}
                    {suggestions.length > 0 ? (
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64] mb-1.5">
                          Routing suggestions
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {suggestions.map((s) => (
                            <span
                              key={s.department}
                              className="inline-flex items-center gap-1.5 rounded-2xl border border-black/10 bg-[#F7FAD2] px-3.5 py-1.5 text-xs text-[#111111]"
                            >
                              <Forward
                                className="h-3.5 w-3.5 text-[#111111] shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                <strong>{s.department}:</strong> {s.nextStep}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* Right: Simulated 48h slot booking + detail link */}
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0 lg:w-64">
                    {booked ? (
                      <div
                        role="status"
                        className="rounded-full border border-[#14532D]/15 bg-[#E9F3EC] px-4 py-2.5 text-xs font-semibold text-[#14532D] flex items-center justify-center gap-2"
                      >
                        <Check
                          className="h-4 w-4 text-[#14532D] shrink-0"
                          aria-hidden="true"
                        />
                        <span>Priority slot booked (within 48 hours)</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBookSlot(student.id)}
                        className="drishti-pill-dark min-h-[42px] text-xs font-medium px-4 py-2 inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                      >
                        <CalendarCheck className="h-4 w-4 text-[#F7FAD2]" aria-hidden="true" />
                        <span>Book slot within 48 hours</span>
                      </button>
                    )}

                    <Link
                      to={`/actions?studentId=${encodeURIComponent(student.id)}`}
                      className="drishti-pill-ghost min-h-[40px] text-xs font-semibold px-4 py-2 inline-flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    >
                      Open Action Panel
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
