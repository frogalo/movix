"use client";

import { EmptyState, SectionHeading } from "@/components/ui";
import { PosterBadge, PosterCard, PosterGrid, PosterGridSkeleton } from "@/components/ui/PosterCard";
import { REACTION_EMOJI } from "@/components/ui/reactions";

interface TrackedShowsSectionProps {
  localShows: any[];
  showsPagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
  } | null;
  isLoadingMoreShows: boolean;
  setSelectedTvShowId: (id: number) => void;
  loading?: boolean;
}

export function TrackedShowsSection({
  localShows,
  showsPagination,
  isLoadingMoreShows,
  setSelectedTvShowId,
  loading = false,
}: TrackedShowsSectionProps) {
  return (
    <section className="space-y-6">
      <SectionHeading title="Tracked series" icon="live_tv" count={loading ? undefined : showsPagination?.totalItems || 0} />

      {loading ? (
        <PosterGridSkeleton count={6} />
      ) : localShows.length === 0 ? (
        <EmptyState
          icon="live_tv"
          title="No series tracked"
          body="Open any series and choose Track to follow new episodes here."
        />
      ) : (
        <div className="space-y-8">
          <PosterGrid>
            {localShows.map((show) => {
              const watchedCount = show.episodes?.filter((e: any) => e.isWatched).length || 0;
              const total = show.totalEpisodes || 0;
              const remaining = Math.max(0, total - watchedCount);
              const pct = total > 0 ? Math.min(100, Math.round((watchedCount / total) * 100)) : 0;
              return (
                <PosterCard
                  key={show.id}
                  title={show.title}
                  kind="tv"
                  image={show.posterPath ? `https://image.tmdb.org/t/p/w342${show.posterPath}` : null}
                  meta={
                    total > 0
                      ? remaining > 0
                        ? `${watchedCount} of ${total} watched`
                        : "All caught up"
                      : `${watchedCount} watched`
                  }
                  badge={
                    show.rating || show.vote ? (
                      <PosterBadge icon={show.rating ? "star" : undefined}>
                        {show.vote ? <span aria-hidden>{REACTION_EMOJI[show.vote]}</span> : null}
                        {show.rating ?? null}
                      </PosterBadge>
                    ) : undefined
                  }
                  footer={
                    total > 0 ? (
                      <div
                        className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]"
                        role="progressbar"
                        aria-label={`${show.title} progress`}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={`h-full rounded-full ${remaining > 0 ? "bg-media-tv" : "bg-success"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    ) : undefined
                  }
                  onSelect={() => setSelectedTvShowId(show.tmdbId)}
                />
              );
            })}
          </PosterGrid>

          {isLoadingMoreShows ? <PosterGridSkeleton count={6} /> : null}
        </div>
      )}
    </section>
  );
}
