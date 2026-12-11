import React, { useMemo, useRef, useState } from "react";
import { useInRouterContext, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MessageSquareHeart,
  Moon,
  PhoneCall,
} from "lucide-react";
import { getStudent } from "../../engine/scoring";

const DEFAULT_STUDENT = {
  id: "DEMO-017",
  name: "Priya Reddy",
  branch: "CSE",
  year: 3,
  section: "A",
  mentorName: "Mrs. Lakshmi Rao",
};

// Official WHO-5 Well-Being Index items
const WHO5_ITEMS = [
  { id: "who5_1", key: "WHO5_ITEM_1", text: "I have felt cheerful and in good spirits." },
  { id: "who5_2", key: "WHO5_ITEM_2", text: "I have felt calm and relaxed." },
  { id: "who5_3", key: "WHO5_ITEM_3", text: "I have felt active and vigorous." },
  { id: "who5_4", key: "WHO5_ITEM_4", text: "I woke up feeling fresh and rested." },
  {
    id: "who5_5",
    key: "WHO5_ITEM_5",
    text: "My daily life has been filled with things that interest me.",
  },
];

// Standard 0-5 WHO-5 response scale
const WHO5_SCALE = [
  { value: 0, label: "At no time" },
  { value: 1, label: "Some of the time" },
  { value: 2, label: "Less than half of the time" },
  { value: 3, label: "More than half of the time" },
  { value: 4, label: "Most of the time" },
  { value: 5, label: "All of the time" },
];

const WORRY_CHIPS = [
  "Exams",
  "Money",
  "Family",
  "Placements",
  "Homesickness",
  "Health",
];

const TOTAL_CARDS = 9;

function RouterBridge({ navigateRef }) {
  const navigate = useNavigate();
  navigateRef.current = navigate;
  return null;
}

