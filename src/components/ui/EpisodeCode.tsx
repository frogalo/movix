/** S01E04-style episode badge. One style everywhere an episode is named. */
export function EpisodeCode({ season, episode, code }: { season?: number; episode?: number; code?: string }) {
  const text =
    code ??
    `S${String(season ?? 0).padStart(2, "0")}E${String(episode ?? 0).padStart(2, "0")}`;
  return (
    <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-media-tv/15 px-1.5 text-xs font-semibold tabular-nums text-secondary">
      {text}
    </span>
  );
}
