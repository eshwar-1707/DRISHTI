import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Eye,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { DEMO_CREDENTIALS, ROLE_HOME_PATH } from "../auth/auth";
import { useAuth } from "../components/AuthContext";

const ROLE_ICON = {
  student: GraduationCap,
  mentor: Users,
  counsellor: HeartHandshake,
};

export default function Login() {
  const navigate = useNavigate();
  const { user, login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [selectedDemoRole, setSelectedDemoRole] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    return <Navigate to={ROLE_HOME_PATH[user.role] || "/"} replace />;
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const result = login(identifier, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate(ROLE_HOME_PATH[result.user.role], { replace: true });
  }

  function handleFillDemo(demo) {
    setIdentifier(demo.email);
    setPassword(demo.password);
    setSelectedDemoRole(demo.role);
    setError("");
  }

  const activeDemo = DEMO_CREDENTIALS.find((d) => d.role === selectedDemoRole);

  return (
    <div className="min-h-screen bg-[#ECECE9] text-[#111111] flex items-center justify-center p-3 sm:p-6">
      <div className="relative w-full max-w-[1220px] rounded-[28px] sm:rounded-[32px] border border-black/[0.07] bg-[#F8F8F6] shadow-[0_24px_72px_rgba(17,17,17,0.07)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Center floating crest badge on desktop split line */}
        <div
          aria-hidden="true"
          className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full bg-white border border-black/[0.08] shadow-[0_8px_24px_rgba(17,17,17,0.08)]"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#111111] text-[#F7FAD2] font-mono text-xs font-semibold">
            D
          </span>
        </div>

        {/* Left: Boltagon-inspired Wellbeing Gate visual + Demo Credentials */}
        <section className="lg:col-span-6 bg-gradient-to-br from-[#F3F3F0] via-[#EFEFED] to-[#E8E8E4] p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-black/[0.06]">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-black/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#111111] shadow-[0_2px_10px_rgba(17,17,17,0.03)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
              <span>Separate Role Portals</span>
            </span>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#5E5E64]">
              WELLBEING GATE
            </span>
          </div>

          {/* Concentric Ring + Iridescent Orb */}
          <div className="py-2 flex flex-col items-center justify-center">
            <div className="relative h-48 w-48 sm:h-56 sm:w-56 flex items-center justify-center">
              <svg
                viewBox="0 0 240 240"
                className="absolute inset-0 h-full w-full text-black/15"
                aria-hidden="true"
              >
                <circle
                  cx="120"
                  cy="120"
                  r="112"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="96"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                {Array.from({ length: 24 }).map((_, i) => {
                  const angle = (i * 15 * Math.PI) / 180;
                  const x1 = 120 + Math.cos(angle) * 92;
                  const y1 = 120 + Math.sin(angle) * 92;
                  const x2 = 120 + Math.cos(angle) * 100;
                  const y2 = 120 + Math.sin(angle) * 100;
                  return (
                    <line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                  );
                })}
              </svg>

              <div className="drishti-orb relative h-36 w-36 sm:h-40 sm:w-40 rounded-full flex items-center justify-center">
                <div className="rounded-2xl bg-white/88 backdrop-blur-md border border-black/[0.07] px-3.5 py-2 text-center shadow-[0_8px_24px_rgba(17,17,17,0.06)]">
                  <div className="flex items-center justify-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#111111]">
                    <Lock className="h-3 w-3 text-[#5E5E64]" aria-hidden="true" />
                    <span>
                      {activeDemo ? activeDemo.roleLabel : "Drishti"}
                    </span>
                  </div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#5E5E64] mt-0.5">
                    {activeDemo ? activeDemo.id : "GATE"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/90 border border-black/[0.06] px-3.5 py-1.5 shadow-[0_2px_10px_rgba(17,17,17,0.03)]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeDemo ? "bg-[#14532D]" : "bg-[#5E5E64]"
                }`}
              />
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#111111]">
                {activeDemo
                  ? `READY · ${activeDemo.roleLabel.toUpperCase()} SESSION`
                  : "AWAITING CREDENTIALS"}
              </span>
            </div>
          </div>

          {/* Demo Credentials Quick Fill */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64]">
                Demo Credentials · Click Fill
              </p>
              <span className="font-mono text-[10px] text-[#5E5E64]">
                3 ROLES
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {DEMO_CREDENTIALS.map((demo) => {
                const Icon = ROLE_ICON[demo.role] || ShieldCheck;
                const isSelected = selectedDemoRole === demo.role;
                return (
                  <div
                    key={demo.role}
                    className={`rounded-2xl border p-3 transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? "border-[#111111] bg-[#F7FAD2] shadow-sm"
                        : "border-black/[0.08] bg-white/85 hover:bg-white"
                    }`}
                  >
                    <div className="min-w-0 flex items-start gap-2.5">
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          isSelected
                            ? "bg-[#111111] text-[#F7FAD2]"
                            : "bg-[#F3F3F0] text-[#111111]"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111111] truncate">
                          {demo.roleLabel} · {demo.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#5E5E64] truncate mt-0.5">
                          {demo.id} / {demo.email} · pw: {demo.password}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleFillDemo(demo)}
                      className={`shrink-0 min-h-[32px] rounded-full px-3 py-1 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                        isSelected
                          ? "bg-[#111111] text-white"
                          : "bg-[#F7FAD2] text-[#111111] border border-black/10 hover:bg-[#EEF2B6]"
                      }`}
                    >
                      Fill
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/[0.06] font-mono text-[10px] uppercase tracking-[0.1em] text-[#5E5E64]">
            <span>5-LAYER SELF-BASELINE</span>
            <span>NO PEER RANKING</span>
          </div>
        </section>

        {/* Right: Pill-Form Sign In */}
        <section className="lg:col-span-6 bg-[#F8F8F6] p-6 sm:p-10 lg:p-14 flex flex-col justify-between gap-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#111111] text-[#F7FAD2] font-mono text-xs font-semibold">
                D
              </span>
              <span className="text-sm font-semibold tracking-[-0.02em] text-[#111111]">
                Drishti
              </span>
            </div>

            <div className="inline-flex items-center rounded-full bg-white border border-black/[0.08] p-1">
              <span className="rounded-full bg-[#F7FAD2] px-3.5 py-1 text-xs font-semibold text-[#111111]">
                Sign In
              </span>
              <span className="px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#5E5E64]">
                Role Access
              </span>
            </div>
          </div>

          <div className="max-w-md w-full mx-auto my-auto">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5E5E64]">
              See it early · Act early
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111111] mt-2 leading-[1.05]">
              Unlock Your Portal
            </h1>
            <p className="text-[14px] text-[#5E5E64] mt-2 leading-relaxed">
              Sign in with your Student, Faculty Mentor, or Counsellor
              credentials to open your isolated dashboard.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-7 flex flex-col gap-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64] mb-2"
                >
                  ID or Email
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setSelectedDemoRole(null);
                  }}
                  placeholder="DEMO-017, M01, or counsellor@drishti.edu"
                  className="w-full min-h-[46px] rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm text-[#111111] placeholder:text-[#5E5E64]/60 focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="login-password"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5E64]"
                  >
                    Password
                  </label>
                  <span className="font-mono text-[10px] text-[#5E5E64]">
                    Prototype key
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[46px] rounded-full border border-black/15 bg-white pl-5 pr-12 py-2.5 text-sm text-[#111111] placeholder:text-[#5E5E64]/60 focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#5E5E64] hover:text-[#111111] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#991B1B]/20 bg-[#FEECEC] px-4 py-3 text-xs font-medium text-[#991B1B] flex items-start gap-2"
                >
                  <AlertCircle
                    className="h-4 w-4 text-[#991B1B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                className="drishti-pill-dark mt-1 min-h-[50px] w-full pl-6 pr-2 py-2 text-sm font-medium flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
              >
                <span>Open Dashboard</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7FAD2] text-[#111111]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-black/[0.06] text-[11px] text-[#5E5E64]">
            <span>Protected session · simulated data</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em]">
              Student · Mentor · Counsellor
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
