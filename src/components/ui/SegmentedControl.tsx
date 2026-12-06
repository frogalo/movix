"use client";

import { cx } from "./cx";

export type Segment<T extends string> = { value: T; label: React.ReactNode; count?: number };

/** Single-choice toggle group: tabs, filters, login/register switch. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  label,
  size = "md",
  className,
}: {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cx(
        "inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-surface-container-lowest/70 p-1",
        className
      )}
    >
      {segments.map((s) => {
        const selected = s.value === value;
        return (
          <button
            key={s.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(s.value)}
            className={cx(
              "inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-colors duration-200 touch-manipulation",
              size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-4 text-sm",
              selected
                ? "bg-white/[0.1] text-white shadow-[0_1px_0_rgba(255,255,255,0.06)_inset]"
                : "text-zinc-400 hover:text-zinc-100"
            )}
          >
            {s.label}
            {s.count !== undefined ? (
              <span className={cx("tabular-nums text-[11px]", selected ? "text-primary-container" : "text-zinc-400")}>
                {s.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
