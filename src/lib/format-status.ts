import type { ChipTone } from "@/components/ui/Chip";

export interface FormattedStatus {
  label: string;
  tone: ChipTone;
  colorClass: string;
  bgClass: string;
}

const TONE_CLASSES: Record<ChipTone, { colorClass: string; bgClass: string }> = {
  neutral: { colorClass: "text-zinc-300", bgClass: "bg-white/[0.05] text-zinc-300 border border-white/10" },
  accent: { colorClass: "text-primary-fixed", bgClass: "bg-primary-container/10 text-primary-fixed border border-primary-container/25" },
  movie: { colorClass: "text-primary-fixed", bgClass: "bg-media-movie/10 text-primary-fixed border border-media-movie/25" },
  tv: { colorClass: "text-secondary", bgClass: "bg-media-tv/10 text-secondary border border-media-tv/25" },
  game: { colorClass: "text-media-game", bgClass: "bg-media-game/10 text-media-game border border-media-game/25" },
  success: { colorClass: "text-success", bgClass: "bg-success/10 text-success border border-success/25" },
  danger: { colorClass: "text-error", bgClass: "bg-error/10 text-error border border-error/25" },
};

function make(label: string, tone: ChipTone): FormattedStatus {
  return { label, tone, ...TONE_CLASSES[tone] };
}

export function formatTvStatus(status: string | null | undefined): FormattedStatus {
  const normalized = (status || "").toLowerCase().trim();

  switch (normalized) {
    case "continuing":
    case "watching":
      return make("Watching", "tv");
    case "up_to_date":
    case "up to date":
    case "uptodate":
      return make("Up to date", "success");
    case "completed":
      return make("Completed", "success");
    case "plan_to_watch":
    case "plan to watch":
    case "plantowatch":
      return make("Plan to watch", "neutral");
    case "dropped":
      return make("Dropped", "danger");
    case "not_started_yet":
    case "not_started":
    case "not started":
      return make("Not started", "neutral");
    case "ended":
      return make("Ended", "neutral");
    case "canceled":
    case "cancelled":
      return make("Canceled", "danger");
    case "returning_series":
    case "returning series":
      return make("Returning series", "tv");
    case "in_production":
    case "in production":
      return make("In production", "accent");
    default: {
      const label = normalized
        ? normalized.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())
        : "Tracked";
      return make(label, "tv");
    }
  }
}
