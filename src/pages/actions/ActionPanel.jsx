import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Forward,
  MessageSquare,
  PhoneCall,
  Send,
  UserCheck,
  XCircle,
} from "lucide-react";
import Card from "../../components/Card";
import Tag from "../../components/Tag";
import { useAuth } from "../../components/AuthContext";
import { useWeek } from "../../components/WeekContext";
import {
  getAllSupportDepartments,
  getSupportSuggestions,
} from "../../engine/routing";
import { applyStudentLiveState } from "../../engine/liveState";
import {
  getMentees,
  getStudent,
  getStudents,
  scoreWeek,
} from "../../engine/scoring";

// Warm outreach templates: never mention data points, scores, or labels.
// NOTE: Telugu and Hindi templates below are marked for review by a native speaker on the team.
const MESSAGE_TEMPLATES = {
  en: {
    label: "English",
    needsNativeReview: false,
    buildText: (firstName) =>
      `Hi ${firstName}, haven't seen you around much lately. Free for a quick chat this week?`,
  },
  te: {
    label: "Telugu",
    needsNativeReview: true, // Review with native Telugu speaker on team
    buildText: (firstName) =>
      `హాయ్ ${firstName}, ఈ మధ్య మీరు ఎక్కువగా కనిపించట్లేదు. ఈ వారం ఒక చిన్న మాటకు టైమ్ దొరుకుతుందా?`,
  },
  hi: {
    label: "Hindi",
    needsNativeReview: true, // Review with native Hindi speaker on team
    buildText: (firstName) =>
      `नमस्ते ${firstName}, पिछले कुछ दिनों से आपसे मुलाकात नहीं हुई। क्या इस हफ्ते थोड़ी देर बात करने का समय मिलेगा?`,
  },
};

