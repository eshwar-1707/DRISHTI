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
    classes: "bg-[#F7FAD2] border-black/15 text-[#111111]",
    iconClasses: "text-[#111111]",
  },
  red: {
    label: "Refer to counsellor",
    Icon: AlertCircle,
    classes: "bg-[#FEECEC] border-[#991B1B]/20 text-[#991B1B]",
    iconClasses: "text-[#991B1B]",
  },
  crisis: {
    label: "Urgent",
    Icon: PhoneCall,
    classes: "bg-[#991B1B] border-[#991B1B] text-white",
    iconClasses: "text-[#F7FAD2]",
  },
  steady: {
    label: "Steady",
    Icon: CheckCircle2,
    classes: "bg-[#E9F3EC] border-[#14532D]/15 text-[#14532D]",
    iconClasses: "text-[#14532D]",
  },
};

export default function Tag({ variant = "steady", children, className = "" }) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.steady;
  const { Icon, classes, iconClasses, label } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap ${classes} ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClasses}`} aria-hidden="true" />
      <span>{children || label}</span>
    </span>
  );
}
