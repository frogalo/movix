"use client";

import { pressable } from "@/lib/pressable";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { Icon } from "./Icon";
import { cx } from "./cx";

/**
 * The one list-row pattern (Watch Next, watchlist, feed entries):
 * image on the left, text in the middle, an optional full-height action on the right.
 */
export function MediaRow({
  image,
  imageShape = "still",
  fallbackIcon = "movie",
  onSelect,
  label,
  children,
  trailing,
  className,
}: {
  image?: string | null;
  /** still = 16:9 episode frame, poster = 2:3. */
  imageShape?: "still" | "poster";
  fallbackIcon?: string;
  onSelect?: () => void;
  /** Accessible name for the row when it is pressable. */
  label?: string;
  children: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      {...(onSelect ? pressable(onSelect, label) : {})}
      className={cx(
        "group flex min-h-[96px] w-full min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-surface-container-low/60 transition-[border-color,background-color] duration-200",
        onSelect && "cursor-pointer hover:border-white/[0.14] hover:bg-surface-container/70",
        className
      )}
    >
      <div
        className={cx(
          "relative shrink-0 self-stretch overflow-hidden bg-surface-container-high",
          imageShape === "still" ? "w-32 md:w-44" : "w-[68px] md:w-20"
        )}
      >
        {image ? (
          <ImageWithLoader src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Icon name={fallbackIcon} size={26} />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3">{children}</div>
      {trailing ? (
        <div
          className="flex w-16 shrink-0 items-stretch border-l border-white/[0.07] md:w-[72px]"
          onClick={(e) => e.stopPropagation()}
        >
          {trailing}
        </div>
      ) : null}
    </div>
  );
}

/** Full-height trailing action for MediaRow. */
export function MediaRowAction({
  icon,
  label,
  onClick,
  loading,
  disabled,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      disabled={disabled || loading}
      className="flex h-full w-full items-center justify-center text-zinc-300 transition-colors hover:bg-primary-container hover:text-on-primary-fixed active:bg-primary-fixed disabled:pointer-events-none disabled:opacity-50"
    >
      {loading ? (
        <span aria-hidden className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        <Icon name={icon} size={24} />
      )}
    </button>
  );
}

export function MediaRowSkeleton({ imageShape = "still" }: { imageShape?: "still" | "poster" }) {
  return (
    <div aria-hidden className="flex min-h-[96px] w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-surface-container-low/60">
      <div className={cx("shrink-0 animate-pulse bg-white/[0.06]", imageShape === "still" ? "w-32 md:w-44" : "w-[68px] md:w-20")} />
      <div className="flex flex-1 flex-col justify-center gap-2 px-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.06]" />
      </div>
    </div>
  );
}
