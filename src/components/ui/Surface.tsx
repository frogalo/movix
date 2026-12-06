import { cx } from "./cx";

/** The one container surface: quiet border, low tonal lift. Never nest. */
/** Inset tone: the quieter fill for blocks sitting on an already-raised surface (modal sidebars, rows). */
export const insetSurfaceClasses = "rounded-2xl border border-white/[0.07] bg-white/[0.02]";

export function Surface({
  as: Tag = "div",
  tone = "raised",
  className,
  children,
  ...props
}: { as?: "div" | "section" | "article" | "aside" | "dl" | "ul"; tone?: "raised" | "inset" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cx(
        tone === "inset" ? insetSurfaceClasses : "rounded-2xl border border-white/[0.07] bg-surface-container-low/60",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded-lg bg-white/[0.06]", className)} />;
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon: string;
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center",
        className
      )}
    >
      <span aria-hidden className="material-symbols-outlined text-[32px] text-zinc-400">
        {icon}
      </span>
      <p className="font-display text-lg font-semibold text-white">{title}</p>
      {body ? <p className="max-w-sm text-sm leading-relaxed text-zinc-400">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
