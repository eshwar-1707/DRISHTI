import React from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

function inferDirection(value, usualValue, explicitDirection) {
  if (
    explicitDirection === "down" ||
    explicitDirection === "up" ||
    explicitDirection === "neutral"
  ) {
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
      ? "bg-[#F7FAD2] border-black/15 text-[#111111]"
      : resolvedDirection === "up"
        ? "bg-[#E9F3EC] border-[#14532D]/15 text-[#14532D]"
        : "bg-[#F3F3F0] border-black/10 text-[#5E5E64]";

  return (
    <div
      className={`rounded-2xl border border-black/[0.08] bg-[#F8F8F6] px-3.5 py-2.5 flex items-center justify-between gap-3 ${className}`}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#111111] leading-snug">
          {literalText}
        </p>
        {label && formattedUsual ? (
          <p className="font-mono text-[11px] text-[#5E5E64] mt-0.5 tabular-nums">
            {label} · usual {formattedUsual}
          </p>
        ) : null}
      </div>
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${badgeStyles}`}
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
