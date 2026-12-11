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
    <div className={showFooter ? "min-h-screen bg-[#ECECE9] text-[#111111] flex flex-col" : "text-[#111111] flex flex-col"}>
      {inRouter ? <RouterBridge navigateRef={navigateRef} /> : null}

      <main className="flex-1 w-full max-w-[680px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-4">
        {/* Student identity context */}
        <section className="drishti-shell p-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="min-w-0">
            <p className="drishti-eyebrow">CONSENT · PRIVACY CONTROLS</p>
            <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-[#111111] mt-1.5">
              Your Sharing Choices
            </h1>
            <p className="text-xs sm:text-[13px] leading-relaxed text-[#5E5E64] mt-2">
              Drishti looks gently at your own usual rhythm—never comparing you
              with anyone else—to spot early when college life feels heavier.
              You choose what to share with{" "}
              {activeStudent.mentorName || "your mentor"}.
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0 rounded-2xl bg-white border border-black/[0.08] px-3.5 py-2">
            <p className="text-xs font-semibold text-[#111111]">
              {activeStudent.name}
            </p>
            <p className="font-mono text-[10px] text-[#5E5E64] mt-0.5">
              {activeStudent.id} · {formatYearOrdinal(activeStudent.year)} YR{" "}
              {activeStudent.branch}
            </p>
          </div>
        </section>

        {/* Layer-by-layer toggles */}
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-[#111111]">
              Choose what you share
            </h2>
            <span className="font-mono text-[11px] font-semibold text-[#111111] bg-[#F7FAD2] border border-black/10 rounded-full px-3 py-1">
              {sharedCount} OF 5 ACTIVE
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {CONSENT_LAYERS.map(({ key, label, description, Icon }) => {
              const enabled = Boolean(consentState[key]);
              return (
                <div
                  key={key}
                  className={`rounded-[24px] border p-4 transition-all ${
                    enabled
                      ? "border-[#111111]/20 bg-white shadow-[0_8px_24px_rgba(17,17,17,0.03)]"
                      : "border-black/[0.06] bg-[#F8F8F6]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                          enabled
                            ? "bg-[#F7FAD2] border-black/10 text-[#111111]"
                            : "bg-[#F3F3F0] border-black/[0.06] text-[#5E5E64]"
                        }`}
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111111]">
                          {label}
                        </p>
                        <p className="text-xs leading-relaxed text-[#5E5E64] mt-0.5">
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
                        className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${
                          enabled
                            ? "bg-[#111111] border-[#111111]"
                            : "bg-[#E2E2DE] border-black/10"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full shadow transition-transform ${
                            enabled
                              ? "translate-x-6 bg-[#F7FAD2]"
                              : "translate-x-1 bg-white"
                          }`}
                        />
                      </button>
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5E5E64]">
                        {enabled ? "Shared" : "Off"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* What we never collect */}
            <section
              aria-label="What we never collect"
              className="rounded-[24px] bg-[#141417] border border-white/10 text-white p-5"
            >
              <div className="flex items-center gap-2">
                <EyeOff className="h-4 w-4 text-[#F7FAD2] shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-medium text-white">
                  What we never collect
                </h2>
              </div>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {NEVER_COLLECTED.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90"
                  >
                    <Lock className="h-3 w-3 text-[#F7FAD2]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* DPDP Act & withdrawal notes */}
            <section className="drishti-card p-5 text-xs leading-relaxed text-[#5E5E64] space-y-1.5">
              <div className="flex items-center gap-2 text-[#111111] font-semibold">
                <ShieldCheck className="h-4 w-4 text-[#14532D] shrink-0" aria-hidden="true" />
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
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="submit"
              className="drishti-pill-dark flex-1 min-h-[46px] px-5 py-3 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              Save my choices
            </button>

            {(typeof onContinue === "function" || inRouter) && (
              <button
                type="button"
                onClick={handleGoToCheckIn}
                className="drishti-pill-ghost flex-1 min-h-[46px] px-5 py-3 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
              >
                Continue to weekly check-in
              </button>
            )}
          </div>

          {savedNotice ? (
            <div
              role="status"
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#E9F3EC] border border-[#14532D]/15 px-4 py-2 text-xs font-medium text-[#14532D]"
            >
              <Check className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
              <span>Choices saved for {activeStudent.name}.</span>
            </div>
          ) : null}
        </form>
      </main>

      {showFooter ? (
        <footer className="w-full max-w-[680px] mx-auto px-4 py-4 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5E5E64]">
            Prototype · simulated data · no real student information
          </p>
        </footer>
      ) : null}
    </div>
  );
}
