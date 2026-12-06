"use client";

import { pressable } from "@/lib/pressable";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { Icon } from "./Icon";
import { cx } from "./cx";

export type PosterKind = "movie" | "tv" | "game";

const kindIcon: Record<PosterKind, string> = { movie: "movie", tv: "live_tv", game: "sports_esports" };
const kindLabel: Record<PosterKind, string> = { movie: "Movie", tv: "TV series", game: "Game" };

/**
 * The one poster tile used by every grid and rail: image on top, title and meta below.
 * Corner slots carry a media-type glyph (top-left) and a rating/status badge (top-right).
 */
export function PosterCard({
  title,
  image,
  meta,
  kind,
  badge,
  footer,
  onSelect,
  selected = false,
  priority = false,
  infoOnHover = false,
  className,
}: {
  title: string;
  /** Full image URL, or null for the fallback tile. */
  image?: string | null;
  meta?: React.ReactNode;
  kind?: PosterKind;
  /** Top-right overlay (user rating, status, rank). */
  badge?: React.ReactNode;
  /** Extra content under the meta line (progress bar, actions). */
  footer?: React.ReactNode;
  onSelect?: () => void;
  selected?: boolean;
  priority?: boolean;
  /** Show title/meta/footer as an overlay on hover instead of under the poster.
   *  Touch devices (no hover) keep the info below the poster. */
  infoOnHover?: boolean;
  className?: string;
}) {
  const info = (overlay: boolean) => (
    <>
      <p
        className={cx(
          "truncate font-medium text-white",
          overlay ? "text-sm" : "text-[13px] transition-colors duration-500 group-hover:text-primary-fixed"
        )}
      >
        {title}
      </p>
      {meta ? <p className={cx("mt-0.5 truncate text-xs", overlay ? "text-zinc-300" : "text-zinc-400")}>{meta}</p> : null}
      {footer ? <div className="mt-2">{footer}</div> : null}
    </>
  );
  return (
    <div
      {...(onSelect ? pressable(onSelect, title) : {})}
      className={cx("group flex min-w-0 flex-col gap-2.5 rounded-xl outline-offset-4", onSelect && "cursor-pointer", className)}
    >
      <div
        className={cx(
          "relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface-container-high ring-1 transition-[transform,box-shadow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
          selected ? "ring-2 ring-primary-container" : "ring-white/10",
          onSelect && "group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_20px_40px_-14px_rgba(0,0,0,0.75)] group-hover:ring-primary-container/60"
        )}
      >
        {image ? (
          <ImageWithLoader
            src={image}
            alt=""
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-zinc-400">
            <Icon name={kind ? kindIcon[kind] : "image"} size={32} />
            <span className="line-clamp-3 text-xs">{title}</span>
          </div>
        )}
        {kind ? (
          <span
            title={kindLabel[kind]}
            className={cx(
              "absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg border bg-black/65 backdrop-blur-md",
              kind === "movie" && "border-media-movie/40 text-media-movie",
              kind === "tv" && "border-media-tv/40 text-media-tv",
              kind === "game" && "border-media-game/40 text-media-game"
            )}
          >
            <Icon name={kindIcon[kind]} size={19} filled style={{ fontVariationSettings: "'FILL' 1, 'wght' 600, 'opsz' 20" }} />
            <span className="sr-only">{kindLabel[kind]}</span>
          </span>
        ) : null}
        {badge ? <div className="absolute right-2 top-2">{badge}</div> : null}
        {infoOnHover ? (
          <div
            className={cx(
              "absolute inset-0 hidden flex-col justify-end bg-gradient-to-t from-black/90 via-black/35 to-transparent p-3",
              "opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 group-focus-visible:opacity-100",
              "[@media(hover:hover)]:flex"
            )}
          >
            <div className="translate-y-2 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-focus-visible:translate-y-0">
              {info(true)}
            </div>
          </div>
        ) : null}
      </div>
      <div className={cx("min-w-0 px-0.5", infoOnHover && "[@media(hover:hover)]:hidden")}>{info(false)}</div>
    </div>
  );
}

/** Small overlay badge for PosterCard corners: user score, status, rank. */
export function PosterBadge({ children, tone = "dark", icon }: { children: React.ReactNode; tone?: "dark" | "accent"; icon?: string }) {
  const isRating = icon === "star" && tone === "dark";
  return (
    <span
      className={cx(
        "inline-flex h-8 items-center gap-1 rounded-lg px-2 tabular-nums backdrop-blur-md",
        tone === "accent"
          ? "bg-primary-container text-xs font-semibold text-on-primary-fixed"
          : isRating
            ? "border border-primary-container/40 bg-black/70 text-sm font-bold text-primary-container"
            : "border border-white/15 bg-black/65 text-xs font-semibold text-white"
      )}
    >
      {icon ? (
        <Icon
          name={icon}
          size={isRating ? 18 : 15}
          filled
          className={tone === "accent" ? "" : "text-primary-container"}
        />
      ) : null}
      {children}
    </span>
  );
}

/** Grid wrapper so every poster grid shares columns and gaps. */
export function PosterGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
        className
      )}
    >
      {children}
    </div>
  );
}

export function PosterGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <PosterGrid>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col gap-2.5" aria-hidden>
          <div className="aspect-[2/3] w-full animate-pulse rounded-xl bg-white/[0.06]" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-3 w-2/5 animate-pulse rounded bg-white/[0.06]" />
        </div>
      ))}
    </PosterGrid>
  );
}
