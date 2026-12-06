import { Icon } from "./Icon";
import { cx } from "./cx";

export type Stat = { label: string; value: React.ReactNode; hint?: string; icon?: string };

/** Viewing statistics: one quiet surface split into cells, number first. */
export function StatGrid({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <dl
      className={cx(
        "grid grid-cols-2 overflow-hidden rounded-2xl border border-white/[0.07] bg-surface-container-low/60 sm:grid-cols-3 xl:grid-cols-5",
        className
      )}
    >
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col gap-2 border-b border-r border-white/[0.06] p-5 md:p-6">
          <dt className="flex items-center gap-2 text-[13px] text-zinc-400">
            {s.icon ? <Icon name={s.icon} size={16} className="text-zinc-400" /> : null}
            {s.label}
          </dt>
          <dd className="truncate font-display text-2xl font-bold tabular-nums tracking-tight text-white md:text-[28px]" title={typeof s.value === "string" ? s.value : undefined}>
            {s.value}
          </dd>
          {s.hint ? <p className="text-xs leading-snug text-zinc-400">{s.hint}</p> : null}
        </div>
      ))}
    </dl>
  );
}

export function StatGridSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div aria-hidden className="grid grid-cols-2 overflow-hidden rounded-2xl border border-white/[0.07] bg-surface-container-low/60 sm:grid-cols-3 xl:grid-cols-5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col gap-3 border-b border-r border-white/[0.06] p-5 md:p-6">
          <div className="h-3 w-24 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-7 w-28 animate-pulse rounded-lg bg-white/[0.06]" />
        </div>
      ))}
    </div>
  );
}

/** Human-readable watch time: "3d 4h", "12h 5m", "45m". */
export function formatWatchTime(totalMinutes: number) {
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = Math.round(totalMinutes % 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
