import React from "react";
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import RoleSwitcher from "./components/RoleSwitcher";
import { WeekProvider, useWeek } from "./components/WeekContext";

// Member 1: Student pages
import Consent from "./pages/student/Consent";
import CheckIn from "./pages/student/CheckIn";
import MyWeek from "./pages/student/MyWeek";
import Crisis from "./pages/student/Crisis";

// Member 3: Mentor pages
import Dashboard from "./pages/mentor/Dashboard";
import StudentDetail from "./pages/mentor/StudentDetail";
import Timeline from "./pages/mentor/Timeline";

// Member 4: Actions, Counsellor & Leadership pages
import ActionPanel from "./pages/actions/ActionPanel";
import CounsellorQueue from "./pages/actions/CounsellorQueue";
import Leadership from "./pages/actions/Leadership";

const STUDENT_TABS = [
  { to: "/student/my-week", label: "My Week" },
  { to: "/student/check-in", label: "Check-in" },
  { to: "/student/consent", label: "Consent" },
  { to: "/student/crisis", label: "Crisis" },
];

function AppShell() {
  const location = useLocation();
  const {
    currentWeek,
    setCurrentWeek,
    getConsent,
    saveConsent,
    crisisEvents,
    addCrisisEvent,
    checkIns,
    saveCheckIn,
  } = useWeek();

  const isStudentRoute = location.pathname.startsWith("/student");
  const priyaConsent = getConsent("DEMO-017");
  const latestPriyaCheckIn = checkIns.find(
    (c) => c.studentId === "DEMO-017" && c.week === currentWeek
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <span className="text-base font-bold tracking-tight text-teal-800">
                Drishti
              </span>
              <span className="hidden sm:inline text-xs text-slate-500 ml-2">
                See it early. Act early.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <RoleSwitcher />

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
              <label
                htmlFor="global-week-selector"
                className="text-xs font-medium text-slate-600"
              >
                Week
              </label>
              <select
                id="global-week-selector"
                value={currentWeek}
                onChange={(e) => setCurrentWeek(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded py-0.5 pr-1 cursor-pointer"
              >
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((week) => (
                  <option key={week} value={week}>
                    {week}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {isStudentRoute ? (
          <div className="border-t border-slate-100 bg-slate-50/70">
            <nav
              aria-label="Student screens"
              className="max-w-[400px] mx-auto px-4 py-1.5 flex items-center justify-between gap-1"
            >
              {STUDENT_TABS.map((tab) => (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                      isActive
                        ? "bg-teal-700 text-white"
                        : "text-slate-700 hover:bg-white hover:text-slate-900"
                    }`
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
            </nav>
          </div>
        ) : null}
      </header>

      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/student/my-week" replace />} />
          <Route
            path="/student"
            element={<Navigate to="/student/my-week" replace />}
          />
          <Route
            path="/student/my-week"
            element={
              <MyWeek
                studentId="DEMO-017"
                currentWeek={currentWeek}
                consent={priyaConsent}
                latestCheckIn={latestPriyaCheckIn}
                showFooter={false}
              />
            }
          />
          <Route
            path="/student/check-in"
            element={
              <CheckIn
                studentId="DEMO-017"
                currentWeek={currentWeek}
                onSubmitCheckIn={saveCheckIn}
                onCrisisEvent={addCrisisEvent}
                showFooter={false}
              />
            }
          />
          <Route
            path="/student/consent"
            element={
              <Consent
                studentId="DEMO-017"
                consent={priyaConsent}
                onSaveConsent={(next) => saveConsent("DEMO-017", next)}
                showFooter={false}
              />
            }
          />
          <Route
            path="/student/crisis"
            element={
              <Crisis
                studentId="DEMO-017"
                currentWeek={currentWeek}
                crisisEvents={crisisEvents}
                onCrisisEvent={addCrisisEvent}
                showFooter={false}
              />
            }
          />

          <Route path="/mentor" element={<Dashboard />} />
          <Route path="/mentor/student/:id" element={<StudentDetail />} />
          <Route path="/mentor/timeline" element={<Timeline />} />
          <Route path="/mentor/timeline/:id" element={<Timeline />} />

          <Route path="/actions" element={<ActionPanel />} />
          <Route path="/counsellor" element={<CounsellorQueue />} />
          <Route path="/leadership" element={<Leadership />} />

          <Route path="*" element={<Navigate to="/student/my-week" replace />} />
        </Routes>
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center">
        <p className="text-[11px] text-slate-500">
          Prototype · simulated data · no real student information
        </p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <WeekProvider>
        <AppShell />
      </WeekProvider>
    </BrowserRouter>
  );
}
