import React, { useEffect, useMemo, useRef, useState } from "react";
import { useInRouterContext, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Check,
  EyeOff,
  HeartHandshake,
  Laptop,
  Lock,
  ShieldCheck,
  Users,
  Wallet,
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

const DEFAULT_CONSENT = {
  academic: true,
  engagement: true,
  financial: true,
  wellbeing: true,
  social: true,
};

const CONSENT_LAYERS = [
  {
    key: "academic",
    label: "Academic",
    description:
      "Attendance, submissions and mid marks from the college ERP and LMS.",
    Icon: BookOpen,
  },
  {
    key: "engagement",
    label: "Engagement",
    description:
      "Weekly LMS logins and library visits from campus learning systems.",
    Icon: Laptop,
  },
  {
    key: "financial",
    label: "Financial & life",
    description:
      "Fee due status from college accounts and any worry topics you share.",
    Icon: Wallet,
  },
  {
    key: "wellbeing",
    label: "Wellbeing",
    description:
      "Your weekly check-in answers and average sleep hours shared by you.",
    Icon: HeartHandshake,
  },
  {
    key: "social",
    label: "Social",
    description:
      "Whether you have someone to talk to and whether a check-in was skipped.",
    Icon: Users,
  },
];

const NEVER_COLLECTED = [
  "Social media",
  "Location",
  "Private messages",
  "Browsing history",
  "Medical records",
];

function RouterBridge({ navigateRef }) {
  const navigate = useNavigate();
  navigateRef.current = navigate;
  return null;
}

function readStoredConsent(studentId) {
  try {
    const raw = window.localStorage.getItem(`drishti_consent_${studentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return { ...DEFAULT_CONSENT, ...parsed };
    }
  } catch {
    // Ignore storage errors in restricted or private browsing environments
  }
  return null;
}

function writeStoredConsent(studentId, consent) {
  try {
    window.localStorage.setItem(
      `drishti_consent_${studentId}`,
      JSON.stringify(consent)
    );
  } catch {
    // Ignore storage errors in restricted or private browsing environments
  }
}

function formatYearOrdinal(year) {
  if (year === 1) return "1st";
  if (year === 2) return "2nd";
  if (year === 3) return "3rd";
  return `${year}th`;
}

export default function Consent({
  student: studentProp,
  studentId = "DEMO-017",
  consent: controlledConsent,
  onSaveConsent,
  onContinue,
  showFooter = true,
}) {
  const activeStudent = useMemo(() => {
    const fromEngine = !studentProp ? getStudent(studentId) : null;
    return { ...DEFAULT_STUDENT, ...(fromEngine || studentProp || {}) };
  }, [studentProp, studentId]);
  const inRouter = useInRouterContext();
  const navigateRef = useRef(null);

  const [consentState, setConsentState] = useState(() => {
    if (controlledConsent) {
      return { ...DEFAULT_CONSENT, ...controlledConsent };
    }
    return (
      readStoredConsent(activeStudent.id) ||
      activeStudent.consent ||
      DEFAULT_CONSENT
    );
  });

  const [savedNotice, setSavedNotice] = useState(false);

  // Sync if parent updates controlled consent state
  useEffect(() => {
    if (controlledConsent) {
      setConsentState({ ...DEFAULT_CONSENT, ...controlledConsent });
    }
  }, [controlledConsent]);

  const sharedCount = Object.values(consentState).filter(Boolean).length;

  function handleToggle(layerKey) {
    const updated = {
      ...consentState,
      [layerKey]: !consentState[layerKey],
    };
    setConsentState(updated);
    setSavedNotice(false);
    writeStoredConsent(activeStudent.id, updated);
    if (typeof onSaveConsent === "function") {
      onSaveConsent(updated);
    }
  }

  function handleSave(e) {
    e.preventDefault();
    writeStoredConsent(activeStudent.id, consentState);
    if (typeof onSaveConsent === "function") {
      onSaveConsent(consentState);
    }
    setSavedNotice(true);
  }

  function handleGoToCheckIn() {
    writeStoredConsent(activeStudent.id, consentState);
    if (typeof onSaveConsent === "function") {
      onSaveConsent(consentState);
    }
    if (typeof onContinue === "function") {
      onContinue(consentState);
      return;
    }
    if (navigateRef.current) {
      navigateRef.current("/student/check-in");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {inRouter ? <RouterBridge navigateRef={navigateRef} /> : null}

      <main className="flex-1 w-full max-w-[400px] mx-auto px-4 py-5 flex flex-col gap-4">
        {/* Student identity context */}
        <header className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
              Drishti · See it early. Act early.
            </p>
            <h1 className="text-xl font-semibold text-slate-900 mt-0.5">
              Your Sharing Choices
            </h1>
          </div>
          <div className="text-right shrink-0 rounded-xl bg-white border border-slate-200 px-3 py-1.5">
            <p className="text-xs font-medium text-slate-900">
              {activeStudent.name}
            </p>
            <p className="text-[11px] text-slate-500">
              {activeStudent.id} · {formatYearOrdinal(activeStudent.year)} Yr{" "}
              {activeStudent.branch}
            </p>
          </div>
        </header>

        {/* Intro: two short, warm sentences */}
        <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-sm leading-relaxed text-slate-700">
            Drishti looks gently at your own usual rhythm—never comparing you
            with anyone else—to spot early when college life feels heavier. You
            choose what to share, so your mentor{" "}
            {activeStudent.mentorName || "Mrs. Lakshmi Rao"} can offer a timely
            check-in when you want support.
          </p>
        </section>

        {/* Layer-by-layer toggles */}
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-slate-800">
              Choose what you share
            </h2>
            <span className="text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-full px-2.5 py-0.5">
              {sharedCount} of 5 active
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {CONSENT_LAYERS.map(({ key, label, description, Icon }) => {
              const enabled = Boolean(consentState[key]);
              return (
                <div
                  key={key}
                  className={`rounded-2xl border p-3.5 transition-colors bg-white ${
                    enabled ? "border-teal-700/35" : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          enabled
                            ? "bg-teal-50 text-teal-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {label}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600 mt-0.5">
                          {description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`${label} sharing ${enabled ? "on" : "off"}`}
                        onClick={() => handleToggle(key)}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 ${
                          enabled
                            ? "bg-teal-700 border-teal-700"
                            : "bg-slate-200 border-slate-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            enabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                      <span className="text-[11px] font-medium text-slate-600">
                        {enabled ? "Shared" : "Off"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* What we never collect */}
          <section
            aria-label="What we never collect"
            className="rounded-2xl bg-slate-100/90 border border-slate-200 p-4 mt-1"
          >
            <div className="flex items-center gap-2 text-slate-800">
              <EyeOff className="h-4 w-4 text-teal-800 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold">What we never collect</h2>
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {NEVER_COLLECTED.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* DPDP Act & withdrawal notes */}
          <section className="rounded-2xl bg-white border border-slate-200 p-4 text-xs leading-relaxed text-slate-600 space-y-1.5">
            <div className="flex items-center gap-2 text-slate-800 font-semibold">
              <ShieldCheck className="h-4 w-4 text-teal-800 shrink-0" aria-hidden="true" />
              <span>Your rights &amp; privacy</span>
            </div>
            <p>You can change or pause any layer at any time.</p>
            <p>
              Your data is deleted when you graduate or immediately if you
              withdraw consent.
            </p>
            <p>
              Designed to follow India&apos;s Digital Personal Data Protection
              Act, 2023.
            </p>
          </section>

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white text-sm font-semibold px-4 py-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              Save my choices
            </button>

            {savedNotice ? (
              <div
                role="status"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-medium text-teal-900"
              >
                <Check className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>Choices saved for {activeStudent.name}.</span>
              </div>
            ) : null}

            {(typeof onContinue === "function" || inRouter) && (
              <button
                type="button"
                onClick={handleGoToCheckIn}
                className="w-full min-h-[44px] rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-sm font-medium px-4 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              >
                Continue to weekly check-in
              </button>
            )}
          </div>
        </form>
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
