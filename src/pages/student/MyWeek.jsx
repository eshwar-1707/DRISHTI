import React, { useMemo, useRef, useState } from "react";
import { Link, useInRouterContext, useNavigate } from "react-router-dom";
import {
  BookOpen,
  CalendarCheck,
  Check,
  ChevronRight,
  HeartHandshake,
  IndianRupee,
  Laptop,
  PhoneCall,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import StatChange from "../../components/StatChange";
import { getBaseline, getStudent } from "../../engine/scoring";

const DEFAULT_CONSENT = {
  academic: true,
  engagement: true,
  financial: true,
  wellbeing: true,
  social: true,
};

const LAYER_META = [
  {
    key: "academic",
    label: "Academic",
    summary: "Attendance, assignment submissions, and mid-exam marks",
    Icon: BookOpen,
  },
  {
    key: "engagement",
    label: "Engagement",
    summary: "Weekly LMS logins and campus library visits",
    Icon: Laptop,
  },
  {
    key: "financial",
    label: "Financial & life",
    summary: "Fee due status and worry topics you shared",
    Icon: Wallet,
  },
  {
    key: "wellbeing",
    label: "Wellbeing",
    summary: "Weekly check-in rhythm and average sleep hours",
    Icon: HeartHandshake,
  },
  {
    key: "social",
    label: "Social",
    summary: "Whether you have someone to talk to and check-in continuity",
    Icon: Users,
  },
];

function RouterBridge({ navigateRef }) {
  const navigate = useNavigate();
  navigateRef.current = navigate;
  return null;
}

function formatYearOrdinal(year) {
  if (year === 1) return "1st";
  if (year === 2) return "2nd";
  if (year === 3) return "3rd";
  return `${year}th`;
}

function readStoredConsent(studentId) {
  try {
    const raw = window.localStorage.getItem(`drishti_consent_${studentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? { ...DEFAULT_CONSENT, ...parsed }
      : null;
  } catch {
    return null;
  }
}

function readStoredCheckIn(studentId, week) {
  try {
    const raw = window.localStorage.getItem("drishti_checkins");
    if (!raw) return null;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return (
      list.find((item) => item.studentId === studentId && item.week === week) ||
      null
    );
  } catch {
    return null;
  }
}

function saveSupportRequest(entry) {
  try {
    const raw = window.localStorage.getItem("drishti_student_support_requests");
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list) ? [entry, ...list] : [entry];
    window.localStorage.setItem(
      "drishti_student_support_requests",
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage errors
  }
}

function formatNumber(val) {
  if (val === null || val === undefined) return "";
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export default function MyWeek({
  student: studentProp,
  studentId = "DEMO-017",
  currentWeek = 5,
  consent: controlledConsent,
  latestCheckIn,
  careMessages = [],
  supportRequests = [],
  onRequestSupport,
  onOpenConsent,
  onOpenCheckIn,
  onOpenCrisis,
  showFooter = true,
}) {
  const inRouter = useInRouterContext();
  const navigateRef = useRef(null);
  const [requestedHelp, setRequestedHelp] = useState({});

  const student = useMemo(() => {
    if (studentProp && Array.isArray(studentProp.weeks)) {
      return studentProp;
    }
    const found = getStudent(studentId);
    if (!found) return null;
    return studentProp ? { ...found, ...studentProp } : found;
  }, [studentProp, studentId]);

  const activeConsent = useMemo(() => {
    if (controlledConsent) {
      return { ...DEFAULT_CONSENT, ...controlledConsent };
    }
    if (!student) return DEFAULT_CONSENT;
    return (
      readStoredConsent(student.id) ||
      student.consent ||
      DEFAULT_CONSENT
    );
  }, [controlledConsent, student]);

  const weekData = useMemo(() => {
    if (!student) return {};
    const baseWeek =
      student.weeks?.find((w) => w.week === currentWeek) ||
      student.weeks?.[student.weeks.length - 1] ||
      {};
    const storedCheckIn = readStoredCheckIn(student.id, currentWeek);
    const mergedCheckIn = latestCheckIn || storedCheckIn;
    if (!mergedCheckIn) return baseWeek;
    return {
      ...baseWeek,
      sleepHrs:
        typeof mergedCheckIn.sleepHrs === "number"
          ? mergedCheckIn.sleepHrs
          : baseWeek.sleepHrs,
      someoneToTalk:
        typeof mergedCheckIn.someoneToTalk === "boolean"
          ? mergedCheckIn.someoneToTalk
          : baseWeek.someoneToTalk,
      worryChips: Array.isArray(mergedCheckIn.worryChips)
        ? mergedCheckIn.worryChips
        : baseWeek.worryChips,
      checkinSkipped: false,
    };
  }, [student, currentWeek, latestCheckIn]);

  // 3-week rolling missed submissions (literal count)
  const missedLast3Weeks = useMemo(() => {
    if (!student || !Array.isArray(student.weeks)) {
      return weekData.submissionsMissed ?? 0;
    }
    const minW = Math.max(1, currentWeek - 2);
    return student.weeks
      .filter((w) => w.week >= minW && w.week <= currentWeek)
      .reduce((sum, w) => sum + (w.submissionsMissed || 0), 0);
  }, [student, currentWeek, weekData.submissionsMissed]);

  // Most recent mid exam and literal prior mid comparison (never synthetic cgpa x 10)
  const midComparison = useMemo(() => {
    if (!student || !Array.isArray(student.weeks)) return null;
    const pastMids = student.weeks
      .filter((w) => w.week <= currentWeek && typeof w.midMarkPct === "number")
      .sort((a, b) => a.week - b.week);

    if (pastMids.length === 0) return null;
    const latest = pastMids[pastMids.length - 1];
    const prev = pastMids.length >= 2 ? pastMids[pastMids.length - 2] : null;
    const latestName = latest.week >= 8 ? "Mid-2" : "Mid-1";

    if (prev) {
      return {
        label: latestName,
        currentText: `${latest.midMarkPct}%`,
        usualText: `last time ${prev.midMarkPct}%`,
        text: `${latestName}: ${latest.midMarkPct}% (last time ${prev.midMarkPct}%)`,
        direction: latest.midMarkPct < prev.midMarkPct - 5 ? "down" : "neutral",
        dropped: latest.midMarkPct <= prev.midMarkPct - 15,
      };
    }

    return {
      label: latestName,
      currentText: `${latest.midMarkPct}%`,
      usualText: "First mid exam",
      text: `${latestName}: ${latest.midMarkPct}%`,
      direction: "neutral",
      dropped: false,
    };
  }, [student, currentWeek]);

  // Real 4-week baselines from scoring engine (null in Week 1)
  const attendanceBaselineRaw = student
    ? getBaseline(student, "attendancePct", currentWeek)
    : null;
  const lmsBaselineRaw = student
    ? getBaseline(student, "lmsLogins", currentWeek)
    : null;
  const libraryBaselineRaw = student
    ? getBaseline(student, "libraryVisits", currentWeek)
    : null;
  const sleepBaselineRaw = student
    ? getBaseline(student, "sleepHrs", currentWeek)
    : null;

  const attendanceUsual =
    typeof attendanceBaselineRaw === "number"
      ? Math.round(attendanceBaselineRaw)
      : null;
  const lmsUsual =
    typeof lmsBaselineRaw === "number" ? Math.round(lmsBaselineRaw) : null;
  const libraryUsual =
    typeof libraryBaselineRaw === "number"
      ? Math.round(libraryBaselineRaw)
      : null;
  const sleepUsual =
    typeof sleepBaselineRaw === "number"
      ? Math.round(sleepBaselineRaw * 10) / 10
      : null;

  const layersToShow = useMemo(() => {
    if (!student) return [];
    const groups = [];

    if (activeConsent.academic) {
      const att = weekData.attendancePct ?? 0;
      const items = [
        {
          id: "attendance",
          label: "Attendance this week",
          current: `${att}%`,
          usual: attendanceUsual !== null ? `${attendanceUsual}%` : "Baseline building",
          text:
            attendanceUsual !== null
              ? `Attendance this week: ${att}% (usually ${attendanceUsual}%)`
              : `Attendance this week: ${att}%`,
          direction:
            attendanceUsual !== null && att < attendanceUsual - 5
              ? "down"
              : "neutral",
        },
        {
          id: "submissions",
          label: "Assignments missed (3 weeks)",
          current: String(missedLast3Weeks),
          usual: currentWeek > 1 ? "0" : "Week 1",
          text: `Assignments missed in last 3 weeks: ${missedLast3Weeks}`,
          direction: missedLast3Weeks > 0 ? "down" : "neutral",
        },
      ];
      if (midComparison) {
        items.push({
          id: "mid",
          label: midComparison.label,
          current: midComparison.currentText,
          usual: midComparison.usualText,
          text: midComparison.text,
          direction: midComparison.direction,
        });
      }
      groups.push({ key: "academic", title: "Academic", Icon: BookOpen, items });
    }

    if (activeConsent.engagement) {
      const lms = weekData.lmsLogins ?? 0;
      const lib = weekData.libraryVisits ?? 0;
      groups.push({
        key: "engagement",
        title: "Engagement",
        Icon: Laptop,
        items: [
          {
            id: "lms",
            label: "LMS logins this week",
            current: String(lms),
            usual: lmsUsual !== null ? String(lmsUsual) : "Baseline building",
            text:
              lmsUsual !== null
                ? `LMS logins this week: ${lms} (usually ${lmsUsual})`
                : `LMS logins this week: ${lms}`,
            direction:
              lmsUsual !== null && lms < lmsUsual - 1 ? "down" : "neutral",
          },
          {
            id: "library",
            label: "Library visits this week",
            current: String(lib),
            usual:
              libraryUsual !== null ? String(libraryUsual) : "Baseline building",
            text:
              libraryUsual !== null
                ? `Library visits this week: ${lib} (usually ${libraryUsual})`
                : `Library visits this week: ${lib}`,
            direction:
              libraryUsual !== null && lib < libraryUsual - 1
                ? "down"
                : "neutral",
          },
        ],
      });
    }

    if (activeConsent.financial) {
      const overdue = weekData.feesOverdueDays ?? 0;
      const skipped = Boolean(weekData.checkinSkipped);
      const worries = Array.isArray(weekData.worryChips)
        ? weekData.worryChips
        : null;
      groups.push({
        key: "financial",
        title: "Financial & life",
        Icon: Wallet,
        items: [
          {
            id: "fees",
            label: "Fee status",
            current: overdue > 0 ? `${overdue} days overdue` : "Up to date",
            usual: "On time",
            text:
              overdue > 0
                ? `Fee payment: ${overdue} days past due date (usually on time)`
                : "Fee payment: Up to date",
            direction: overdue >= 30 ? "down" : "neutral",
          },
          {
            id: "worries",
            label: "On your mind",
            current:
              skipped || worries === null
                ? "Not shared this week"
                : worries.length > 0
                  ? worries.join(", ")
                  : "None selected",
            usual: "—",
            text:
              skipped || worries === null
                ? "Topics on your mind: Check-in not submitted this week"
                : worries.length > 0
                  ? `Topics on your mind: ${worries.join(", ")}`
                  : "Topics on your mind: None selected this week",
            direction:
              !skipped && worries && worries.length > 0 ? "down" : "neutral",
          },
        ],
      });
    }

    if (activeConsent.wellbeing) {
      const sleep = weekData.sleepHrs;
      const skipped = Boolean(weekData.checkinSkipped);
      const sleepPresent = !skipped && typeof sleep === "number";
      groups.push({
        key: "wellbeing",
        title: "Wellbeing",
        Icon: HeartHandshake,
        items: [
          {
            id: "sleep",
            label: "Sleep per night",
            current: sleepPresent ? `${formatNumber(sleep)} hrs` : "Not shared",
            usual:
              sleepUsual !== null
                ? `${formatNumber(sleepUsual)} hrs`
                : "Baseline building",
            text: !sleepPresent
              ? sleepUsual !== null
                ? `Sleep per night: Not shared this week (usually ${formatNumber(sleepUsual)} hrs)`
                : "Sleep per night: Not shared this week"
              : sleepUsual !== null
                ? `Sleep per night: ${formatNumber(sleep)} hrs (usually ${formatNumber(sleepUsual)} hrs)`
                : `Sleep per night: ${formatNumber(sleep)} hrs`,
            direction:
              sleepPresent && sleepUsual !== null && sleep < sleepUsual - 1
                ? "down"
                : "neutral",
          },
        ],
      });
    }

    if (activeConsent.social) {
      const skipped = Boolean(weekData.checkinSkipped);
      const talk = weekData.someoneToTalk;
      groups.push({
        key: "social",
        title: "Social",
        Icon: Users,
        items: [
          {
            id: "talk",
            label: "Someone to talk to",
            current:
              skipped || talk === null || talk === undefined
                ? "Not shared"
                : talk
                  ? "Yes"
                  : "No",
            usual: "—",
            text:
              skipped || talk === null || talk === undefined
                ? "Someone to talk to: Not shared this week"
                : `Someone to talk to: ${talk ? "Yes" : "No"}`,
            direction: !skipped && talk === false ? "down" : "neutral",
          },
          {
            id: "checkin",
            label: "Weekly check-in",
            current: skipped ? "Skipped" : "Completed",
            usual: "Weekly",
            text: skipped
              ? "Weekly check-in: Skipped this week"
              : "Weekly check-in: Completed this week",
            direction: skipped ? "down" : "neutral",
          },
        ],
      });
    }

    return groups;
  }, [
    student,
    activeConsent,
    weekData,
    currentWeek,
    attendanceUsual,
    missedLast3Weeks,
    midComparison,
    lmsUsual,
    libraryUsual,
    sleepUsual,
  ]);

  // Determine which gentle next-step offers are helpful right now
  const nextSteps = useMemo(() => {
    if (!student) return [];
    const offers = [];
    const yearLabel = formatYearOrdinal(student.year);
    const academicNeed =
      activeConsent.academic &&
      ((attendanceUsual !== null &&
        (weekData.attendancePct ?? 100) < attendanceUsual - 10) ||
        missedLast3Weeks > 0 ||
        Boolean(midComparison?.dropped));

    if (academicNeed) {
      offers.push({
        key: "subject_help",
        title: "Get subject help",
        subtitle: `Join a calm ${yearLabel}-year ${student.branch} remedial or peer catch-up session.`,
        confirmation:
          "Remedial slot details saved: Dept. Tutorial Room 204, Thu 4:00 PM with Faculty Tutors.",
        Icon: BookOpen,
      });
    }

    const worries = Array.isArray(weekData.worryChips)
      ? weekData.worryChips
      : [];
    const financialNeed =
      activeConsent.financial &&
      ((weekData.feesOverdueDays ?? 0) > 0 || worries.includes("Money"));

    if (financialNeed) {
      offers.push({
        key: "fee_desk",
        title: "Talk to the fee desk",
        subtitle:
          "Explore fee instalment options or scholarship support quietly.",
        confirmation:
          "Fee & Scholarship Desk request noted: Admin Block Counter 2, Mon–Fri 10 AM–4 PM.",
        Icon: IndianRupee,
      });
    }

    const supportNeed =
      Boolean(weekData.urgentHelp) ||
      (activeConsent.wellbeing &&
        typeof weekData.sleepHrs === "number" &&
        weekData.sleepHrs < 5.5) ||
      (activeConsent.social && weekData.someoneToTalk === false) ||
      (activeConsent.financial && worries.length > 0);

    if (supportNeed) {
      offers.push({
        key: "counsellor",
        title: "Book a counsellor",
        subtitle: "A confidential 1-on-1 conversation at your convenience.",
        confirmation:
          "Counsellor callback requested. Campus Counselling Cell will message you with open times.",
        Icon: CalendarCheck,
      });
    }

    return offers;
  }, [
    student,
    activeConsent,
    weekData,
    attendanceUsual,
    missedLast3Weeks,
    midComparison,
  ]);

  const activeLayerNames = LAYER_META.filter((l) => activeConsent[l.key]);

  const persistedRequested = useMemo(() => {
    const map = {};
    for (const req of supportRequests || []) {
      if (req.studentId === studentId && req.week === currentWeek && req.type) {
        map[req.type] = true;
      }
    }
    return map;
  }, [supportRequests, studentId, currentWeek]);

  function handleNextStepClick(step) {
    if (!student) return;
    const payload = {
      studentId: student.id,
      week: currentWeek,
      type: step.key,
      label: step.title,
      time: new Date().toISOString(),
    };
    if (typeof onRequestSupport === "function") {
      onRequestSupport(payload);
    } else {
      saveSupportRequest(payload);
    }
    setRequestedHelp((prev) => ({ ...prev, [step.key]: true }));
  }

  function handleGoConsent() {
    if (typeof onOpenConsent === "function") {
      onOpenConsent();
      return;
    }
    if (navigateRef.current) {
      navigateRef.current("/student/consent");
    }
  }

  function handleGoCheckIn() {
    if (typeof onOpenCheckIn === "function") {
      onOpenCheckIn();
      return;
    }
    if (navigateRef.current) {
      navigateRef.current("/student/check-in");
    }
  }

  function handleGoCrisis() {
    if (typeof onOpenCrisis === "function") {
      onOpenCrisis();
      return;
    }
    if (navigateRef.current) {
      navigateRef.current("/student/crisis");
    }
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-[#ECECE9] text-[#111111] flex flex-col">
        <main className="flex-1 w-full max-w-[480px] mx-auto px-4 py-8 flex flex-col items-center justify-center text-center gap-2">
          <div className="drishti-shell p-8 w-full">
            <p className="text-lg font-medium tracking-[-0.02em] text-[#111111]">
              Student record not found
            </p>
            <p className="text-xs text-[#5E5E64] mt-1">
              Select a student profile from the simulated dataset to view this
              week.
            </p>
          </div>
        </main>
        {showFooter ? (
          <footer className="w-full max-w-[480px] mx-auto px-4 py-4 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5E5E64]">
              Prototype · simulated data · no real student information
            </p>
          </footer>
        ) : null}
      </div>
    );
  }

  return (
    <div className={showFooter ? "min-h-screen bg-[#ECECE9] text-[#111111] flex flex-col" : "text-[#111111] flex flex-col"}>
      {inRouter ? <RouterBridge navigateRef={navigateRef} /> : null}

      <main className="flex-1 w-full max-w-[1160px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5">
        {/* Top Hero Shell */}
        <section className="drishti-shell p-6 sm:p-8 flex flex-col md:flex-row md:items-end md:justify-between gap-5">
          <div className="min-w-0 max-w-xl">
            <p className="drishti-eyebrow">
              01 · PERSONAL RHYTHM · WEEK {String(currentWeek).padStart(2, "0")}
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111111] mt-2 leading-[1.04]">
              My Week
            </h1>
            <p className="text-[14px] text-[#5E5E64] mt-2.5 leading-relaxed">
              {currentWeek === 1
                ? "Week 1 records your starting rhythm. In the coming weeks, Drishti compares each week only with your own usual."
                : `Here is a clear look at your Week ${currentWeek} against your own usual rhythm from prior weeks. Only the layers you chose to share appear below.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-3 shrink-0">
            <div className="rounded-2xl bg-white border border-black/[0.08] px-4 py-2.5 text-left md:text-right shadow-[0_8px_24px_rgba(17,17,17,0.03)]">
              <p className="text-sm font-semibold text-[#111111]">{student.name}</p>
              <p className="font-mono text-[11px] text-[#5E5E64] mt-0.5">
                {student.id} · {formatYearOrdinal(student.year)} YR{" "}
                {student.branch}
              </p>
            </div>
            {(typeof onOpenCheckIn === "function" || inRouter) && (
              <button
                type="button"
                onClick={handleGoCheckIn}
                className="drishti-pill-dark min-h-[44px] pl-5 pr-2 py-2 text-[13px] font-medium inline-flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
              >
                <span>Take Week {currentWeek} check-in (45 sec)</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F7FAD2] text-[#111111]">
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Immediate calm support banner when urgentHelp is active */}
        {weekData.urgentHelp ? (
          <section
            aria-label="Immediate support available"
            className="rounded-[24px] bg-[#141417] border border-white/10 text-white p-5 sm:p-6 shadow-[0_18px_48px_rgba(17,17,17,0.14)] flex flex-col md:flex-row md:items-center md:justify-between gap-4"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F7FAD2]">
                IMMEDIATE SUPPORT ACTIVE
              </p>
              <p className="text-base font-medium text-white mt-1">
                You asked to talk to someone in Week {currentWeek}.
              </p>
              <p className="text-xs text-white/75 mt-1 leading-relaxed">
                Your campus counsellor is notified. You can also call Tele-MANAS
                14416 anytime for free, confidential support.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="tel:14416"
                className="drishti-pill-butter min-h-[42px] px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F7FAD2]"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Call Tele-MANAS 14416</span>
              </a>
              <button
                type="button"
                onClick={handleGoCrisis}
                className="min-h-[42px] rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-medium px-4 py-2 inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Open urgent support screen</span>
              </button>
            </div>
          </section>
        ) : null}

        {/* Bento Grid: Left Consented Layers, Right Support + Sharing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            {layersToShow.length === 0 ? (
              <section className="drishti-card p-6 text-center">
                <p className="text-base font-medium text-[#111111]">
                  All sharing layers are currently paused.
                </p>
                <p className="text-xs text-[#5E5E64] mt-1.5">
                  Turn on any layer in Consent settings whenever you want Drishti
                  to track your personal rhythm.
                </p>
              </section>
            ) : (
              layersToShow.map(({ key, title, Icon, items }, idx) => (
                <section
                  key={key}
                  aria-label={title}
                  className="drishti-card p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7FAD2] border border-black/[0.08] text-[#111111]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h2 className="text-base font-medium tracking-[-0.02em] text-[#111111]">
                        {title}
                      </h2>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5E5E64]">
                      0{idx + 1} · LAYER
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {items.map((item) => (
                      <StatChange
                        key={item.id}
                        label={item.label}
                        current={item.current}
                        usual={item.usual}
                        text={item.text}
                        direction={item.direction}
                      />
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Warm messages from mentor / care team */}
            {careMessages.length > 0 ? (
              <section
                aria-label="Messages from your care team"
                className="rounded-[24px] bg-[#E9F3EC] border border-[#14532D]/15 p-5 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#14532D]">
                    CARE TEAM NOTE
                  </p>
                  <span className="font-mono text-[10px] text-[#14532D]">
                    {careMessages.length} message{careMessages.length === 1 ? "" : "s"}
                  </span>
                </div>
                {careMessages.map((msg, idx) => (
                  <div
                    key={`${msg.week}-${msg.time || idx}`}
                    className="rounded-2xl bg-white border border-[#14532D]/10 p-3.5"
                  >
                    <p className="text-[13px] text-[#111111] leading-relaxed">
                      &ldquo;{msg.note}&rdquo;
                    </p>
                    <p className="font-mono text-[10px] text-[#5E5E64] mt-1.5">
                      {msg.senderName || student.mentorName || "Your care team"} · Week{" "}
                      {msg.week}
                    </p>
                  </div>
                ))}
              </section>
            ) : null}

            {/* Gentle optional next steps */}
            {nextSteps.length > 0 && (
              <section
                aria-label="Helpful next steps"
                className="rounded-[24px] bg-[#F7FAD2] border border-black/[0.08] p-5 shadow-[0_16px_40px_rgba(17,17,17,0.05)] flex flex-col gap-3"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5E5E64]">
                    OPTIONAL SUPPORT
                  </p>
                  <h2 className="text-base font-medium tracking-[-0.02em] text-[#111111] mt-1">
                    Options if you&apos;d like a hand
                  </h2>
                  <p className="text-xs text-[#5E5E64] mt-0.5">
                    Pick anything that feels useful right now—no pressure.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  {nextSteps.map((step) => {
                    const done = Boolean(
                      requestedHelp[step.key] || persistedRequested[step.key]
                    );
                    const StepIcon = step.Icon;
                    return (
                      <div
                        key={step.key}
                        className="rounded-2xl border border-black/[0.08] bg-white p-3.5"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8F8F6] border border-black/[0.08] text-[#111111]">
                            <StepIcon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#111111]">
                              {step.title}
                            </p>
                            <p className="text-xs text-[#5E5E64] mt-0.5 leading-relaxed">
                              {step.subtitle}
                            </p>
                          </div>
                        </div>

                        {done ? (
                          <div
                            role="status"
                            className="mt-2.5 rounded-xl bg-[#E9F3EC] border border-[#14532D]/15 px-3 py-2 text-xs text-[#14532D] flex items-start gap-1.5"
                          >
                            <Check
                              className="h-4 w-4 text-[#14532D] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{step.confirmation}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleNextStepClick(step)}
                            className="drishti-pill-dark mt-3 w-full min-h-[40px] px-4 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                          >
                            <span>{step.title}</span>
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* What Drishti shares with your mentor + link to Consent settings */}
            <section
              aria-label="What Drishti shares with your mentor"
              className="drishti-card p-5 flex flex-col gap-3"
            >
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E9F3EC] text-[#14532D]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#111111]">
                    What Drishti shares with your mentor
                  </h2>
                  <p className="text-xs text-[#5E5E64] mt-0.5 leading-relaxed">
                    {student.mentorName || "Your faculty mentor"} only sees
                    patterns across your active layers—never raw private notes
                    or anything you switched off.
                  </p>
                </div>
              </div>

              {activeLayerNames.length > 0 ? (
                <ul className="flex flex-col gap-1.5">
                  {activeLayerNames.map(({ key, label, summary, Icon }) => (
                    <li
                      key={key}
                      className="flex items-start gap-2 rounded-2xl bg-[#F8F8F6] border border-black/[0.06] px-3 py-2 text-xs"
                    >
                      <Icon
                        className="h-3.5 w-3.5 text-[#111111] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <span className="font-semibold text-[#111111]">
                          {label}:
                        </span>{" "}
                        <span className="text-[#5E5E64]">{summary}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#5E5E64] rounded-2xl bg-[#F8F8F6] border border-black/[0.06] px-3 py-2">
                  No layers are currently shared with your mentor.
                </p>
              )}

              {inRouter && typeof onOpenConsent !== "function" ? (
                <Link
                  to="/student/consent"
                  className="drishti-pill-ghost min-h-[42px] px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Manage consent settings</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleGoConsent}
                  className="drishti-pill-ghost min-h-[42px] px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Manage consent settings</span>
                </button>
              )}
            </section>

            {/* Quiet urgent help option */}
            <button
              type="button"
              onClick={handleGoCrisis}
              className="w-full min-h-[48px] rounded-full border border-black/15 bg-white hover:bg-[#FEECEC] hover:border-[#991B1B]/30 hover:text-[#991B1B] text-[#111111] px-5 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(17,17,17,0.04)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>I need to talk to someone now</span>
            </button>
          </div>
        </div>
      </main>

      {showFooter ? (
        <footer className="w-full max-w-[1160px] mx-auto px-4 py-4 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5E5E64]">
            Prototype · simulated data · no real student information
          </p>
        </footer>
      ) : null}
    </div>
  );
}
