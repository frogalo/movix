"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useModalDialog } from "@/components/common/useModalDialog";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { IconButton } from "./IconButton";
import { Icon } from "./Icon";
import { Skeleton, insetSurfaceClasses } from "./Surface";
import { cx } from "./cx";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
/** Matches the floating close button: 16px inset + 40px button + 16px. */
const STICKY_BAR_HEIGHT = 72;

/**
 * The single detail-modal shell for movies, series, people and games.
 * One scroll container, a floating close button, solid surface (no glass on the panel),
 * full-screen sheet on mobile, centred card on desktop.
 */
export function MediaModal({
  isOpen,
  onClose,
  labelledBy,
  busy = false,
  zIndex = 100,
  topLeft,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  labelledBy: string;
  busy?: boolean;
  zIndex?: number;
  /** Optional control pinned top-left (e.g. a back button). */
  topLeft?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { ref, dialogProps } = useModalDialog(isOpen, onClose, { labelledBy });

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 flex items-end justify-center overscroll-none md:items-center md:p-6 lg:p-10"
          style={{ zIndex }}
        >
          <motion.div
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            {...dialogProps}
            aria-busy={busy || undefined}
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24, transition: { duration: 0.18, ease: "easeIn" } }}
            transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
            className="relative z-10 flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-surface-container-low shadow-[0_32px_96px_-24px_rgba(0,0,0,0.85)] md:h-auto md:max-h-[calc(100dvh-3rem)] md:rounded-[28px] md:border md:border-white/[0.08] lg:max-h-[calc(100dvh-5rem)]"
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between p-4"
              style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}
            >
              <div className="pointer-events-auto">{topLeft}</div>
              <IconButton
                icon="close"
                label="Close"
                variant="overlay"
                onClick={onClose}
                className="pointer-events-auto"
              />
            </div>
            <div data-modal-scroll className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

/**
 * Cinematic header: full-width backdrop fading into the surface, poster overlapping
 * the fade, title block and the action row beside it.
 */