function persistCheckIn(entry) {
  try {
    const raw = window.localStorage.getItem("drishti_checkins");
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    const filtered = list.filter(
      (item) =>
        !(item.studentId === entry.studentId && item.week === entry.week)
    );
    window.localStorage.setItem(
      "drishti_checkins",
      JSON.stringify([...filtered, entry])
    );
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function persistCrisisEvent(event) {
  try {
    const raw = window.localStorage.getItem("drishti_crisis_events");
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    window.localStorage.setItem(
      "drishti_crisis_events",
      JSON.stringify([...list, event])
    );
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function formatYearOrdinal(year) {
  if (year === 1) return "1st";
  if (year === 2) return "2nd";
  if (year === 3) return "3rd";
  return `${year}th`;
}

export default function CheckIn({
  student: studentProp,
  studentId = "DEMO-017",
  currentWeek = 5,
  onSubmitCheckIn,
  onOpenCrisis,
  onCrisisEvent,
  onDone,
  showFooter = true,
}) {
  const activeStudent = useMemo(() => {
    const fromEngine = !studentProp ? getStudent(studentId) : null;
    return { ...DEFAULT_STUDENT, ...(fromEngine || studentProp || {}) };
  }, [studentProp, studentId]);
  const inRouter = useInRouterContext();
  const navigateRef = useRef(null);

  // Cards are 0-indexed internally (0..8 correspond to Cards 1..9)
  const [cardIndex, setCardIndex] = useState(0);
  const [who5Answers, setWho5Answers] = useState([
    null,
    null,
    null,
    null,
    null,
  ]);
  const [sleepHrs, setSleepHrs] = useState(7);
  const [someoneToTalk, setSomeoneToTalk] = useState(null);
  const [worryChips, setWorryChips] = useState([]);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const isWho5Card = cardIndex >= 0 && cardIndex <= 4;
  const canProceed = isWho5Card
    ? who5Answers[cardIndex] !== null
    : cardIndex === 6
      ? someoneToTalk !== null
      : true;

  function handleWho5Select(value) {
    setWho5Answers((prev) => {
      const next = [...prev];
      next[cardIndex] = value;
      return next;
    });
  }

  function handleWho5KeyDown(e, index) {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      const nextIdx = (index + 1) % WHO5_SCALE.length;
      handleWho5Select(WHO5_SCALE[nextIdx].value);
      e.currentTarget.parentElement?.children[nextIdx]?.focus();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIdx = (index - 1 + WHO5_SCALE.length) % WHO5_SCALE.length;
      handleWho5Select(WHO5_SCALE[prevIdx].value);
      e.currentTarget.parentElement?.children[prevIdx]?.focus();
    }
  }

  function handleTalkKeyDown(e, index) {
    const options = [true, false];
    if (
      e.key === "ArrowDown" ||
      e.key === "ArrowRight" ||
      e.key === "ArrowUp" ||
      e.key === "ArrowLeft"
    ) {
      e.preventDefault();
      const nextIdx = (index + 1) % 2;
      setSomeoneToTalk(options[nextIdx]);
      e.currentTarget.parentElement?.children[nextIdx]?.focus();
    }
  }

  function handleToggleWorry(chip) {
    setWorryChips((prev) =>
      prev.includes(chip) ? prev.filter((item) => item !== chip) : [...prev, chip]
    );
  }

  function handleBack() {
    if (cardIndex > 0) {
      setCardIndex((prev) => prev - 1);
    }
  }

  function handleNext() {
    if (!canProceed) return;
    if (cardIndex < TOTAL_CARDS - 1) {
      setCardIndex((prev) => prev + 1);
      return;
    }
    handleSubmit();
  }

  function handleSubmit() {
    const rawSum = who5Answers.reduce(
      (sum, val) => sum + (typeof val === "number" ? val : 0),
      0
    );
    const who5Percentage = rawSum * 4;

    const payload = {
      studentId: activeStudent.id,
      week: currentWeek,
      who5: who5Percentage,
      sleepHrs,
      someoneToTalk: Boolean(someoneToTalk),
      worryChips,
      note: note.trim(),
      checkinSkipped: false,
      urgentHelp: false,
      submittedAt: new Date().toISOString(),
    };

    persistCheckIn(payload);
    if (typeof onSubmitCheckIn === "function") {
      onSubmitCheckIn(payload);
    }
    setSubmitted(true);
  }

  function handleCrisisClick() {
    const crisisEvent = {
      studentId: activeStudent.id,
      week: currentWeek,
      time: new Date().toISOString(),
    };
    persistCrisisEvent(crisisEvent);
    if (typeof onCrisisEvent === "function") {
      onCrisisEvent(crisisEvent);
    }
    if (typeof onOpenCrisis === "function") {
      onOpenCrisis(crisisEvent);
      return;
    }
    if (navigateRef.current) {
      navigateRef.current("/student/crisis");
    }
  }

  function handleViewMyWeek() {
    if (typeof onDone === "function") {
      onDone();
      return;
    }
    if (navigateRef.current) {
      navigateRef.current("/student/my-week");
    }
  }

  return (
    <div className={showFooter ? "min-h-screen bg-[#ECECE9] text-[#111111] flex flex-col" : "text-[#111111] flex flex-col"}>
      {inRouter ? <RouterBridge navigateRef={navigateRef} /> : null}

      <main className="flex-1 w-full max-w-[520px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-4">
        <div className="drishti-shell p-5 sm:p-6 flex flex-col gap-4">
          {/* Top student & week header */}
          <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/[0.06]">
            <div className="min-w-0">
              <p className="drishti-eyebrow">
                WEEK {String(currentWeek).padStart(2, "0")} · CHECK-IN
              </p>
              <div className="flex items-center gap-1.5 text-xs text-[#5E5E64] mt-1">
                <Clock className="h-3.5 w-3.5 text-[#111111]" aria-hidden="true" />
                <span>About 45 seconds</span>
              </div>
            </div>
            <div className="text-right shrink-0 rounded-2xl bg-white border border-black/[0.08] px-3 py-1.5">
              <p className="text-xs font-semibold text-[#111111]">
                {activeStudent.name}
              </p>
              <p className="font-mono text-[10px] text-[#5E5E64]">
                {activeStudent.id} · {formatYearOrdinal(activeStudent.year)} YR{" "}
                {activeStudent.branch}
              </p>
            </div>
          </header>

          {submitted ? (
            /* Warm thank-you screen */
            <section
              aria-live="polite"
              className="rounded-[24px] bg-white border border-black/[0.08] p-6 shadow-[0_12px_36px_rgba(17,17,17,0.04)] flex flex-col items-center text-center gap-3 my-auto"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F7FAD2] text-[#111111] border border-black/10">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <h1 className="text-xl font-medium tracking-[-0.025em] text-[#111111]">
                Thank you for checking in, {activeStudent.name.split(" ")[0]}
              </h1>
              <p className="text-sm leading-relaxed text-[#5E5E64]">
                Your shared layers update gently in the background, and your
                mentor {activeStudent.mentorName || "Mrs. Lakshmi Rao"} will
                reach out kindly only if multiple areas suggest you might want
                support.
              </p>
              {(typeof onDone === "function" || inRouter) && (
                <button
                  type="button"
                  onClick={handleViewMyWeek}
                  className="drishti-pill-dark mt-2 w-full min-h-[46px] px-5 py-2.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                >
                  View My Week
                </button>
              )}
            </section>
          ) : (
            <>
              {/* Progress dots & step count */}
              <div className="flex items-center justify-between gap-3 px-1">
                <div
                  className="flex items-center gap-1.5"
                  role="progressbar"
                  aria-valuenow={cardIndex + 1}
                  aria-valuemin={1}
                  aria-valuemax={TOTAL_CARDS}
                  aria-label={`Question ${cardIndex + 1} of ${TOTAL_CARDS}`}
                >
                  {Array.from({ length: TOTAL_CARDS }).map((_, idx) => {
                    const isCurrent = idx === cardIndex;
                    const isCompleted = idx < cardIndex;
                    return (
                      <span
                        key={idx}
                        className={`h-2 rounded-full transition-all ${
                          isCurrent
                            ? "w-6 bg-[#111111]"
                            : isCompleted
                              ? "w-2 bg-[#111111]/45"
                              : "w-2 bg-black/15"
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-[11px] font-medium text-[#5E5E64] shrink-0">
                  0{cardIndex + 1} / 0{TOTAL_CARDS}
                </span>
              </div>

              {/* Active question card */}
              <section className="rounded-[24px] bg-white border border-black/[0.08] p-5 sm:p-6 shadow-[0_12px_36px_rgba(17,17,17,0.04)] flex flex-col gap-4">
                {/* Cards 1-5: WHO-5 Wellbeing Index */}
                {isWho5Card && (
                  <>
                    <div>
                      <p className="drishti-eyebrow">Over the last two weeks</p>
                      <h1 className="text-lg font-medium tracking-[-0.02em] text-[#111111] mt-1.5 leading-snug">
                        {WHO5_ITEMS[cardIndex].text}
                      </h1>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label={WHO5_ITEMS[cardIndex].text}
                      className="flex flex-col gap-2"
                    >
                      {WHO5_SCALE.map((option, idx) => {
                        const selected = who5Answers[cardIndex] === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => handleWho5Select(option.value)}
                            onKeyDown={(e) => handleWho5KeyDown(e, idx)}
                            className={`w-full min-h-[44px] rounded-2xl border px-4 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1 ${
                              selected
                                ? "border-[#111111] bg-[#F7FAD2] text-[#111111] font-semibold shadow-sm"
                                : "border-black/10 bg-[#F8F8F6] text-[#111111] hover:bg-[#F3F3F0]"
                            }`}
                          >
                            <span>{option.label}</span>
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-[#111111] bg-[#111111] text-[#F7FAD2]"
                                  : "border-black/20 bg-white"
                              }`}
                              aria-hidden="true"
                            >
                              {selected ? <Check className="h-3 w-3" /> : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Card 6: Average sleep per night */}
                {cardIndex === 5 && (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FAD2] border border-black/10 text-[#111111]">
                        <Moon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h1 className="text-lg font-medium tracking-[-0.02em] text-[#111111] leading-snug">
                          How many hours did you sleep on average each night this
                          week?
                        </h1>
                        <p className="text-xs text-[#5E5E64] mt-1">
                          Slide to pick your typical night&apos;s sleep.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#F7FAD2] border border-black/10 p-4 text-center">
                      <p className="font-mono text-3xl font-semibold text-[#111111] tabular-nums">
                        {sleepHrs} hrs
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5E5E64] mt-1">
                        per night on average
                      </p>
                    </div>

                    <div className="px-1">
                      <label htmlFor="sleep-slider" className="sr-only">
                        Average sleep hours per night
                      </label>
                      <input
                        id="sleep-slider"
                        type="range"
                        min={3}
                        max={10}
                        step={0.5}
                        value={sleepHrs}
                        onChange={(e) => setSleepHrs(Number(e.target.value))}
                        className="w-full accent-[#111111] h-2 cursor-pointer"
                      />
                      <div className="flex justify-between font-mono text-[11px] text-[#5E5E64] mt-1.5">
                        <span>3 hrs</span>
                        <span>6.5 hrs</span>
                        <span>10 hrs</span>
                      </div>
                    </div>
                  </>
                )}

                {/* Card 7: Someone to talk to */}
                {cardIndex === 6 && (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FAD2] border border-black/10 text-[#111111]">
                        <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h1 className="text-lg font-medium tracking-[-0.02em] text-[#111111] leading-snug">
                          Do you have someone you can talk to?
                        </h1>
                        <p className="text-xs text-[#5E5E64] mt-1">
                          A friend, family member, classmate, or mentor you feel
                          safe opening up to.
                        </p>
                      </div>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="Do you have someone you can talk to?"
                      className="grid grid-cols-2 gap-3 pt-1"
                    >
                      {[
                        { value: true, label: "Yes" },
                        { value: false, label: "No" },
                      ].map((opt, idx) => {
                        const selected = someoneToTalk === opt.value;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setSomeoneToTalk(opt.value)}
                            onKeyDown={(e) => handleTalkKeyDown(e, idx)}
                            className={`min-h-[52px] rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1 ${
                              selected
                                ? "border-[#111111] bg-[#F7FAD2] text-[#111111]"
                                : "border-black/10 bg-[#F8F8F6] text-[#111111] hover:bg-[#F3F3F0]"
                            }`}
                          >
                            {selected ? (
                              <Check className="h-4 w-4 text-[#111111]" aria-hidden="true" />
                            ) : null}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Card 8: Worry chips */}
                {cardIndex === 7 && (
                  <>
                    <div>
                      <h1 className="text-lg font-medium tracking-[-0.02em] text-[#111111] leading-snug">
                        Is anything weighing on your mind this week?
                      </h1>
                      <p className="text-xs text-[#5E5E64] mt-1">
                        Select any that apply, or leave blank if none.
                      </p>
                    </div>

                    <div
                      role="group"
                      aria-label="Worry topics"
                      className="flex flex-wrap gap-2"
                    >
                      {WORRY_CHIPS.map((chip) => {
                        const selected = worryChips.includes(chip);
                        return (
                          <button
                            key={chip}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleToggleWorry(chip)}
                            className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-medium inline-flex items-center gap-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1 ${
                              selected
                                ? "border-[#111111] bg-[#111111] text-white"
                                : "border-black/10 bg-[#F3F3F0] text-[#5E5E64] hover:bg-[#EAEAE5] hover:text-[#111111]"
                            }`}
                          >
                            {selected ? (
                              <Check className="h-3.5 w-3.5 text-[#F7FAD2]" aria-hidden="true" />
                            ) : null}
                            <span>{chip}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Card 9: Optional short note */}
                {cardIndex === 8 && (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FAD2] border border-black/10 text-[#111111]">
                        <MessageSquareHeart
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      </span>
                      <div>
                        <h1 className="text-lg font-medium tracking-[-0.02em] text-[#111111] leading-snug">
                          Anything else you&apos;d like to add? (Optional)
                        </h1>
                        <p className="text-xs text-[#5E5E64] mt-1">
                          A short note for yourself or your mentor if you want to
                          share context.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="checkin-note" className="sr-only">
                        Optional short note
                      </label>
                      <textarea
                        id="checkin-note"
                        rows={4}
                        maxLength={280}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. Tired after lab internals, catching up on sleep this weekend..."
                        className="w-full rounded-2xl border border-black/15 bg-[#F8F8F6] px-4 py-3 text-sm text-[#111111] placeholder:text-[#5E5E64]/60 focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
                      />
                      <p className="font-mono text-[11px] text-[#5E5E64] text-right mt-1">
                        {note.length}/280
                      </p>
                    </div>
                  </>
                )}

                {/* Card navigation */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-black/[0.06]">
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={cardIndex === 0}
                    className="drishti-pill-ghost min-h-[44px] px-4 py-2 text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={!canProceed}
                    className="drishti-pill-dark min-h-[44px] flex-1 disabled:bg-black/20 disabled:text-white/70 disabled:cursor-not-allowed px-5 py-2 text-sm font-medium inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                  >
                    <span>
                      {cardIndex === TOTAL_CARDS - 1 ? "Finish check-in" : "Next"}
                    </span>
                    {cardIndex < TOTAL_CARDS - 1 ? (
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    ) : null}
                  </button>
                </div>
              </section>
            </>
          )}

          {/* Calm, always-visible urgent-help button on every card */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleCrisisClick}
              className="w-full min-h-[46px] rounded-full border border-black/15 bg-white hover:bg-[#FEECEC] hover:border-[#991B1B]/30 hover:text-[#991B1B] text-[#111111] px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>I need to talk to someone now</span>
            </button>
          </div>
        </div>
      </main>

      {showFooter ? (
        <footer className="w-full max-w-[520px] mx-auto px-4 py-4 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5E5E64]">
            Prototype · simulated data · no real student information
          </p>
        </footer>
      ) : null}
    </div>
  );
}
