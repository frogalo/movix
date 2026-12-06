"use client";

import { Icon } from "./Icon";
import { cx } from "./cx";

/** Toggleable filter pill (genres, decades, media type). aria-pressed carries state. */
export function FilterChip({
  selected,
  onClick,
  icon,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-200 touch-manipulation",
        selected
          ? "border-primary-container/45 bg-primary-container/12 text-primary-fixed"
          : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white",
        className
      )}
    >
      {icon ? <Icon name={icon} size={16} filled={selected} /> : null}
      {children}
    </button>
  );
}

/** Labelled, horizontally scrolling row of FilterChips. */
export function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2">
      <span className="w-16 shrink-0 text-[13px] text-zinc-400">{label}</span>
      <div className="-mr-4 flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 pr-4 hide-scrollbar md:mr-0 md:pr-0">{children}</div>
    </div>
  );
}
