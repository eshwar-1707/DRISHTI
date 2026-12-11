import React from "react";

const TONE_CLASSES = {
  default:
    "bg-white border-black/[0.08] text-[#111111] shadow-[0_12px_36px_rgba(17,17,17,0.04)]",
  shell:
    "bg-[#F8F8F6] border-black/[0.06] text-[#111111] shadow-[0_18px_60px_rgba(17,17,17,0.03)]",
  butter:
    "bg-[#F7FAD2] border-black/[0.08] text-[#111111] shadow-[0_16px_40px_rgba(17,17,17,0.05)]",
  stone:
    "bg-[#EFEFF1] border-black/[0.08] text-[#111111] shadow-[0_12px_36px_rgba(17,17,17,0.04)]",
  dark: "bg-[#141417] border-white/10 text-white shadow-[0_18px_48px_rgba(17,17,17,0.14)]",
};

export default function Card({
  eyebrow,
  title,
  subtitle,
  action,
  tone = "default",
  className = "",
  children,
}) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.default;
  const isDark = tone === "dark";

  return (
    <section
      className={`rounded-[24px] border p-5 sm:p-6 transition-colors ${toneClass} ${className}`}
    >
      {(eyebrow || title || subtitle || action) && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            {eyebrow ? (
              <p
                className={`font-mono text-[11px] uppercase tracking-[0.12em] mb-1.5 ${
                  isDark ? "text-white/60" : "text-[#5E5E64]"
                }`}
              >
                {eyebrow}
              </p>
            ) : null}
            {title ? (
              <h2
                className={`text-lg font-medium tracking-[-0.025em] leading-snug ${
                  isDark ? "text-white" : "text-[#111111]"
                }`}
              >
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p
                className={`text-[13px] mt-1 leading-relaxed ${
                  isDark ? "text-white/70" : "text-[#5E5E64]"
                }`}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}
