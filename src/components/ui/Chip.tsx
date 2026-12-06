import { cx } from "./cx";
import { Icon } from "./Icon";

export type ChipTone = "neutral" | "accent" | "movie" | "tv" | "game" | "success" | "danger";

const tones: Record<ChipTone, string> = {
  neutral: "border-white/10 bg-white/[0.05] text-zinc-300",
  accent: "border-primary-container/25 bg-primary-container/10 text-primary-fixed",
  movie: "border-media-movie/25 bg-media-movie/10 text-primary-fixed",
  tv: "border-media-tv/25 bg-media-tv/10 text-secondary",
  game: "border-media-game/25 bg-media-game/10 text-media-game",
  success: "border-success/25 bg-success/10 text-success",
  danger: "border-error/25 bg-error/10 text-error",
};

/** Small metadata pill: genres, media type, status. Not interactive. */
export function Chip({
  children,
  tone = "neutral",
  icon,
  className,
}: {
  children: React.ReactNode;
  tone?: ChipTone;
  icon?: string;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {icon ? <Icon name={icon} size={14} filled /> : null}
      {children}
    </span>
  );
}
