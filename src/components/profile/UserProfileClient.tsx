"use client";

import { EpisodeCode } from "@/components/ui/EpisodeCode";
import { useState, useEffect } from "react";
import { Button, SectionHeading } from "@/components/ui";
import { MediaRow } from "@/components/ui/MediaRow";
import { PosterBadge, PosterCard, PosterGrid } from "@/components/ui/PosterCard";
import { REACTION_EMOJI, REACTION_LABEL } from "@/components/ui/reactions";
import { MovieModal } from "@/components/movie/MovieModal";
import { TvShowModal } from "@/components/tv/TvShowModal";
import { formatTvStatus } from "@/lib/format-status";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w300";

export type RatedMovie = {
  movieId: number;
  rating: number | null;
  vote: string | null;
  updatedAt: string | Date;
  title?: string;
  posterPath?: string | null;
};

export type WatchedEpisode = {
  seasonNumber: number;
  episodeNumber: number;
  name: string | null;
  watchedAt: string | Date | null;
  show: {
    id?: string;
    tvdbId?: number;
    tmdbId?: number | null;
    title: string;
    posterPath: string | null;
  };
};

export type TrackedShow = {
  id: string;
  tvdbId: number;
  tmdbId: number | null;
  title: string;
  status: string;
  isFavorite: boolean;
  posterPath: string | null;
  backdropPath?: string | null;
  rating: number | null;
  vote: string | null;
  watchedCount?: number;
};

import { Movie } from "@/components/home/TrendingMoviesCarousel";

type LibraryEntry = {
  movieId: number;
  rating?: number | null;
};

interface UserProfileClientProps {
  userId: string;
  ratingsData: RatedMovie[];
  movieInfoMap: Record<number, { posterPath: string | null; title: string }>;
  watchedEpisodesData: WatchedEpisode[];
  initialTvShows: TrackedShow[];
  totalTvShowsCount: number;
}

