import React from "react";

export default function Card({
  title,
  subtitle,
  action,
  className = "",
  children,
}) {
  return (
    <section
      className={`rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-base font-semibold text-slate-900 leading-snug">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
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
