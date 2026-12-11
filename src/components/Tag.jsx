import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  PhoneCall,
} from "lucide-react";

const VARIANT_CONFIG = {
  amber: {
    label: "Needs a check-in",
    Icon: AlertTriangle,
    classes: "bg-amber-50 border-amber-300 text-amber-900",
    iconClasses: "text-amber-700",
  },
  red: {
    label: "Refer to counsellor",
    Icon: AlertCircle,
    classes: "bg-red-50 border-red-300 text-red-900",
    iconClasses: "text-red-700",
  },
  crisis: {
    label: "Urgent",
    Icon: PhoneCall,
    classes: "bg-red-100 border-red-400 text-red-950",
    iconClasses: "text-red-800",
  },
  steady: {
    label: "Steady",
    Icon: CheckCircle2,
    classes: "bg-teal-50 border-teal-200 text-teal-900",
    iconClasses: "text-teal-700",
  },
};

export default function Tag({ variant = "steady", children, className = "" }) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.steady;
  const { Icon, classes, iconClasses, label } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${classes} ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClasses}`} aria-hidden="true" />
      <span>{children || label}</span>
    </span>
  );
}
