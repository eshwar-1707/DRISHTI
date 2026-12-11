import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BarChart3, GraduationCap, HeartHandshake, Users } from "lucide-react";

const ROLES = [
  {
    key: "student",
    label: "Student",
    path: "/student/my-week",
    matchPrefix: "/student",
    Icon: GraduationCap,
  },
  {
    key: "mentor",
    label: "Mentor",
    path: "/mentor",
    matchPrefix: "/mentor",
    Icon: Users,
  },
  {
    key: "counsellor",
    label: "Counsellor",
    path: "/counsellor",
    matchPrefix: "/counsellor",
    Icon: HeartHandshake,
  },
  {
    key: "leadership",
    label: "Leadership",
    path: "/leadership",
    matchPrefix: "/leadership",
    Icon: BarChart3,
  },
];

export default function RoleSwitcher() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav
      aria-label="Role switcher"
      className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200"
    >
      {ROLES.map(({ key, label, path, matchPrefix, Icon }) => {
        const active =
          location.pathname === path ||
          location.pathname.startsWith(matchPrefix);
        return (
          <button
            key={key}
            type="button"
            onClick={() => navigate(path)}
            aria-current={active ? "page" : undefined}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
              active
                ? "bg-teal-700 text-white shadow-sm"
                : "text-slate-700 hover:bg-white hover:text-slate-900"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