export function MediaHero({
  titleId,
  title,
  backdrop,
  poster,
  posterShape = "poster",
  fallbackIcon = "movie",
  eyebrowChips,
  meta,
  chips,
  actions,
  stickyTitle = false,
}: {
  titleId: string;
  title: React.ReactNode;
  backdrop?: string | null;
  poster?: string | null;
  posterShape?: "poster" | "portrait";
  fallbackIcon?: string;
  /** Chips shown above the title (media type, awards badge). */
  eyebrowChips?: React.ReactNode;
  /** Plain metadata items joined with dots: year, runtime, seasons. */
  meta?: Array<React.ReactNode | null | undefined | false>;
  /** Genre chips below the meta line. */
  chips?: React.ReactNode;
  actions?: React.ReactNode;
  /** Pin a compact title bar to the top of the modal once the title scrolls away. */
  stickyTitle?: boolean;
}) {
  const metaItems = (meta ?? []).filter(Boolean);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [titleHidden, setTitleHidden] = useState(false);

  useEffect(() => {
    const el = titleRef.current;
    const root = el?.closest("[data-modal-scroll]");
    if (!stickyTitle || !el || !root) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Only when it left through the top, under where the bar will sit.
        const above = entry.boundingClientRect.bottom < (entry.rootBounds?.top ?? 0) + STICKY_BAR_HEIGHT;
        setTitleHidden(!entry.isIntersecting && above);
      },
      { root, rootMargin: `-${STICKY_BAR_HEIGHT}px 0px 0px 0px` }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [stickyTitle]);

  return (
    <>
    {stickyTitle ? (
      // Zero-height sticky anchor: must be a direct child of the scroll area so
      // it stays pinned for the whole scroll without shifting the layout.
      <div aria-hidden className="pointer-events-none sticky top-0 z-20 h-0">
        <div
          className={cx(
            "flex items-center border-b border-white/[0.08] bg-surface-container-low/90 pl-5 pr-[72px] backdrop-blur-xl transition-[opacity,transform] duration-200 md:pl-10",
            titleHidden ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
          )}
          style={{
            height: `calc(env(safe-area-inset-top, 0px) + ${STICKY_BAR_HEIGHT}px)`,
            paddingTop: "env(safe-area-inset-top, 0px)",
          }}
        >
          <p className="min-w-0 truncate font-display text-lg font-bold tracking-[-0.02em] text-white md:text-xl">
            {title}
          </p>
        </div>
      </div>
    ) : null}
    <header className="relative">
      <div className="relative h-[42vw] min-h-[220px] max-h-[400px] w-full overflow-hidden bg-surface-container-lowest">
        {backdrop ? (
          <ImageWithLoader
            src={backdrop}
            alt=""
            loading="eager"
            className="h-full w-full object-cover object-[center_25%]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-surface-container to-surface-container-lowest" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-surface-container-low/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-surface-container-low/70 via-transparent to-transparent" />
      </div>

      {/* Grid: mobile = poster+title row, then chips and actions full width.
          md+ = poster spans all rows; title, chips and actions stack beside it. */}
      <div className="relative -mt-28 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-4 gap-y-5 px-5 md:-mt-36 md:gap-x-8 md:gap-y-4 md:px-10">
        <div
          className={cx(
            "relative row-span-1 shrink-0 self-end overflow-hidden rounded-xl bg-surface-container-high shadow-[0_18px_40px_-12px_rgba(0,0,0,0.8)] ring-1 ring-white/10 md:row-span-3",
            posterShape === "portrait" ? "w-28 md:w-44" : "w-24 md:w-40",
            "aspect-[2/3]"
          )}
        >
          {poster ? (
            <ImageWithLoader src={poster} alt="" loading="eager" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-zinc-600">
              <Icon name={fallbackIcon} size={40} />
            </div>
          )}
        </div>

        <div className="min-w-0 self-end pb-1 md:pb-0">
          {eyebrowChips ? <div className="mb-3 flex flex-wrap items-center gap-2">{eyebrowChips}</div> : null}
          <h2
            ref={titleRef}
            id={titleId}
            className="font-display text-[26px] font-bold leading-[1.05] tracking-[-0.03em] text-white text-balance md:text-[44px]"
          >
            {title}
          </h2>
          {metaItems.length ? (
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-300">
              {metaItems.map((item, i) => (
                <span key={i} className="inline-flex items-center gap-2">
                  {i > 0 ? <span aria-hidden className="h-1 w-1 rounded-full bg-zinc-600" /> : null}
                  {item}
                </span>
              ))}
            </p>
          ) : null}
        </div>

        {chips ? (
          <div className="col-span-2 -mt-1 flex flex-wrap gap-1.5 md:col-span-1 md:col-start-2 md:mt-0">{chips}</div>
        ) : null}
        {actions ? (
          <div className="col-span-2 flex flex-wrap items-center gap-2.5 md:col-span-1 md:col-start-2 md:pt-1">{actions}</div>
        ) : null}
      </div>
    </header>
    </>
  );
}

/**
 * Two-column body: reading column + facts sidebar, collapsing to one column on mobile.
 * `full` renders below both columns at the modal's full width (grids, galleries).
 */
export function MediaBody({
  main,
  aside,
  full,
}: {
  main: React.ReactNode;
  aside?: React.ReactNode;
  full?: React.ReactNode;
}) {
  return (
    <div className="space-y-12 px-5 pt-9 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] md:px-10">
      <div className={cx("grid gap-10", aside ? "md:grid-cols-[minmax(0,1fr)_260px]" : "")}>
        <div className="min-w-0 space-y-10">{main}</div>
        {aside ? <aside className="space-y-5 md:pt-1">{aside}</aside> : null}
      </div>
      {full ? <div className="min-w-0 space-y-12">{full}</div> : null}
    </div>
  );
}

/** Label/value list for the sidebar (released, runtime, status, born…). */
export function FactList({ facts }: { facts: Array<{ label: string; value: React.ReactNode } | null | false | undefined> }) {
  const rows = facts.filter(Boolean) as Array<{ label: string; value: React.ReactNode }>;
  if (!rows.length) return null;
  return (
    <dl className={cx(insetSurfaceClasses, "divide-y divide-white/[0.06]")}>
      {rows.map((f) => (
        <div key={f.label} className="flex items-baseline justify-between gap-4 px-4 py-3">
          <dt className="text-[13px] text-zinc-400">{f.label}</dt>
          <dd className="text-right text-sm font-medium tabular-nums text-zinc-100">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Audience score: number-first, no ring. Renders nothing for unrated titles. */
export function ScoreBadge({ score, votes, source = "TMDB" }: { score?: number | null; votes?: number | null; source?: string }) {
  const has = typeof score === "number" && score > 0;
  if (!has) return null;
  return (
    <div className={cx(insetSurfaceClasses, "flex items-center gap-3.5 px-4 py-3.5")}>
      <Icon name="star" size={26} filled className="text-primary-container" />
      <div className="flex flex-col">
        <span className="font-display text-2xl font-bold leading-none tabular-nums text-white">
          {score!.toFixed(1)}
          <span className="ml-0.5 text-sm font-medium text-zinc-400">/10</span>
        </span>
        <span className="mt-1 text-xs text-zinc-400">
          {`${source}${votes ? ` · ${new Intl.NumberFormat("en", { notation: "compact" }).format(votes)} votes` : ""}`}
        </span>
      </div>
    </div>
  );
}

/** Skeleton matching MediaHero + MediaBody, used while a modal's data loads. */
export function MediaModalSkeleton({ posterShape = "poster" }: { posterShape?: "poster" | "portrait" } = {}) {
  return (
    <div role="status" aria-label="Loading">
      <div className="h-[42vw] min-h-[220px] max-h-[400px] w-full animate-pulse bg-surface-container" />
      <div className="relative -mt-28 flex items-end gap-4 px-5 md:-mt-36 md:gap-7 md:px-10">
        <Skeleton className={cx("aspect-[2/3] rounded-xl", posterShape === "portrait" ? "w-28 md:w-44" : "w-24 md:w-40")} />
        <div className="flex-1 space-y-3 pb-1">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
      <div className="flex gap-2.5 px-5 pt-6 md:px-10">
        <Skeleton className="h-11 w-40 rounded-xl" />
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div className="grid gap-10 px-5 py-9 md:grid-cols-[minmax(0,1fr)_260px] md:px-10">
        <div className="space-y-3">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    </div>
  );
}
