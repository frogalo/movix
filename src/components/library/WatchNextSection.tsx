"use client";

import { VotingComponent } from "@/components/common/VotingComponent";
import { Button, Chip, EmptyState, Icon, SectionHeading, Surface, cx } from "@/components/ui";
import { MediaRow, MediaRowAction, MediaRowSkeleton } from "@/components/ui/MediaRow";

interface WatchNextSectionProps {
  localWatchNext: any[];
  finishedShows: any[];
  filteredWatchlistMovies: any[];
  watchNextLimit: number;
  setWatchNextLimit: React.Dispatch<React.SetStateAction<number>>;
  watchlistMoviesLimit: number;
  setWatchlistMoviesLimit: React.Dispatch<React.SetStateAction<number>>;
  isMarking: string | null;
  handleMarkWatched: (ep: any) => Promise<void>;
  setSelectedTvShowId: (id: number) => void;
  setSelectedMovie: (movie: any) => void;
  watchNextLoading?: boolean;
  watchlistMoviesLoading?: boolean;
  isVotingMovie: number | null;
  handleQuickVote: (movieId: number, vote: string | null, rating: number | null) => Promise<void>;
}

function getReleaseStatus(releaseDateStr?: string) {
  if (!releaseDateStr) return null;

  const parts = releaseDateStr.split("-");
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  const today = new Date();
  const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const releaseDate = new Date(year, month, day);

  const diffTime = releaseDate.getTime() - todayLocal.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return {
      text: "premieres today",
      type: "premiere"
    };
  } else if (diffDays > 0) {
    if (diffDays < 10) {
      return {
        text: `in ${diffDays} day${diffDays > 1 ? 's' : ''}`,
        type: "soon"
      };
    } else {
      const formattedDate = releaseDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
      return {
        text: formattedDate,
        type: "future"
      };
    }
  } else {
    const pastDays = Math.abs(diffDays);
    if (pastDays < 10) {
      return {
        text: `premiered ${pastDays} day${pastDays > 1 ? 's' : ''} ago`,
        type: "recent"
      };
    } else {
      return {
        text: "available now",
        type: "available"
      };
    }
  }
}

