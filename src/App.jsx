import React, { Suspense, lazy } from "react";
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  BarChart3,
  Clock,
  HeartHandshake,
  LogOut,
  Send,
  Users,
} from "lucide-react";
import { ROLE_HOME_PATH } from "./auth/auth";
import { AuthProvider, useAuth } from "./components/AuthContext";
import { WeekProvider, useWeek } from "./components/WeekContext";

// Auth
const Login = lazy(() => import("./pages/Login"));

// Member 1: Student pages
const Consent = lazy(() => import("./pages/student/Consent"));
const CheckIn = lazy(() => import("./pages/student/CheckIn"));
const MyWeek = lazy(() => import("./pages/student/MyWeek"));
const Crisis = lazy(() => import("./pages/student/Crisis"));

// Member 3: Mentor pages
const Dashboard = lazy(() => import("./pages/mentor/Dashboard"));
const StudentDetail = lazy(() => import("./pages/mentor/StudentDetail"));
const Timeline = lazy(() => import("./pages/mentor/Timeline"));

// Member 4: Actions, Counsellor & Leadership pages
const ActionPanel = lazy(() => import("./pages/actions/ActionPanel"));
const CounsellorQueue = lazy(() => import("./pages/actions/CounsellorQueue"));
const Leadership = lazy(() => import("./pages/actions/Leadership"));

function PageLoader() {
  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-10">
      <div className="drishti-shell p-8 flex items-center justify-center">
        <span className="font-mono text-xs uppercase tracking-[0.12em] text-[#5E5E64]">
          Loading view...
        </span>
      </div>
    </div>
  );
}

const ROLE_SUBTITLE = {
  student: "STUDENT PORTAL",
  mentor: "MENTOR CONSOLE",
  counsellor: "COUNSELLING CELL",
};

const ROLE_NAV = {
  student: [
    {
      to: "/student/my-week",
      label: "My Week",
      match: (path) => path.startsWith("/student/my-week"),
    },
    {
      to: "/student/check-in",
      label: "Check-in",
      match: (path) => path.startsWith("/student/check-in"),
    },
    {
      to: "/student/consent",
      label: "Consent",
      match: (path) => path.startsWith("/student/consent"),
    },
    {
      to: "/student/crisis",
      label: "Crisis",
      match: (path) => path.startsWith("/student/crisis"),
    },
  ],
  mentor: [
    {
      to: "/mentor",
      label: "My Mentees",
      Icon: Users,
      match: (path) => path === "/mentor" || path.startsWith("/mentor/student"),
    },
    {
      to: "/mentor/timeline",
      label: "Timeline",
      Icon: Clock,
      match: (path) => path.startsWith("/mentor/timeline"),
    },
    {
      to: "/leadership",
      label: "Leadership",
      Icon: BarChart3,
      match: (path) => path.startsWith("/leadership"),
    },
  ],
  counsellor: [
    {
      to: "/counsellor",
      label: "Counsellor Queue",
      Icon: HeartHandshake,
      match: (path) => path.startsWith("/counsellor"),
    },
    {
      to: "/actions",
      label: "Action Panel",
      Icon: Send,
      match: (path) => path.startsWith("/actions"),
    },
    {
      to: "/leadership",
      label: "Leadership",
      Icon: BarChart3,
      match: (path) => path.startsWith("/leadership"),
    },
  ],
};

function RequireRole({ allowedRoles, children }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME_PATH[user.role] || "/login"} replace />;
  }
  return children;
}

function AuthenticatedShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { currentWeek, setCurrentWeek } = useWeek();

  if (!user) return null;

  const navItems = ROLE_NAV[user.role] || [];
  const roleTag = ROLE_SUBTITLE[user.role] || "WELLBEING RADAR";

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#ECECE9] text-[#111111] flex flex-col">
      {/* Floating 3-part detached pill header inspired by Boltagon */}
      <header className="sticky top-3 z-40 px-3 sm:px-5 pt-3 pointer-events-none">
        <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-2.5">
          {/* 1. Brand Pill */}
          <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-white/90 backdrop-blur-md border border-black/[0.06] px-3.5 py-2 shadow-[0_4px_18px_rgba(17,17,17,0.045),0_1px_3px_rgba(17,17,17,0.03)]">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#111111] text-[#F7FAD2] font-mono text-[11px] font-semibold">
              D
            </span>
            <span className="text-[14px] font-semibold tracking-[-0.02em] text-[#111111]">
              Drishti
            </span>
            <span
              className="hidden sm:inline-block h-3.5 w-px bg-black/15"
              aria-hidden="true"
            />
            <span className="hidden sm:inline font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#5E5E64]">
              {roleTag}
            </span>
          </div>

          {/* 2. Center Role Navigation Pill */}
          <nav
            aria-label="Dashboard navigation"
            className="pointer-events-auto order-3 lg:order-2 w-full lg:w-auto overflow-x-auto inline-flex items-center justify-start lg:justify-center gap-1 rounded-full bg-white/90 backdrop-blur-md border border-black/[0.06] p-1.5 shadow-[0_4px_18px_rgba(17,17,17,0.045),0_1px_3px_rgba(17,17,17,0.03)]"
          >
            {navItems.map(({ to, label, Icon, match }) => {
              const active = match(location.pathname);
              return (
                <NavLink
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  className={`min-h-[34px] rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                    active
                      ? "bg-[#111111] text-white shadow-sm"
                      : "text-[#5E5E64] hover:bg-black/[0.04] hover:text-[#111111]"
                  }`}
                >
                  {Icon ? (
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span>{label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* 3. Right Week + Identity + Sign out Pills */}
          <div className="pointer-events-auto order-2 lg:order-3 inline-flex items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-md border border-black/[0.06] px-3 py-1.5 shadow-[0_4px_18px_rgba(17,17,17,0.045),0_1px_3px_rgba(17,17,17,0.03)]">
              <label
                htmlFor="global-week-selector"
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5E5E64]"
              >
                Week
              </label>
              <select
                id="global-week-selector"
                value={currentWeek}
                onChange={(e) => setCurrentWeek(Number(e.target.value))}
                className="bg-transparent font-mono text-xs font-semibold text-[#111111] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded pr-1 cursor-pointer tabular-nums"
              >
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((week) => (
                  <option key={week} value={week}>
                    {String(week).padStart(2, "0")}
                  </option>
                ))}
              </select>

              <span
                className="hidden md:inline-block h-3.5 w-px bg-black/15"
                aria-hidden="true"
              />

              <span className="hidden md:inline text-xs font-medium text-[#111111] max-w-[140px] truncate">
                {user.name}
              </span>
              <span className="hidden xl:inline font-mono text-[10px] text-[#5E5E64]">
                {user.id}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="drishti-pill-dark min-h-[38px] pl-3.5 pr-1.5 py-1.5 text-[12px] font-medium inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
            >
              <span>Sign out</span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F7FAD2] text-[#111111]">
                <LogOut className="h-3 w-3" aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 pt-4 pb-8">{children}</div>

      <footer className="mx-auto w-full max-w-[1440px] px-3 sm:px-5 pb-6">
        <div className="rounded-[24px] bg-[#F8F8F6] border border-black/[0.06] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#111111] text-[#F7FAD2] font-mono text-[10px] font-semibold">
              D
            </span>
            <span className="text-xs font-medium text-[#111111]">
              Drishti Early Wellbeing Radar
            </span>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5E5E64]">
            Prototype · simulated data · no real student information
          </p>
        </div>
      </footer>
    </div>
  );
}

function StudentRoutes() {
  const { user } = useAuth();
  const {
    currentWeek,
    getConsent,
    saveConsent,
    crisisEvents,
    addCrisisEvent,
    checkIns,
    saveCheckIn,
    mentorOutcomes,
    supportRequests,
    addSupportRequest,
    addStudentMessage,
  } = useWeek();

  const studentId = user.id;
  const studentConsent = getConsent(studentId);
  const latestCheckIn = checkIns.find(
    (c) => c.studentId === studentId && c.week === currentWeek
  );
  const careMessages = (mentorOutcomes || []).filter(
    (o) =>
      o.studentId === studentId &&
      o.action === "messaged" &&
      typeof o.note === "string" &&
      o.note.trim().length > 0
  );

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/student/my-week" replace />} />
      <Route
        path="/my-week"
        element={
          <MyWeek
            studentId={studentId}
            currentWeek={currentWeek}
            consent={studentConsent}
            latestCheckIn={latestCheckIn}
            careMessages={careMessages}
            supportRequests={supportRequests}
            onRequestSupport={addSupportRequest}
            showFooter={false}
          />
        }
      />
      <Route
        path="/check-in"
        element={
          <CheckIn
            studentId={studentId}
            currentWeek={currentWeek}
            onSubmitCheckIn={saveCheckIn}
            onCrisisEvent={addCrisisEvent}
            showFooter={false}
          />
        }
      />
      <Route
        path="/consent"
        element={
          <Consent
            studentId={studentId}
            consent={studentConsent}
            onSaveConsent={(next) => saveConsent(studentId, next)}
            showFooter={false}
          />
        }
      />
      <Route
        path="/crisis"
        element={
          <Crisis
            studentId={studentId}
            currentWeek={currentWeek}
            crisisEvents={crisisEvents}
            onCrisisEvent={addCrisisEvent}
            onMessageMentor={addStudentMessage}
            showFooter={false}
          />
        }
      />
      <Route path="*" element={<Navigate to="/student/my-week" replace />} />
    </Routes>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  const homePath = user ? ROLE_HOME_PATH[user.role] : "/login";

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Navigate to={homePath} replace />} />

      {/* Student-only dashboard */}
      <Route
        path="/student/*"
        element={
          <RequireRole allowedRoles={["student"]}>
            <AuthenticatedShell>
              <StudentRoutes />
            </AuthenticatedShell>
          </RequireRole>
        }
      />

      {/* Mentor-only dashboard & detail views */}
      <Route
        path="/mentor"
        element={
          <RequireRole allowedRoles={["mentor"]}>
            <AuthenticatedShell>
              <Dashboard />
            </AuthenticatedShell>
          </RequireRole>
        }
      />
      <Route
        path="/mentor/student/:id"
        element={
          <RequireRole allowedRoles={["mentor"]}>
            <AuthenticatedShell>
              <StudentDetail />
            </AuthenticatedShell>
          </RequireRole>
        }
      />
      <Route
        path="/mentor/timeline"
        element={
          <RequireRole allowedRoles={["mentor"]}>
            <AuthenticatedShell>
              <Timeline />
            </AuthenticatedShell>
          </RequireRole>
        }
      />
      <Route
        path="/mentor/timeline/:id"
        element={
          <RequireRole allowedRoles={["mentor"]}>
            <AuthenticatedShell>
              <Timeline />
            </AuthenticatedShell>
          </RequireRole>
        }
      />

      {/* Counsellor-only queue */}
      <Route
        path="/counsellor"
        element={
          <RequireRole allowedRoles={["counsellor"]}>
            <AuthenticatedShell>
              <CounsellorQueue />
            </AuthenticatedShell>
          </RequireRole>
        }
      />

      {/* Shared staff routes (Mentor + Counsellor only) */}
      <Route
        path="/actions"
        element={
          <RequireRole allowedRoles={["mentor", "counsellor"]}>
            <AuthenticatedShell>
              <ActionPanel />
            </AuthenticatedShell>
          </RequireRole>
        }
      />
      <Route
        path="/leadership"
        element={
          <RequireRole allowedRoles={["mentor", "counsellor"]}>
            <AuthenticatedShell>
              <Leadership />
            </AuthenticatedShell>
          </RequireRole>
        }
      />

      <Route path="*" element={<Navigate to={homePath} replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WeekProvider>
          <AppRoutes />
        </WeekProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