export default function ActionPanel() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const {
    currentWeek,
    consentByStudent,
    checkIns,
    crisisEvents,
    mentorOutcomes,
    recordMentorOutcome,
  } = useWeek();

  const allStudents = useMemo(() => getStudents(), []);
  const scopedStudents = useMemo(
    () => (user?.role === "mentor" ? getMentees(user.id) : allStudents),
    [user, allStudents]
  );

  const initialStudentId =
    searchParams.get("studentId") ||
    location.state?.studentId ||
    (user?.role === "mentor" && user?.id !== "M01"
      ? scopedStudents[0]?.id || "DEMO-017"
      : "DEMO-017");

  const [selectedId, setSelectedId] = useState(initialStudentId);

  useEffect(() => {
    const paramId = searchParams.get("studentId") || location.state?.studentId;
    if (paramId && paramId !== selectedId) {
      setSelectedId(paramId);
    }
  }, [searchParams, location.state, selectedId]);

  const rawStudent = useMemo(() => {
    const found = getStudent(selectedId);
    if (found && (user?.role !== "mentor" || found.mentorId === user.id)) {
      return found;
    }
    return scopedStudents[0] || getStudent("DEMO-017") || allStudents[0];
  }, [selectedId, user, scopedStudents, allStudents]);

  const student = useMemo(
    () =>
      applyStudentLiveState(rawStudent, {
        checkIns,
        consentByStudent,
        crisisEvents,
      }),
    [rawStudent, checkIns, consentByStudent, crisisEvents]
  );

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

  const effectiveLevel = hasLiveCrisis ? "crisis" : result?.level || "none";

  const topReasons = useMemo(() => {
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

  const studentCheckInNote = useMemo(() => {
    if (!student) return "";
    const match = (checkIns || []).find(
      (c) => c.studentId === student.id && c.week === currentWeek
    );
    return match?.note || "";
  }, [student, checkIns, currentWeek]);

  const suggestions = useMemo(() => {
    if (!student || !result) return [];
    return getSupportSuggestions(student, result, currentWeek, studentCheckInNote);
  }, [student, result, currentWeek, studentCheckInNote]);

  const allDepartments = useMemo(() => getAllSupportDepartments(), []);
  const referralOptions = suggestions.length > 0 ? suggestions : allDepartments;

  const [language, setLanguage] = useState("en");
  const [messageText, setMessageText] = useState(() =>
    MESSAGE_TEMPLATES.en.buildText(
      (rawStudent?.name || "Priya").split(" ")[0]
    )
  );
  const [referTarget, setReferTarget] = useState(
    () => referralOptions[0]?.department || "Student Counsellor"
  );
  const [mentorNote, setMentorNote] = useState("");
  const [savedFeedback, setSavedFeedback] = useState(null);

  useEffect(() => {
    const firstName = (student?.name || "Priya").split(" ")[0];
    setMessageText(MESSAGE_TEMPLATES[language].buildText(firstName));
  }, [language, student?.name]);

  useEffect(() => {
    if (referralOptions.length > 0) {
      setReferTarget(referralOptions[0].department);
    }
  }, [student?.id, currentWeek, referralOptions]);

  const existingOutcome = useMemo(
    () =>
      (mentorOutcomes || []).find(
        (o) => o.studentId === student?.id && o.week === currentWeek
      ) || null,
    [mentorOutcomes, student?.id, currentWeek]
  );

  function handleSelectStudent(newId) {
    setSelectedId(newId);
    setSearchParams({ studentId: newId });
    setSavedFeedback(null);
  }

  function saveAction(action, routedTo, note) {
    if (!student) return;
    const payload = {
      studentId: student.id,
      week: currentWeek,
      action,
      routedTo,
      note: note.trim(),
      senderName: user?.name || "Care Team",
    };
    recordMentorOutcome(payload);
    setSavedFeedback(payload);
  }

  if (!student) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Card title="Action Panel">
          <p className="text-sm text-slate-600">No student selected.</p>
        </Card>
      </main>
    );
  }

  const activeTemplate = MESSAGE_TEMPLATES[language];

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5">
      {/* Top navigation + student switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {user?.role === "mentor" ? (
            <>
              <Link
                to="/mentor"
                className="drishti-pill-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mentor Dashboard</span>
              </Link>
              <Link
                to={`/mentor/student/${student.id}`}
                className="drishti-pill-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <span>Student Detail</span>
              </Link>
            </>
          ) : (
            <Link
              to="/counsellor"
              className="drishti-pill-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Counsellor Queue</span>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="action-student-select"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]"
          >
            Student
          </label>
          <select
            id="action-student-select"
            value={student.id}
            onChange={(e) => handleSelectStudent(e.target.value)}
            className="min-h-[38px] rounded-full border border-black/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
          >
            {scopedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top card: Student header + 3 reasons */}
      <Card
        tone="shell"
        eyebrow={`ACTION PANEL · WEEK ${String(currentWeek).padStart(2, "0")}`}
        title={`${student.name} (${student.id})`}
        subtitle={`${student.year} Yr ${student.branch} · ${student.hosteller ? "Hosteller" : "Day scholar"}`}
        action={
          <Tag
            variant={effectiveLevel === "none" ? "steady" : effectiveLevel}
          />
        }
      >
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64] mb-2.5">
          Top 3 reasons for check-in
        </h3>
        {topReasons.length > 0 ? (
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {topReasons.map((reason, idx) => (
              <li
                key={`${reason.signal}-${idx}`}
                className="rounded-2xl border border-black/[0.08] bg-white px-4 py-3 flex items-start gap-2.5"
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[#F7FAD2] font-mono text-[10px] font-semibold mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-xs font-medium text-[#111111] leading-snug">
                  {reason.text}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#5E5E64] rounded-2xl border border-black/[0.06] bg-white px-4 py-3">
            No multi-layer decline flagged for Week {currentWeek}. You can still
            log a supportive check-in below.
          </p>
        )}

        {existingOutcome ? (
          <div
            role="status"
            className="mt-3 rounded-2xl border border-[#14532D]/15 bg-[#E9F3EC] px-4 py-2.5 text-xs font-medium text-[#14532D] flex flex-wrap items-center gap-2"
          >
            <CheckCircle2
              className="h-4 w-4 text-[#14532D] shrink-0"
              aria-hidden="true"
            />
            <span>
              Latest saved outcome for Week {currentWeek}:{" "}
              <strong>{existingOutcome.action.replace("_", " ")}</strong>
              {existingOutcome.routedTo
                ? ` → ${existingOutcome.routedTo}`
                : ""}
            </span>
          </div>
        ) : null}
      </Card>

      {/* Main workspace: Message Composer + Routing / Outcome Buttons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Warm Message Composer */}
        <Card
          eyebrow="01 · OUTREACH COMPOSER"
          title="Warm outreach message"
          subtitle="Messages stay supportive and never mention data points, scores, or labels"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div
              role="radiogroup"
              aria-label="Message language"
              className="inline-flex rounded-full border border-black/[0.08] bg-[#F3F3F0] p-1 gap-1"
            >
              {Object.entries(MESSAGE_TEMPLATES).map(([code, cfg]) => {
                const selected = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setLanguage(code)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                      selected
                        ? "bg-[#111111] text-white shadow-sm"
                        : "text-[#5E5E64] hover:text-[#111111]"
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {activeTemplate.needsNativeReview ? (
            <div className="mb-3 rounded-2xl border border-black/15 bg-[#F7FAD2] px-3.5 py-2.5 text-xs text-[#111111] flex items-start gap-2">
              <AlertTriangle
                className="h-4 w-4 text-[#111111] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {activeTemplate.label} template — marked for review by a native
                speaker on the team before live campus use.
              </span>
            </div>
          ) : null}

          <label htmlFor="mentor-message-box" className="sr-only">
            Editable warm message to student
          </label>
          <textarea
            id="mentor-message-box"
            rows={4}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="w-full rounded-2xl border border-black/15 bg-[#F8F8F6] px-4 py-3 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
          />

          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                saveAction("messaged", "Student (simulated message)", messageText)
              }
              className="drishti-pill-dark min-h-[42px] text-xs font-medium px-4 py-2 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              <Send className="h-3.5 w-3.5 text-[#F7FAD2]" aria-hidden="true" />
              <span>Send (simulated)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                saveAction(
                  "met",
                  "Mentor check-in",
                  mentorNote || "Met in person for a supportive check-in"
                )
              }
              className="drishti-pill-ghost min-h-[42px] text-xs font-semibold px-4 py-2 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
              <span>Met in person</span>
            </button>

            <button
              type="button"
              onClick={() =>
                saveAction(
                  "false_alarm",
                  null,
                  mentorNote || "Marked as not needed: false alarm"
                )
              }
              className="drishti-pill-ghost min-h-[42px] text-xs font-semibold px-4 py-2 inline-flex items-center gap-1.5 text-[#5E5E64] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <XCircle className="h-3.5 w-3.5 text-[#5E5E64]" aria-hidden="true" />
              <span>Not needed: false alarm</span>
            </button>
          </div>
        </Card>

        {/* Smart Support Routing ("Refer to...") */}
        <Card
          eyebrow="02 · SUPPORT ROUTING"
          title="Refer to campus support"
          subtitle="Ordered suggestions matched from worry chips and alert reasons"
        >
          <div className="space-y-2.5 mb-4">
            {referralOptions.map((item) => {
              const isSelected = referTarget === item.department;
              return (
                <button
                  key={item.department}
                  type="button"
                  onClick={() => setReferTarget(item.department)}
                  className={`w-full text-left rounded-2xl border p-3.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                    isSelected
                      ? "border-[#111111] bg-[#F7FAD2] ring-1 ring-[#111111]"
                      : "border-black/[0.08] bg-[#F8F8F6] hover:bg-[#F3F3F0]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#111111]">
                      {item.department}
                    </span>
                    {isSelected ? (
                      <Check
                        className="h-4 w-4 text-[#111111] shrink-0"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <p className="text-xs text-[#5E5E64] mt-0.5">{item.why}</p>
                  <p className="font-mono text-[11px] font-medium text-[#111111] mt-1.5">
                    Next step: {item.nextStep}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-3 pt-3 border-t border-black/[0.06]">
            <div>
              <label
                htmlFor="mentor-outcome-note"
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64] mb-1.5"
              >
                Optional handoff / check-in note
              </label>
              <input
                id="mentor-outcome-note"
                type="text"
                value={mentorNote}
                onChange={(e) => setMentorNote(e.target.value)}
                placeholder="e.g. Student prefers afternoon slot after 3 PM lab"
                className="w-full rounded-full border border-black/15 bg-[#F8F8F6] px-4 py-2.5 text-xs text-[#111111] placeholder:text-[#5E5E64]/65 focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                saveAction(
                  "referred",
                  referTarget,
                  mentorNote || `Referred to ${referTarget}`
                )
              }
              className="drishti-pill-dark w-full min-h-[42px] text-xs font-medium px-4 py-2 inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              <Forward className="h-3.5 w-3.5 text-[#F7FAD2]" aria-hidden="true" />
              <span>Refer to {referTarget}</span>
            </button>
          </div>
        </Card>
      </div>

      {savedFeedback ? (
        <div
          role="status"
          className="rounded-[24px] border border-[#14532D]/15 bg-[#E9F3EC] px-5 py-3.5 text-sm font-medium text-[#14532D] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-5 w-5 text-[#14532D] shrink-0"
              aria-hidden="true"
            />
            <span>
              Outcome saved for {student.name} (Week {currentWeek}):{" "}
              <strong>{savedFeedback.action.replace("_", " ")}</strong>
              {savedFeedback.routedTo ? ` → ${savedFeedback.routedTo}` : ""}.
            </span>
          </div>
          <Link
            to={user?.role === "counsellor" ? "/counsellor" : "/mentor"}
            className="drishti-pill-dark text-xs font-medium px-4 py-2 inline-flex items-center gap-1.5"
          >
            <span>
              {user?.role === "counsellor"
                ? "Open Counsellor Queue"
                : "Back to Mentor Dashboard"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* Escalation ladder */}
      <Card
        eyebrow="03 · ACCOUNTABILITY"
        title="Escalation ladder"
        subtitle="Clear accountability so no student waits silently"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          <div className="rounded-2xl border border-[#14532D]/15 bg-[#E9F3EC] p-4 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D]">
                Step 01
              </span>
              <MessageSquare
                className="h-4 w-4 text-[#14532D]"
                aria-hidden="true"
              />
            </div>
            <p className="text-sm font-semibold text-[#111111]">
              Mentor check-in
            </p>
            <p className="text-xs text-[#5E5E64]">
              Warm outreach or in-person conversation by faculty mentor.
            </p>
          </div>

          <div className="rounded-2xl border border-black/10 bg-[#F7FAD2] p-4 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#111111]">
                Step 02
              </span>
              <ArrowRight
                className="h-4 w-4 text-[#111111]"
                aria-hidden="true"
              />
            </div>
            <p className="text-sm font-semibold text-[#111111]">
              Counsellor referral
            </p>
            <p className="text-xs text-[#5E5E64]">
              Priority slot within 48 hours with the campus counselling cell.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#141417] text-white p-4 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F7FAD2]">
                Step 03
              </span>
              <PhoneCall className="h-4 w-4 text-[#F7FAD2]" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-white">
              Crisis protocol
            </p>
            <p className="text-xs text-white/75">
              Immediate human outreach plus 24/7 Tele-MANAS 14416 support.
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-black/[0.06] bg-[#F8F8F6] px-4 py-3 flex items-center gap-2 text-xs font-medium text-[#5E5E64]">
          <Clock className="h-4 w-4 text-[#111111] shrink-0" aria-hidden="true" />
          <span>
            No action in 3 days sends a reminder; after 5 days the alert moves
            to the department counsellor.
          </span>
        </div>
      </Card>
    </main>
  );
}