export function WatchNextSection({
  localWatchNext,
  finishedShows,
  filteredWatchlistMovies,
  watchNextLimit,
  setWatchNextLimit,
  watchlistMoviesLimit,
  setWatchlistMoviesLimit,
  isMarking,
  handleMarkWatched,
  setSelectedTvShowId,
  setSelectedMovie,
  watchNextLoading = false,
  watchlistMoviesLoading = false,
  isVotingMovie,
  handleQuickVote,
}: WatchNextSectionProps) {
  const isEverythingEmpty =
    !watchNextLoading && !watchlistMoviesLoading && localWatchNext.length === 0 && filteredWatchlistMovies.length === 0;

  const hasMovies = watchlistMoviesLoading || filteredWatchlistMovies.length > 0;
  const hasShows = watchNextLoading || localWatchNext.length > 0 || finishedShows.length > 0;

  const rows = [
    ...finishedShows.map((ep: any) => ({ showId: ep.showId, ep, isFinished: true })),
    ...localWatchNext
      .filter((we: any) => !finishedShows.some((fs: any) => fs.showId === we.showId))
      .map((ep: any) => ({ showId: ep.showId, ep, isFinished: false })),
  ].slice(0, watchNextLimit);

  return (
    <section className="space-y-6">
      <SectionHeading title="Watch next" icon="play_circle" />

      {isEverythingEmpty ? (
        <EmptyState
          icon="smart_display"
          title="Nothing queued up"
          body="Track a series or save a movie to your watchlist and your next watch lands here."
        />
      ) : (
        <div className="grid min-w-0 max-w-full gap-8 lg:grid-cols-12">
          {hasShows ? (
            <div className={cx("min-w-0 space-y-3", hasMovies ? "lg:col-span-8" : "lg:col-span-12")}>
              <SectionHeading title="New episodes" size="sm" as="h3" />
              {watchNextLoading ? (
                <div className="space-y-3">
                  <MediaRowSkeleton />
                  <MediaRowSkeleton />
                </div>
              ) : (
                <div className="space-y-3">
                  {rows.map(({ showId, ep, isFinished }) =>
                    isFinished ? (
                      <Surface key={showId} className="flex flex-col items-center gap-4 px-6 py-8 text-center">
                        <Icon name="verified" size={40} filled className="text-primary-container" />
                        <div>
                          <p className="font-display text-xl font-semibold text-white">Series finished</p>
                          <p className="mt-1 text-sm text-zinc-400">
                            You watched every episode of <span className="font-medium text-white">{ep.showTitle}</span>.
                          </p>
                        </div>
                        <dl className="flex gap-10">
                          <div>
                            <dd className="font-display text-2xl font-bold tabular-nums text-white">{ep.totalEpisodesWatched + 1}</dd>
                            <dt className="text-xs text-zinc-400">Episodes</dt>
                          </div>
                          <div>
                            <dd className="font-display text-2xl font-bold tabular-nums text-white">
                              {Math.round(((ep.totalWatchTimeMinutes || 0) + 45) / 60)}
                            </dd>
                            <dt className="text-xs text-zinc-400">Hours</dt>
                          </div>
                        </dl>
                      </Surface>
                    ) : (
                      <MediaRow
                        key={showId}
                        image={ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : null}
                        fallbackIcon="live_tv"
                        onSelect={() => setSelectedTvShowId(ep.tmdbId)}
                        label={`${ep.showTitle}, season ${ep.seasonNumber} episode ${ep.episodeNumber}`}
                        trailing={
                          ep.isFuture ? (
                            <div className="flex h-full w-full flex-col items-center justify-center text-center">
                              <span className="font-display text-xl font-bold leading-none tabular-nums text-white">{ep.daysUntil}</span>
                              <span className="mt-1 text-[11px] text-zinc-400">{ep.daysUntil === 1 ? "day" : "days"}</span>
                            </div>
                          ) : (
                            <MediaRowAction
                              icon="check"
                              label={`Mark ${ep.showTitle} S${ep.seasonNumber} E${ep.episodeNumber} as watched`}
                              loading={isMarking === showId}
                              onClick={() => handleMarkWatched(ep)}
                            />
                          )
                        }
                      >
                        <p className="truncate text-[13px] text-zinc-400">{ep.showTitle}</p>
                        <p className="flex items-baseline gap-2">
                          <span className="font-display text-lg font-semibold tabular-nums tracking-tight text-white">
                            S{String(ep.seasonNumber).padStart(2, "0")} · E{String(ep.episodeNumber).padStart(2, "0")}
                          </span>
                          {ep.remainingCount > 0 ? (
                            <span className="text-xs text-zinc-400">+{ep.remainingCount} more</span>
                          ) : null}
                        </p>
                        <div className="flex min-w-0 items-center gap-2">
                          {ep.isNew && !ep.isFuture ? <Chip tone="accent">New</Chip> : null}
                          {ep.isFuture ? <Chip tone="tv">Upcoming</Chip> : null}
                          <span className="truncate text-[13px] text-zinc-300">{ep.name}</span>
                        </div>
                      </MediaRow>
                    )
                  )}

                  {localWatchNext.length > watchNextLimit ? (
                    <div className="flex justify-center pt-2">
                      <Button size="sm" onClick={() => setWatchNextLimit((prev) => prev + 5)}>
                        Show more episodes
                      </Button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}

          {hasMovies ? (
            <div className={cx("min-w-0 space-y-3", hasShows ? "lg:col-span-4" : "lg:col-span-12")}>
              <SectionHeading title="Watchlist" size="sm" as="h3" />
              {watchlistMoviesLoading ? (
                <div className="space-y-3">
                  <MediaRowSkeleton imageShape="poster" />
                  <MediaRowSkeleton imageShape="poster" />
                  <MediaRowSkeleton imageShape="poster" />
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredWatchlistMovies.slice(0, watchlistMoviesLimit).map((m) => {
                    const status = getReleaseStatus(m.release_date);
                    return (
                      <MediaRow
                        key={m.id}
                        imageShape="poster"
                        image={m.poster_path ? `https://image.tmdb.org/t/p/w185${m.poster_path}` : null}
                        onSelect={() => setSelectedMovie(m)}
                        label={m.title}
                        trailing={
                          <VotingComponent
                            vote={null}
                            rating={null}
                            onVoteChange={(vote) => handleQuickVote(m.id, vote, null)}
                            onRatingChange={(rating) => handleQuickVote(m.id, null, rating)}
                            isActionInProgress={isVotingMovie === m.id}
                            label={m.title}
                            iconOnly={true}
                            hasCustomColors={true}
                            className="h-full w-full"
                            buttonClassName="h-full w-full justify-center text-zinc-300 hover:bg-primary-container hover:text-on-primary-fixed"
                          />
                        }
                      >
                        <p className="truncate text-[15px] font-medium text-white transition-colors group-hover:text-primary-fixed">
                          {m.title}
                        </p>
                        <p className="text-[13px] text-zinc-400">
                          {m.release_date ? new Date(m.release_date).getFullYear() : "Release date TBA"}
                        </p>
                        {status ? (
                          <p className="flex items-center gap-1.5 text-xs text-zinc-300">
                            <span
                              aria-hidden
                              className={cx(
                                "h-1.5 w-1.5 shrink-0 rounded-full",
                                status.type === "premiere" && "bg-primary-container",
                                status.type === "soon" && "bg-media-tv",
                                status.type === "future" && "bg-zinc-500",
                                status.type === "recent" && "bg-success",
                                status.type === "available" && "bg-zinc-600"
                              )}
                            />
                            {status.text.charAt(0).toUpperCase() + status.text.slice(1)}
                          </p>
                        ) : null}
                      </MediaRow>
                    );
                  })}

                  {filteredWatchlistMovies.length > watchlistMoviesLimit ? (
                    <div className="flex justify-center pt-2">
                      <Button size="sm" onClick={() => setWatchlistMoviesLimit((prev) => prev + 5)}>
                        Show more movies
                      </Button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
