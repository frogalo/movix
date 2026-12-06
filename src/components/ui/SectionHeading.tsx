import { cx } from "./cx";
import { Icon } from "./Icon";

/** Page-title type step (h1 on every page, sign-in screens and profile headers). */
export const pageTitleClasses =
  "font-display font-semibold text-white text-balance text-[28px] leading-tight tracking-[-0.02em] md:text-[34px]";

/**
 * The one section header used on every page and inside every modal.
 * `level` picks the heading element; size follows `size`, not the level.
 */
export function SectionHeading({
  title,
  icon,
  count,
  action,
  size = "md",
  as: Tag = "h2",
  className,
  id,
}: {
  title: React.ReactNode;
  icon?: string;
  count?: number | string;
  action?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  as?: "h1" | "h2" | "h3";
  className?: string;
  id?: string;
}) {
  const sizeClass =
    size === "lg"
      ? "text-[28px] leading-tight md:text-[34px] tracking-[-0.02em]"
      : size === "sm"
        ? "text-base md:text-lg"
        : "text-xl md:text-2xl tracking-[-0.01em]";
  return (
    <div className={cx("flex items-end justify-between gap-4", className)}>
      <Tag id={id} className={cx("flex items-center gap-2.5 font-display font-semibold text-white", sizeClass)}>
        {icon ? <Icon name={icon} size={size === "sm" ? 18 : 22} className="text-primary-container" filled /> : null}
        <span className="text-balance">{title}</span>
        {count !== undefined ? (
          <span className="font-sans text-sm font-medium tabular-nums text-zinc-400">{count}</span>
        ) : null}
      </Tag>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
