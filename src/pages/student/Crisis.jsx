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
    const messagePayload = {
      studentId: activeStudent.id,
      mentorName: activeStudent.mentorName || "Mrs. Lakshmi Rao",
      week: currentWeek,
      message: mentorNote.trim() || "Could we talk when you have a moment?",
      time: new Date().toISOString(),
    };
    persistMentorMessage(messagePayload);
    if (typeof onMessageMentor === "function") {
      onMessageMentor(messagePayload);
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {inRouter ? <RouterBridge navigateRef={navigateRef} /> : null}

      <main className="flex-1 w-full max-w-[400px] mx-auto px-4 py-5 flex flex-col gap-4">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-semibold text-red-900">
            <HeartHandshake className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
            <span>Urgent support</span>
          </div>
          <div className="text-right rounded-xl bg-white border border-slate-200 px-3 py-1">
            <p className="text-xs font-medium text-slate-900">
              {activeStudent.name}
            </p>
            <p className="text-[11px] text-slate-500">{activeStudent.id}</p>
          </div>
        </header>

        {/* Calm reassurance message */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900 leading-snug">
            You&apos;re not alone. Your counsellor has been told and will reach
            out shortly.
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            You do not have to handle everything at once. If you want to speak
            with someone right now, choose any option below.
          </p>
        </section>

        {/* Primary immediate action buttons */}
        <section aria-label="Immediate help options" className="flex flex-col gap-3">
          {/* Tele-MANAS 14416 (always shown) */}
          <a
            href="tel:14416"
            className="w-full min-h-[60px] rounded-2xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white px-4 py-3.5 shadow-sm flex items-center gap-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-left">
              <span className="block text-base font-semibold leading-tight">
                Call Tele-MANAS 14416
              </span>
              <span className="block text-xs text-teal-100 mt-0.5">
                Free, confidential 24/7 mental health helpline (Govt. of India)
              </span>
            </span>
          </a>

          {/* Campus counsellor */}
          <a
            href={`tel:${CAMPUS_COUNSELLOR_PHONE}`}
            className="w-full min-h-[60px] rounded-2xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 px-4 py-3.5 shadow-sm flex items-center gap-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-left">
              <span className="block text-base font-semibold leading-tight">
                Call the campus counsellor
              </span>
              <span className="block text-xs text-slate-600 mt-0.5">
                {CAMPUS_COUNSELLOR_DISPLAY}
              </span>
            </span>
          </a>

          {/* Message my mentor */}
          <button
            type="button"
            onClick={() => setShowMentorBox((prev) => !prev)}
            className="w-full min-h-[60px] rounded-2xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 px-4 py-3.5 shadow-sm flex items-center gap-3.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-semibold leading-tight">
                Message my mentor
              </span>
              <span className="block text-xs text-slate-600 mt-0.5">
                Send a quick note to {activeStudent.mentorName || "Mrs. Lakshmi Rao"}
              </span>
            </span>
          </button>

          {showMentorBox ? (
            <form
              onSubmit={handleSendMentorMessage}
              className="rounded-2xl bg-white border border-teal-700/30 p-4 flex flex-col gap-3 shadow-sm"
            >
              <label
                htmlFor="mentor-crisis-note"
                className="text-xs font-semibold text-slate-800"
              >
                Note to {activeStudent.mentorName || "Mrs. Lakshmi Rao"}
              </label>
              <textarea
                id="mentor-crisis-note"
                rows={3}
                value={mentorNote}
                onChange={(e) => setMentorNote(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold px-4 py-2.5 inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send note to mentor</span>
              </button>
            </form>
          ) : null}

          {mentorSent ? (
            <div
              role="status"
              className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2.5 text-xs font-medium text-teal-900 flex items-center gap-2"
            >
              <Check className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>
                Your note has been shared with{" "}
                {activeStudent.mentorName || "Mrs. Lakshmi Rao"}.
              </span>
            </div>
          ) : null}
        </section>

        {/* Privacy reassurance */}
        <section className="rounded-2xl bg-slate-100 border border-slate-200 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
          <Shield className="h-4 w-4 text-teal-800 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            Reaching out here connects you directly with human support. No
            academic marks or disciplinary records are affected.
          </p>
        </section>

        {(typeof onBack === "function" || inRouter) && (
          <button
            type="button"
            onClick={handleBack}
            className="mt-auto min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-sm font-medium px-4 py-2.5 inline-flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Week</span>
          </button>
        )}
      </main>

      {showFooter ? (
        <footer className="w-full max-w-[400px] mx-auto px-4 py-4 text-center">
          <p className="text-[11px] text-slate-500">
            Prototype · simulated data · no real student information
          </p>
        </footer>
      ) : null}
    </div>
  );
}