export function UserProfileClient({
  userId,
  ratingsData,
  movieInfoMap,
  watchedEpisodesData,
  initialTvShows,
  totalTvShowsCount,
}: UserProfileClientProps) {
  // Modal states
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  const [selectedShowId, setSelectedShowId] = useState<string | number | null>(null);
  const [isTvModalOpen, setIsTvModalOpen] = useState(false);

  // User library for MovieModal actions
  const [userLibrary, setUserLibrary] = useState<{ watchlists: LibraryEntry[]; ratings: LibraryEntry[] }>({
    watchlists: [],
    ratings: [],
  });

  const fetchUserLibrary = async () => {
    try {
      const res = await fetch("/api/user/library");
      if (res.ok) {
        const data = await res.json();
        setUserLibrary({
          watchlists: data.watchlists || [],
          ratings: data.ratings || [],
        });
      }
    } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchUserLibrary();
  }, []);

  // Tracked shows pagination state
  const [tvShows, setTvShows] = useState<TrackedShow[]>(initialTvShows);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialTvShows.length < totalTvShowsCount);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const handleMovieClick = (movieId: number) => {
    const info = movieInfoMap[movieId];
    setSelectedMovie({
      id: movieId,
      title: info?.title || `Movie #${movieId}`,
      poster_path: info?.posterPath || "",
      overview: "",
      vote_average: 0,
      vote_count: 0,
    });
  };

  const handleShowClick = (showIdOrTvdbId: string | number) => {
    setSelectedShowId(showIdOrTvdbId);
    setIsTvModalOpen(true);
  };

  const handleLoadMoreShows = async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);

    try {
      const nextPage = page + 1;
      const res = await fetch(`/api/user/${userId}/tracked-shows?page=${nextPage}&limit=12`);
      if (res.ok) {
        const data = await res.json();
        setTvShows((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const newUniqueShows = data.shows.filter((s: TrackedShow) => !existingIds.has(s.id));
          return [...prev, ...newUniqueShows];
        });
        setPage(nextPage);
        setHasMore(data.hasMore);
      }
    } catch (error) {
      console.error("Failed to load more tracked shows:", error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const epCode = (season: number, episode: number) =>
    `S${season.toString().padStart(2, "0")} E${episode.toString().padStart(2, "0")}`;

  return (
    <div className="space-y-16">
      {ratingsData.length > 0 && (
        <section className="space-y-6">
          <SectionHeading title="Latest ratings" icon="star" count={Math.min(ratingsData.length, 12)} />
          <PosterGrid>
            {ratingsData.slice(0, 12).map((r, idx) => {
              const info = movieInfoMap[r.movieId];
              const title = info?.title ?? `Movie #${r.movieId}`;
              return (
                <PosterCard
                  key={idx}
                  kind="movie"
                  title={title}
                  image={info?.posterPath ? TMDB_IMAGE_BASE + info.posterPath : null}
                  onSelect={() => handleMovieClick(r.movieId)}
                  badge={r.rating ? <PosterBadge icon="star">{r.rating}</PosterBadge> : undefined}
                  meta={r.vote && REACTION_LABEL[r.vote] ? `${REACTION_EMOJI[r.vote]} ${REACTION_LABEL[r.vote]}` : undefined}
                />
              );
            })}
          </PosterGrid>
        </section>
      )}

      {watchedEpisodesData.length > 0 && (
        <section className="space-y-6">
          <SectionHeading title="Recently watched episodes" icon="live_tv" />
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {watchedEpisodesData.map((ep, idx) => {
              const targetShowId = ep.show.id || ep.show.tvdbId || ep.show.tmdbId;
              return (
                <MediaRow
                  key={idx}
                  imageShape="poster"
                  fallbackIcon="live_tv"
                  image={ep.show.posterPath ? TMDB_IMAGE_BASE + ep.show.posterPath : null}
                  onSelect={targetShowId ? () => handleShowClick(targetShowId) : undefined}
                  label={`Open ${ep.show.title}`}
                >
                  <p className="truncate font-semibold text-white transition-colors group-hover:text-primary-fixed">
                    {ep.show.title}
                  </p>
                  <p className="flex min-w-0 items-center gap-2 text-sm text-zinc-400">
                    <EpisodeCode code={epCode(ep.seasonNumber, ep.episodeNumber)} />
                    {ep.name && <span className="truncate">{ep.name}</span>}
                  </p>
                  {ep.watchedAt && (
                    <p className="text-xs text-zinc-400">
                      Watched{" "}
                      {new Date(ep.watchedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </MediaRow>
              );
            })}
          </div>
        </section>
      )}

      {tvShows.length > 0 && (
        <section className="space-y-6">
          <SectionHeading title="Tracked series" icon="live_tv" count={totalTvShowsCount} />
          <PosterGrid>
            {tvShows.map((show, idx) => {
              const targetShowId = show.id || show.tvdbId || show.tmdbId;
              return (
                <PosterCard
                  key={show.id || idx}
                  kind="tv"
                  title={show.title}
                  image={show.posterPath ? TMDB_IMAGE_BASE + show.posterPath : null}
                  onSelect={targetShowId ? () => handleShowClick(targetShowId) : undefined}
                  badge={
                    show.rating ? (
                      <PosterBadge icon="star">{show.rating}</PosterBadge>
                    ) : show.isFavorite ? (
                      <PosterBadge icon="favorite">Fav</PosterBadge>
                    ) : undefined
                  }
                  meta={formatTvStatus(show.status).label}
                />
              );
            })}
          </PosterGrid>

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <Button icon="expand_more" loading={isLoadingMore} onClick={handleLoadMoreShows}>
                Show more ({totalTvShowsCount - tvShows.length} left)
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Modals */}
      <MovieModal
        movie={selectedMovie}
        isOpen={!!selectedMovie}
        onClose={() => setSelectedMovie(null)}
        userLibrary={userLibrary}
        onLibraryUpdate={fetchUserLibrary}
      />

      <TvShowModal
        showId={selectedShowId}
        isOpen={isTvModalOpen}
        onClose={() => setIsTvModalOpen(false)}
      />
    </div>
  );
}
