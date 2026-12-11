import React from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

function inferDirection(value, usualValue, explicitDirection) {
  if (explicitDirection === "down" || explicitDirection === "up" || explicitDirection === "neutral") {
    return explicitDirection;
  }
  if (typeof value === "number" && typeof usualValue === "number") {
    if (value < usualValue) return "down";
    if (value > usualValue) return "up";
  }
  return "neutral";
}

export default function StatChange({
  label,
  value,
  usualValue,
  unit = "",
  current,
  usual,
  text,
  direction,
  className = "",
}) {
  const resolvedDirection = inferDirection(value, usualValue, direction);

  const formattedCurrent =
    current !== undefined && current !== null
      ? current
      : value !== undefined && value !== null
        ? `${value}${unit}`
        : "";

  const formattedUsual =
    usual !== undefined && usual !== null
      ? usual
      : usualValue !== undefined && usualValue !== null
        ? `${usualValue}${unit}`
        : "";

  const literalText =
    text ||
    (formattedUsual
      ? `${label}: ${formattedCurrent} (usually ${formattedUsual})`
      : `${label}: ${formattedCurrent}`);

  const Icon =
    resolvedDirection === "down"
      ? ArrowDownRight
      : resolvedDirection === "up"
        ? ArrowUpRight
        : Minus;

  const badgeStyles =
    resolvedDirection === "down"
      ? "bg-amber-50 border-amber-200 text-amber-800"
      : resolvedDirection === "up"
        ? "bg-teal-50 border-teal-200 text-teal-800"
        : "bg-slate-100 border-slate-200 text-slate-600";

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 flex items-center justify-between gap-2.5 ${className}`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-800 leading-snug">
          {literalText}
        </p>
        {label && formattedUsual ? (
          <p className="text-[11px] text-slate-500 mt-0.5">
            {label} · usual {formattedUsual}
          </p>
        ) : null}
      </div>
      <span
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${badgeStyles}`}
        aria-label={
          resolvedDirection === "down"
            ? "Lower than usual"
            : resolvedDirection === "up"
              ? "Higher than usual"
              : "Same as usual"
        }
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
    </div>
  );
}
