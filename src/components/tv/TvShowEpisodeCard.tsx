"use client";

import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { VotingComponent } from "@/components/common/VotingComponent";
import { Button, Chip, Icon, cx } from "@/components/ui";

export type EpisodeProgress = {
  id: number;
  name: string;
  episode_number: number;
  overview: string;
  still_path: string | null;
  air_date: string | null;
  isWatched: boolean;
  watchedAt: string | null;
  rating: number | null;
  vote: string | null;
};

interface TvShowEpisodeCardProps {
  ep: EpisodeProgress;
  isLoggedIn: boolean;
  isActionInProgress: boolean;
  handleEpisodeWatchToggle: (episode: EpisodeProgress) => Promise<void>;
  handleEpisodeVote: (episode: EpisodeProgress, vote: string | null) => Promise<void>;
  handleEpisodeRating: (episode: EpisodeProgress, rating: number | null) => Promise<void>;
  isHighlighted?: boolean;
}

function airInfo(airDate: string | null) {
  if (!airDate) return { future: false, label: null as string | null, days: 0 };
  const d = new Date(airDate);
  const today = new Date();
  d.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((d.getTime() - today.getTime()) / 86_400_000);
  return {
    future: days > 0,
    days,
    label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
  };
}

/** One episode row: still, number + title, air date, overview, watch + rate actions. */
export function TvShowEpisodeCard({
  ep,
  isLoggedIn,
  isActionInProgress,
  handleEpisodeWatchToggle,
  handleEpisodeVote,
  handleEpisodeRating,
  isHighlighted = false,
}: TvShowEpisodeCardProps) {
  const air = airInfo(ep.air_date);
  const canWatch = isLoggedIn && (!air.future || ep.isWatched);

  return (
    <article
      id={`episode-card-${ep.episode_number}`}
      className={cx(
        "flex flex-col gap-4 rounded-2xl border p-3 transition-colors duration-200 sm:flex-row",
        isHighlighted
          ? "border-primary-container/50 bg-primary-container/[0.06]"
          : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04]"
      )}
    >
      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-surface-container-high sm:w-44">
        {ep.still_path ? (
          <ImageWithLoader
            src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
            alt=""
            className={cx("h-full w-full object-cover", ep.isWatched && "opacity-60")}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Icon name="movie" size={28} />
          </div>
        )}
        {ep.isWatched ? (
          <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary-container text-on-primary-fixed">
            <Icon name="check" size={16} />
            <span className="sr-only">Watched</span>
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:py-1">
        <div className="flex items-baseline gap-2">
          <span className="shrink-0 text-sm font-semibold tabular-nums text-zinc-400">{ep.episode_number}.</span>
          <h4 className="line-clamp-1 font-display text-[15px] font-semibold text-white">
            {ep.name || `Episode ${ep.episode_number}`}
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {air.future ? (
            <Chip tone="tv" icon="schedule">
              In {air.days} day{air.days > 1 ? "s" : ""}
            </Chip>
          ) : (
            <span className="text-xs text-zinc-400">{air.label ?? "Air date unknown"}</span>
          )}
        </div>
        {ep.overview ? (
          <p className="line-clamp-2 text-[13px] leading-relaxed text-zinc-400" title={ep.overview}>
            {ep.overview}
          </p>
        ) : null}

        {isLoggedIn && (canWatch || ep.isWatched) ? (
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            {canWatch ? (
              <Button
                size="sm"
                icon={ep.isWatched ? "check_circle" : "radio_button_unchecked"}
                iconFilled={ep.isWatched}
                onClick={() => handleEpisodeWatchToggle(ep)}
                disabled={isActionInProgress}
                aria-pressed={ep.isWatched}
                aria-label={`${ep.isWatched ? "Unmark" : "Mark"} episode ${ep.episode_number} as watched`}
                className={ep.isWatched ? "border-primary-container/40 bg-primary-container/10 text-primary-fixed" : undefined}
              >
                {ep.isWatched ? "Watched" : "Mark watched"}
              </Button>
            ) : null}
            {ep.isWatched ? (
              <VotingComponent
                vote={ep.vote}
                rating={ep.rating}
                onVoteChange={(v) => handleEpisodeVote(ep, v)}
                onRatingChange={(r) => handleEpisodeRating(ep, r)}
                isActionInProgress={isActionInProgress}
                label={`Episode ${ep.episode_number}`}
                buttonClassName="h-9! rounded-lg! px-3.5! text-[13px]!"
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
