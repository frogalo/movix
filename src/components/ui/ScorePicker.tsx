"use client";

import { cx } from "./cx";

/** The one 1–10 score control (rating popover, rating sheet, game log form). */
export function ScorePicker({
  value,
  onChange,
  columns = 5,
  labelledBy,
  className,
}: {
  value: number | null;
  onChange: (value: number) => void;
  columns?: 5 | 10;
  labelledBy?: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className={cx("grid gap-1.5", columns === 10 ? "grid-cols-5 sm:grid-cols-10" : "grid-cols-5", className)}
    >
      {Array.from({ length: 10 }, (_, i) => i + 1).map((val) => {
        const selected = value === val;
        return (
          <button
            key={val}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(val);
            }}
            aria-label={`${val} out of 10`}
            aria-pressed={selected}
            className={cx(
              "flex h-10 w-full items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-colors duration-150 touch-manipulation",
              selected
                ? "border-primary-container bg-primary-container text-on-primary-fixed"
                : "border-white/[0.06] bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08] hover:text-white"
            )}
          >
            {val}
          </button>
        );
      })}
    </div>
  );
}
