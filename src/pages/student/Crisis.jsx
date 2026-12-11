import React, { useEffect, useMemo, useRef, useState } from "react";
import { useInRouterContext, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  HeartHandshake,
  MessageSquare,
  PhoneCall,
  Send,
  Shield,
} from "lucide-react";
import { getStudent } from "../../engine/scoring";
import mentorsData from "../../data/mentors.json";

const DEFAULT_STUDENT = {
  id: "DEMO-017",
  name: "Priya Reddy",
  branch: "CSE",
  year: 3,
  section: "A",
  mentorName: "Mrs. Lakshmi Rao",
};

// Placeholder campus counsellor phone number for prototype demo
const CAMPUS_COUNSELLOR_PHONE = "+914023001122";
const CAMPUS_COUNSELLOR_DISPLAY = "+91 40 2300 1122 (Campus Counselling Cell)";

function RouterBridge({ navigateRef }) {
  const navigate = useNavigate();
  navigateRef.current = navigate;
  return null;
}

function readCrisisEvents() {
  try {
    const raw = window.localStorage.getItem("drishti_crisis_events");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function recordCrisisEventInStorage(event) {
  try {
    const existing = readCrisisEvents();
    // Avoid creating duplicate entries if triggered within 10 seconds for same student & week
    const nowMs = new Date(event.time).getTime();
    const recentlyLogged = existing.some(
      (item) =>
        item.studentId === event.studentId &&
        item.week === event.week &&
        Math.abs(nowMs - new Date(item.time).getTime()) < 10000
    );
    if (!recentlyLogged) {
      window.localStorage.setItem(
        "drishti_crisis_events",
        JSON.stringify([event, ...existing])
      );
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function persistMentorMessage(entry) {
  try {
    const raw = window.localStorage.getItem("drishti_student_messages");
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    window.localStorage.setItem(
      "drishti_student_messages",
      JSON.stringify([entry, ...list])
    );
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export default function Crisis({
  student: studentProp,
  studentId = "DEMO-017",
  currentWeek = 5,
  crisisEvents,
  onCrisisEvent,
  onMessageMentor,
  onBack,
  showFooter = true,
}) {
  const activeStudent = useMemo(() => {
    const fromEngine = !studentProp ? getStudent(studentId) : null;
    return { ...DEFAULT_STUDENT, ...(fromEngine || studentProp || {}) };
  }, [studentProp, studentId]);
  const inRouter = useInRouterContext();
  const navigateRef = useRef(null);
  const recordedRef = useRef(false);

  const [showMentorBox, setShowMentorBox] = useState(false);
  const [mentorNote, setMentorNote] = useState(
    "Hi Ma'am, I'm having a tough time right now and would really appreciate talking when you're free."
  );
  const [mentorSent, setMentorSent] = useState(false);

  // Record crisis event immediately with no scoring so it surfaces at top of counsellor queue
  useEffect(() => {
    if (recordedRef.current) return;
    recordedRef.current = true;

    const nowIso = new Date().toISOString();
    const newEvent = {
      studentId: activeStudent.id,
      week: currentWeek,
      time: nowIso,
    };

    const alreadyInState =
      Array.isArray(crisisEvents) &&
      crisisEvents.some((item) => {
        if (item.studentId !== activeStudent.id || item.week !== currentWeek) {
          return false;
        }
        const diff = Math.abs(Date.now() - new Date(item.time).getTime());
        return diff < 10000;
      });

    const wroteStorage = recordCrisisEventInStorage(newEvent);

    if (!alreadyInState && wroteStorage && typeof onCrisisEvent === "function") {
      onCrisisEvent(newEvent);
    } else if (!alreadyInState && !Array.isArray(crisisEvents) && typeof onCrisisEvent === "function") {
      // Fallback if parent didn't pass crisisEvents array but expects event callback
      if (wroteStorage) {
        onCrisisEvent(newEvent);
      }
    }
  }, [activeStudent.id, currentWeek, crisisEvents, onCrisisEvent]);

  function handleSendMentorMessage(e) {
    e.preventDefault();
    const mentorRecord = activeStudent.mentorId
      ? mentorsData.find((m) => m.id === activeStudent.mentorId)
      : null;
    const messagePayload = {
      studentId: activeStudent.id,
      mentorName:
        mentorRecord?.name || activeStudent.mentorName || "Faculty Mentor",
      week: currentWeek,
      message: mentorNote.trim() || "Could we talk when you have a moment?",
      time: new Date().toISOString(),
    };
    if (typeof onMessageMentor === "function") {
      onMessageMentor(messagePayload);
    } else {
      persistMentorMessage(messagePayload);
    }
    setMentorSent(true);
    setShowMentorBox(false);
  }

  function handleBack() {
    if (typeof onBack === "function") {
      onBack();
      return;
    }
    if (navigateRef.current) {
      navigateRef.current("/student/my-week");
    }
  }

  const resolvedMentorName = useMemo(() => {
    const mentorRecord = activeStudent.mentorId
      ? mentorsData.find((m) => m.id === activeStudent.mentorId)
      : null;
    return mentorRecord?.name || activeStudent.mentorName || "Faculty Mentor";
  }, [activeStudent.mentorId, activeStudent.mentorName]);

  return (
    <div className={showFooter ? "min-h-screen bg-[#ECECE9] text-[#111111] flex flex-col" : "text-[#111111] flex flex-col"}>
      {inRouter ? <RouterBridge navigateRef={navigateRef} /> : null}

      <main className="flex-1 w-full max-w-[540px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-4">
        <div className="drishti-shell p-5 sm:p-6 flex flex-col gap-4">
          {/* Top bar */}
          <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/[0.06]">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#991B1B] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white">
              <HeartHandshake className="h-3.5 w-3.5 text-[#F7FAD2]" aria-hidden="true" />
              <span>Urgent support</span>
            </div>
            <div className="text-right rounded-2xl bg-white border border-black/[0.08] px-3 py-1.5">
              <p className="text-xs font-semibold text-[#111111]">
                {activeStudent.name}
              </p>
              <p className="font-mono text-[10px] text-[#5E5E64]">{activeStudent.id}</p>
            </div>
          </header>

          {/* Calm reassurance message */}
          <section className="rounded-[24px] bg-[#141417] border border-white/10 text-white p-5 sm:p-6 shadow-[0_18px_48px_rgba(17,17,17,0.14)]">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F7FAD2]">
              IMMEDIATE HUMAN SUPPORT
            </p>
            <h1 className="text-xl font-medium tracking-[-0.02em] text-white mt-2 leading-snug">
              You&apos;re not alone. Your counsellor has been told and will
              reach out shortly.
            </h1>
            <p className="text-sm text-white/75 mt-2 leading-relaxed">
              You do not have to handle everything at once. If you want to speak
              with someone right now, choose any option below.
            </p>
          </section>

          {/* Primary immediate action buttons */}
          <section aria-label="Immediate help options" className="flex flex-col gap-3">
            {/* Tele-MANAS 14416 (always shown) */}
            <a
              href="tel:14416"
              className="w-full min-h-[64px] rounded-[24px] bg-[#F7FAD2] hover:bg-[#EEF2B6] border border-black/10 text-[#111111] px-4 py-3.5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] flex items-center gap-3.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[#F7FAD2]">
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-left">
                <span className="block text-base font-semibold leading-tight">
                  Call Tele-MANAS 14416
                </span>
                <span className="block text-xs text-[#5E5E64] mt-0.5">
                  Free, confidential 24/7 mental health helpline (Govt. of India)
                </span>
              </span>
            </a>

            {/* Campus counsellor */}
            <a
              href={`tel:${CAMPUS_COUNSELLOR_PHONE}`}
              className="w-full min-h-[64px] rounded-[24px] bg-white hover:bg-[#F3F3F0] border border-black/[0.08] text-[#111111] px-4 py-3.5 shadow-[0_8px_24px_rgba(17,17,17,0.03)] flex items-center gap-3.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F8F8F6] border border-black/[0.08] text-[#111111]">
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-left">
                <span className="block text-base font-semibold leading-tight">
                  Call the campus counsellor
                </span>
                <span className="block text-xs text-[#5E5E64] mt-0.5">
                  {CAMPUS_COUNSELLOR_DISPLAY}
                </span>
              </span>
            </a>

            {/* Message my mentor */}
            <button
              type="button"
              onClick={() => setShowMentorBox((prev) => !prev)}
              className="w-full min-h-[64px] rounded-[24px] bg-white hover:bg-[#F3F3F0] border border-black/[0.08] text-[#111111] px-4 py-3.5 shadow-[0_8px_24px_rgba(17,17,17,0.03)] flex items-center gap-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F8F8F6] border border-black/[0.08] text-[#111111]">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-base font-semibold leading-tight">
                  Message my mentor
                </span>
                <span className="block text-xs text-[#5E5E64] mt-0.5">
                  Send a quick note to {resolvedMentorName}
                </span>
              </span>
            </button>

            {showMentorBox ? (
              <form
                onSubmit={handleSendMentorMessage}
                className="rounded-[24px] bg-white border border-black/15 p-4 flex flex-col gap-3 shadow-sm"
              >
                <label
                  htmlFor="mentor-crisis-note"
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64]"
                >
                  Note to {resolvedMentorName}
                </label>
                <textarea
                  id="mentor-crisis-note"
                  rows={3}
                  value={mentorNote}
                  onChange={(e) => setMentorNote(e.target.value)}
                  className="w-full rounded-2xl border border-black/15 bg-[#F8F8F6] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
                />
                <button
                  type="submit"
                  className="drishti-pill-dark min-h-[44px] px-4 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send note to mentor</span>
                </button>
              </form>
            ) : null}

            {mentorSent ? (
              <div
                role="status"
                className="rounded-2xl bg-[#E9F3EC] border border-[#14532D]/15 px-4 py-3 text-xs font-medium text-[#14532D] flex items-center gap-2"
              >
                <Check className="h-4 w-4 text-[#14532D] shrink-0" aria-hidden="true" />
                <span>Your note has been shared with {resolvedMentorName}.</span>
              </div>
            ) : null}
          </section>

          {/* Privacy reassurance */}
          <section className="rounded-2xl bg-white border border-black/[0.08] p-3.5 text-xs text-[#5E5E64] flex items-start gap-2.5">
            <Shield className="h-4 w-4 text-[#14532D] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              Reaching out here connects you directly with human support. No
              academic marks or disciplinary records are affected.
            </p>
          </section>

          {(typeof onBack === "function" || inRouter) && (
            <button
              type="button"
              onClick={handleBack}
              className="drishti-pill-ghost min-h-[44px] px-4 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to My Week</span>
            </button>
          )}
        </div>
      </main>

      {showFooter ? (
        <footer className="w-full max-w-[540px] mx-auto px-4 py-4 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5E5E64]">
            Prototype · simulated data · no real student information
          </p>
        </footer>
      ) : null}
    </div>
  );
}
