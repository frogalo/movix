"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import { toast } from "@/lib/toast";
import { buttonClasses } from "@/components/ui/Button";
import { ScorePicker } from "@/components/ui/ScorePicker";

const EMOTIONS = [
  { value: "love", emoji: "😍", label: "Love" },
  { value: "good", emoji: "😄", label: "Good" },
  { value: "wow", emoji: "😮", label: "Wow" },
  { value: "sad", emoji: "😢", label: "Sad" },
  { value: "angry", emoji: "😡", label: "Angry" },
  { value: "funny", emoji: "😂", label: "Funny" },
];

interface VotingComponentProps {
  vote: string | null;
  rating: number | null;
  onVoteChange: (vote: string | null) => void;
  onRatingChange: (rating: number | null) => void;
  isActionInProgress?: boolean;
  label?: string;
  className?: string;
  buttonClassName?: string;
  iconOnly?: boolean;
  hasCustomColors?: boolean;
}

export function VotingComponent({
  vote,
  rating,
  onVoteChange,
  onRatingChange,
  isActionInProgress = false,
  label = "Item",
  className,
  buttonClassName,
  iconOnly = false,
  hasCustomColors = false,
}: VotingComponentProps) {
  const [showDrawer, setShowDrawer] = useState(false);
  const [showDesktopPopover, setShowDesktopPopover] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: "above" as "above" | "below" });
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateCoords = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const popoverWidth = 290;
      let left = rect.left + (rect.width / 2) - (popoverWidth / 2);
      
      // Horizontal viewport bounds check (minimum 16px padding from borders)
      if (typeof window !== "undefined") {
        left = Math.max(16, Math.min(window.innerWidth - popoverWidth - 16, left));
      }

      // Anchor scrolled out of view (e.g. inside a modal): don't leave the
      // popover floating over unrelated content.
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        setShowDesktopPopover(false);
        return;
      }

      // Prefer above; flip below when the popover would run off the top.
      const gap = 12;
      const height = popoverRef.current?.offsetHeight ?? 340;
      const fitsAbove = rect.top - gap - height >= 16;
      const fitsBelow = rect.bottom + gap + height <= window.innerHeight - 16;
      const placement = fitsAbove || !fitsBelow && rect.top > window.innerHeight - rect.bottom ? "above" : "below";

      setCoords({
        top: placement === "above" ? rect.top - gap : rect.bottom + gap,
        left,
        placement,
      });
    }
  };

  useEffect(() => {
    if (showDesktopPopover) {
      updateCoords();
      // Re-place once the popover has rendered and its real height is known.
      requestAnimationFrame(updateCoords);
      window.addEventListener("scroll", updateCoords, true);
      window.addEventListener("resize", updateCoords);
    }
    return () => {
      window.removeEventListener("scroll", updateCoords, true);
      window.removeEventListener("resize", updateCoords);
    };
  }, [showDesktopPopover]);

  // Close desktop popover on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        const target = event.target as HTMLElement;
        if (!target.closest(".portal-popover")) {
          setShowDesktopPopover(false);
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Escape closes the picker first, before any dialog underneath reacts.
  useEffect(() => {
    if (!showDesktopPopover && !showDrawer) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setShowDesktopPopover(false);
      setShowDrawer(false);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [showDesktopPopover, showDrawer]);

  const activeEmotion = EMOTIONS.find((e) => e.value === vote);

  // Trigger modal sheet for mobile, or popover inline for desktop
  const handleOpen = () => {
    if (window.innerWidth < 768) {
      setShowDrawer(true);
    } else {
      setShowDesktopPopover(!showDesktopPopover);
    }
  };

  const clearAllRatings = () => {
    const previousVote = vote;
    const previousRating = rating;
    onVoteChange(null);
    onRatingChange(null);
    toast("Removed your reaction and rating", "info", {
      label: "Undo",
      onClick: () => {
        if (previousVote) onVoteChange(previousVote);
        if (previousRating) onRatingChange(previousRating);
      },
    });
    setShowDrawer(false);
    setShowDesktopPopover(false);
  };

  const pickerContent = (
    <div className="flex flex-col gap-5 text-white">
      {/* Reactions Section */}
      <div>
        <div className="mb-2.5 text-left text-[13px] font-medium text-zinc-400">Reaction</div>
        <div className="grid grid-cols-6 gap-1.5">
          {EMOTIONS.map((emotion) => {
            const isSelected = vote === emotion.value;
            return (
              <button
                key={emotion.value}
                onClick={(e) => {
                  e.stopPropagation();
                  onVoteChange(isSelected ? null : emotion.value);
                  if (window.innerWidth >= 768) setShowDesktopPopover(false);
                }}
                title={emotion.label}
                aria-label={emotion.label}
                aria-pressed={isSelected}
                className={`flex h-11 w-full items-center justify-center rounded-xl border text-2xl transition-[background-color,border-color,transform] duration-200 hover:scale-110 cursor-pointer touch-manipulation ${
                  isSelected
                    ? "border-primary-container/60 bg-primary-container/15"
                    : "border-white/[0.06] bg-white/[0.04] hover:bg-white/[0.08]"
                }`}
              >
                <span aria-hidden>{emotion.emoji}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ratings Section */}
      <div>
        <div className="mb-2.5 flex items-baseline justify-between text-[13px] font-medium text-zinc-400">
          <span>Score</span>
          {rating ? <span className="tabular-nums text-primary-fixed">{rating}/10</span> : null}
        </div>
        <ScorePicker
          value={rating}
          onChange={(val) => {
            onRatingChange(val);
            if (window.innerWidth >= 768) setShowDesktopPopover(false);
          }}
        />
      </div>

      {(vote !== null || rating !== null) && (
        <button
          type="button"
          onClick={clearAllRatings}
          className={buttonClasses({ variant: "ghost", size: "sm", block: true, className: "text-zinc-400 hover:text-error" })}
        >
          <span aria-hidden className="material-symbols-outlined text-[16px]">close</span>
          Clear reaction & score
        </button>
      )}
    </div>
  );

  return (
    <div className={`relative inline-flex items-center ${className || ""}`} ref={containerRef}>
      {/* Redesigned Integrated Button Pill */}
      <button
        onClick={handleOpen}
        disabled={isActionInProgress}
        aria-haspopup="dialog"
        aria-expanded={showDesktopPopover || showDrawer}
        aria-label={
          iconOnly
            ? rating
              ? `Your rating: ${rating} out of 10. Change rating`
              : activeEmotion
                ? `Your reaction: ${activeEmotion.label}. Change reaction`
                : `Rate & react to this ${label.toLowerCase()}`
            : undefined
        }
        className={
          hasCustomColors
            ? `flex items-center gap-1.5 font-semibold transition-colors cursor-pointer touch-manipulation shrink-0 ${buttonClassName || ""}`
            : buttonClasses({
                variant: "secondary",
                size: "md",
                className: `${buttonClassName || ""} ${
                  vote || rating ? "border-primary-container/40 bg-primary-container/10 text-primary-fixed hover:bg-primary-container/15" : ""
                }`,
              })
        }
      >
        <span className="flex items-center gap-1">
          {activeEmotion ? (
            <span className={iconOnly ? "text-xl md:text-2xl" : "text-sm"}>{activeEmotion.emoji}</span>
          ) : (
            <span aria-hidden className={`material-symbols-outlined leading-none ${iconOnly ? 'text-[24px] md:text-[28px]' : 'text-[18px]'}`} style={rating ? { fontVariationSettings: "'FILL' 1" } : {}}>
              star
            </span>
          )}
          {!iconOnly && (
            <span>
              {rating ? `${rating}/10` : activeEmotion ? activeEmotion.label : "Rate"}
            </span>
          )}
        </span>
      </button>

      {/* Desktop Inline Popover & Mobile Drawer Portals */}
      {mounted && typeof document !== "undefined" && createPortal(
        <>
          <AnimatePresence>
            {showDesktopPopover && (
              <motion.div
                ref={popoverRef}
                initial={{ opacity: 0, y: coords.placement === "above" ? 10 : -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.placement === "above" ? 10 : -10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                transformTemplate={({ scale, y }) =>
                  `${coords.placement === "above" ? "translateY(-100%) " : ""}scale(${scale || 1}) translateY(${y || "0px"})`
                }
                style={{
                  position: "fixed",
                  top: `${coords.top}px`,
                  left: `${coords.left}px`,
                }}
                role="dialog"
                aria-label={`Rate & react: ${label}`}
                className="portal-popover z-[999] hidden w-[290px] rounded-2xl border border-white/[0.08] bg-surface-container-high p-4 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.8)] md:block"
              >
                <div className="mb-4 font-display text-[15px] font-semibold text-white">Rate this {label.toLowerCase()}</div>
                {pickerContent}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showDrawer && (
              <>
                {/* Backdrop Overlay */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowDrawer(false)}
                  className="fixed inset-0 z-[999] md:hidden bg-black/75 backdrop-blur-sm"
                />
                {/* Bottom Sheet Drawer */}
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", damping: 30, stiffness: 300 }}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="rate-sheet-title"
                  className="fixed bottom-0 left-0 right-0 z-[1000] max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain md:hidden rounded-t-[28px] border-t border-white/[0.08] bg-surface-container-high px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] pt-3 shadow-2xl"
                >
                  {/* Drag Handle indicator */}
                  <button
                    type="button"
                    onClick={() => setShowDrawer(false)}
                    aria-label="Close"
                    className="mx-auto mb-3 flex h-6 w-16 items-center justify-center"
                  >
                    <span className="h-1.5 w-12 rounded-full bg-white/15" />
                  </button>
                  <div id="rate-sheet-title" className="mb-5 font-display text-lg font-semibold text-white">
                    Rate this {label.toLowerCase()}
                  </div>
                  {pickerContent}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </>,
        document.body
      )}
    </div>
  );
}
