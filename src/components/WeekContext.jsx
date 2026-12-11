import React, { createContext, useContext, useEffect, useState } from "react";
import { getStudent } from "../engine/scoring";

const DEFAULT_CONSENT = {
  academic: true,
  engagement: true,
  financial: true,
  wellbeing: true,
  social: true,
};

const STORAGE_KEYS = {
  week: "drishti_current_week",
  consent: "drishti_consent_map",
  outcomes: "drishti_mentor_outcomes",
  crisis: "drishti_crisis_events",
  checkins: "drishti_checkins",
  studentMessages: "drishti_student_messages",
  supportRequests: "drishti_student_support_requests",
};

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export const WeekContext = createContext(null);

export function WeekProvider({ children }) {
  const [currentWeek, setCurrentWeekState] = useState(() => {
    const saved = safeReadJson(STORAGE_KEYS.week, 5);
    return typeof saved === "number" && saved >= 1 && saved <= 12 ? saved : 5;
  });

  const [consentByStudent, setConsentByStudent] = useState(() => {
    const map = safeReadJson(STORAGE_KEYS.consent, {});
    const singleDemo = safeReadJson("drishti_consent_DEMO-017", null);
    return {
      "DEMO-017": singleDemo ? { ...DEFAULT_CONSENT, ...singleDemo } : DEFAULT_CONSENT,
      ...(map && typeof map === "object" ? map : {}),
    };
  });

  const [mentorOutcomes, setMentorOutcomes] = useState(() => {
    const list = safeReadJson(STORAGE_KEYS.outcomes, []);
    return Array.isArray(list) ? list : [];
  });

  const [crisisEvents, setCrisisEvents] = useState(() => {
    const list = safeReadJson(STORAGE_KEYS.crisis, []);
    return Array.isArray(list) ? list : [];
  });

  const [checkIns, setCheckIns] = useState(() => {
    const list = safeReadJson(STORAGE_KEYS.checkins, []);
    return Array.isArray(list) ? list : [];
  });

  const [studentMessages, setStudentMessages] = useState(() => {
    const list = safeReadJson(STORAGE_KEYS.studentMessages, []);
    return Array.isArray(list) ? list : [];
  });

  const [supportRequests, setSupportRequests] = useState(() => {
    const list = safeReadJson(STORAGE_KEYS.supportRequests, []);
    return Array.isArray(list) ? list : [];
  });

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.week, currentWeek);
  }, [currentWeek]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.consent, consentByStudent);
    for (const [sid, consent] of Object.entries(consentByStudent)) {
      if (consent) {
        safeWriteJson(`drishti_consent_${sid}`, consent);
      }
    }
  }, [consentByStudent]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.outcomes, mentorOutcomes);
  }, [mentorOutcomes]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.crisis, crisisEvents);
  }, [crisisEvents]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.checkins, checkIns);
  }, [checkIns]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.studentMessages, studentMessages);
  }, [studentMessages]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.supportRequests, supportRequests);
  }, [supportRequests]);

  function setCurrentWeek(weekNum) {
    const clamped = Math.min(12, Math.max(1, Number(weekNum) || 1));
    setCurrentWeekState(clamped);
  }

  function getConsent(studentId = "DEMO-017") {
    if (consentByStudent[studentId]) {
      return consentByStudent[studentId];
    }
    const perStudent = safeReadJson(`drishti_consent_${studentId}`, null);
    if (perStudent && typeof perStudent === "object") {
      return { ...DEFAULT_CONSENT, ...perStudent };
    }
    const baseConsent = getStudent(studentId)?.consent;
    return baseConsent ? { ...DEFAULT_CONSENT, ...baseConsent } : DEFAULT_CONSENT;
  }

  function saveConsent(studentId, nextConsent) {
    const baseConsent = getStudent(studentId)?.consent || DEFAULT_CONSENT;
    setConsentByStudent((prev) => ({
      ...prev,
      [studentId]: { ...DEFAULT_CONSENT, ...baseConsent, ...nextConsent },
    }));
  }

  function recordMentorOutcome(outcome) {
    setMentorOutcomes((prev) => {
      const filtered = prev.filter(
        (item) =>
          !(
            item.studentId === outcome.studentId &&
            item.week === outcome.week
          )
      );
      return [{ ...outcome, time: outcome.time || new Date().toISOString() }, ...filtered];
    });
  }

  function addCrisisEvent(event) {
    setCrisisEvents((prev) => {
      const nowMs = new Date(event.time || Date.now()).getTime();
      const duplicate = prev.some(
        (item) =>
          item.studentId === event.studentId &&
          item.week === event.week &&
          Math.abs(nowMs - new Date(item.time).getTime()) < 10000
      );
      if (duplicate) return prev;
      return [
        {
          studentId: event.studentId,
          week: event.week,
          time: event.time || new Date().toISOString(),
        },
        ...prev,
      ];
    });
  }

  function saveCheckIn(entry) {
    setCheckIns((prev) => {
      const filtered = prev.filter(
        (item) =>
          !(item.studentId === entry.studentId && item.week === entry.week)
      );
      return [...filtered, entry];
    });
  }

  function addStudentMessage(entry) {
    setStudentMessages((prev) => [
      { ...entry, time: entry.time || new Date().toISOString() },
      ...prev,
    ]);
  }

  function addSupportRequest(entry) {
    setSupportRequests((prev) => {
      const exists = prev.some(
        (item) =>
          item.studentId === entry.studentId &&
          item.week === entry.week &&
          item.type === entry.type
      );
      if (exists) return prev;
      return [{ ...entry, time: entry.time || new Date().toISOString() }, ...prev];
    });
  }

  const value = {
    currentWeek,
    setCurrentWeek,
    consentByStudent,
    getConsent,
    saveConsent,
    mentorOutcomes,
    recordMentorOutcome,
    crisisEvents,
    addCrisisEvent,
    checkIns,
    saveCheckIn,
    studentMessages,
    addStudentMessage,
    supportRequests,
    addSupportRequest,
  };

  return <WeekContext.Provider value={value}>{children}</WeekContext.Provider>;
}

export function useWeek() {
  const ctx = useContext(WeekContext);
  if (!ctx) {
    throw new Error("useWeek must be used inside a WeekProvider");
  }
  return ctx;
}

export const useSharedState = useWeek;
