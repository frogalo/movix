"use client";

import { Movie } from './TrendingMoviesCarousel';
import { Button, EmptyState, SectionHeading, cx } from '@/components/ui';
import { FilterChip, FilterRow } from '@/components/ui/FilterChip';
import { PageHeader } from '@/components/ui/PageShell';
import { PosterBadge, PosterCard, PosterGrid } from '@/components/ui/PosterCard';
import { mutate, toast } from '@/lib/toast';

interface TopRatedMoviesCarouselProps {
  movies: Movie[];
  onMovieSelect: (movie: Movie) => void;
  isGrid?: boolean;
  userLibrary?: { watchlists: any[], ratings: any[], tvShows?: any[] };
  onLoadMore?: () => void;
  showMovies: boolean;
  showTv: boolean;
  onToggleMovies: () => void;
  onToggleTv: () => void;
  onLibraryUpdate?: () => void;
  activeGenres: string[];
  activeDecades: string[];
  onToggleGenre: (genre: string) => void;
  onToggleDecade: (decade: string) => void;
  onResetFilters: () => void;
  hideFewVotes: boolean;
  onToggleHideFewVotes: () => void;
}

const GENRE_MAP: { [key: string]: number[] } = {
  "Action": [28, 10759],
  "Animation": [16],
  "Comedy": [35],
  "Drama": [18],
  "Sci-Fi / Fantasy": [878, 14, 10765],
  "Thriller / Mystery": [53, 9648],
  "Romance": [10749]
};

export function TopRatedMoviesCarousel({
  movies,
  onMovieSelect,
  isGrid = false,
  userLibrary,
  showMovies,
  showTv,
  onToggleMovies,
  onToggleTv,
  onLibraryUpdate,
  activeGenres,
  activeDecades,
  onToggleGenre,
  onToggleDecade,
  onResetFilters,
  hideFewVotes,
  onToggleHideFewVotes,
}: TopRatedMoviesCarouselProps) {
  const getRatingGroup = (rating: number) => {
    return Math.floor(rating / 0.5);
  };

  const getRatingGroupLabel = (ratingGroup: number) => {
    const percentage = ratingGroup * 5;
    const low = (ratingGroup * 0.5).toFixed(1);
    const high = (ratingGroup * 0.5 + 0.5).toFixed(1);
    return ratingGroup >= 20 ? "Rated 10" : `Rated ${low}–${high}`;
  };

  // Group movies by rating group (every 0.5 points)
  const groupedMovies: { [key: number]: Movie[] } = {};
  movies.forEach(movie => {
    const group = getRatingGroup(movie.vote_average);
    if (!groupedMovies[group]) {
      groupedMovies[group] = [];
    }
    groupedMovies[group].push(movie);
  });

  const sortedGroups = Object.keys(groupedMovies)
    .map(Number)
    .sort((a, b) => b - a);

  // Map each movie ID to its global index in the overall sorted list
  const globalIndexMap = new Map<number, number>();
  movies.forEach((m, idx) => {
    globalIndexMap.set(m.id, idx);
  });

  const handleWatchlist = async (movie: Movie) => {
    try {
      await mutate("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId: movie.id }),
      });
      if (onLibraryUpdate) onLibraryUpdate();
    } catch (error) {
      console.error("Watchlist toggle failed", error);
      toast("Couldn't update your watchlist. Try again.", "error");
    }
  };

  const handleTvTrack = async (movie: Movie) => {
    const isTracked = userLibrary?.tvShows?.some(s => s.tmdbId === movie.id);
    try {
      if (isTracked) {
        const trackedShow = userLibrary?.tvShows?.find(s => s.tmdbId === movie.id);
        const tvdbId = trackedShow ? trackedShow.tvdbId : movie.id;
        await mutate(`/api/tv?tvdbId=${tvdbId}`, {
          method: "DELETE",
        });
      } else {
        await mutate("/api/tv", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tvdbId: movie.id,
            tmdbId: movie.id,
            title: movie.name || movie.title || "Unknown Show",
            status: "watching",
            posterPath: movie.poster_path,
            backdropPath: movie.backdrop_path,
          }),
        });
      }
      if (onLibraryUpdate) onLibraryUpdate();
    } catch (error) {
      console.error("TV Track toggle failed", error);
      toast("Couldn't update tracking. Try again.", "error");
    }
  };

  const renderMovieCard = (movie: Movie) => {
    const title = movie.title || movie.name || "Untitled";
    const releaseDate = movie.release_date || movie.first_air_date || "";
    const isTv = movie.media_type === "tv" || (!movie.title && !!movie.name);
    const userRating = userLibrary?.ratings?.find((r) => r.movieId === movie.id)?.rating;
    const inWatchlist = !isTv && userLibrary?.watchlists?.some((w) => w.movieId === movie.id) && !userRating;
    const isTrackedTv = isTv && userLibrary?.tvShows?.some((s) => s.tmdbId === movie.id);
    const isInflated = movie.vote_average >= 8.0 && movie.vote_count > 0 && movie.vote_count < 1000;
    const year = releaseDate ? new Date(releaseDate).getFullYear() : null;

    return (
      <PosterCard
        infoOnHover
        key={movie.id}
        title={title}
        kind={isTv ? "tv" : "movie"}
        image={movie.poster_path ? `https://image.tmdb.org/t/p/w342${movie.poster_path}` : null}
        badge={
          <PosterBadge icon="star">{movie.vote_average ? movie.vote_average.toFixed(1) : "—"}</PosterBadge>
        }
        meta={
          <>
            {year ?? "—"}
            {userRating ? <span className="text-primary-fixed"> · You {userRating}</span> : null}
            {isInflated ? <span title="Fewer than 1,000 votes"> · Few votes</span> : null}
          </>
        }
        footer={
          isTv ? (
            <Button
              size="sm"
              variant="ghost"
              icon={isTrackedTv ? "check" : "add"}
              className={cx("-ml-2 h-8 px-2", isTrackedTv && "text-secondary")}
              onClick={(e) => {
                e.stopPropagation();
                handleTvTrack(movie);
              }}
            >
              {isTrackedTv ? "Tracking" : "Track"}
            </Button>
          ) : !userRating ? (
            <Button
              size="sm"
              variant="ghost"
              icon={inWatchlist ? "bookmark_added" : "bookmark"}
              iconFilled={!!inWatchlist}
              className={cx("-ml-2 h-8 px-2", inWatchlist && "text-primary-fixed")}
              onClick={(e) => {
                e.stopPropagation();
                handleWatchlist(movie);
              }}
            >
              {inWatchlist ? "In watchlist" : "Watchlist"}
            </Button>
          ) : undefined
        }
        onSelect={() => onMovieSelect(movie)}
      />
    );
  };

  return (
    <section className="relative z-20 w-full">
      <PageHeader
        title="Top rated"
        description="The highest-scored movies and series on TMDB, grouped by score."
        actions={
          <>
            <FilterChip selected={showMovies} onClick={onToggleMovies} icon="movie">
              Movies
            </FilterChip>
            <FilterChip selected={showTv} onClick={onToggleTv} icon="live_tv">
              Series
            </FilterChip>
            <FilterChip selected={hideFewVotes} onClick={onToggleHideFewVotes} icon="filter_alt">
              Hide few votes
            </FilterChip>
          </>
        }
        className="mb-6 md:mb-8"
      />

      <div className="mb-10 flex flex-col gap-3">
        <FilterRow label="Genre">
          {["All Genres", ...Object.keys(GENRE_MAP)].map((genre) => (
            <FilterChip key={genre} selected={activeGenres.includes(genre)} onClick={() => onToggleGenre(genre)}>
              {genre === "All Genres" ? "All" : genre}
            </FilterChip>
          ))}
        </FilterRow>
        <FilterRow label="Decade">
          {["All Decades", "2020s", "2010s", "2000s", "90s", "80s", "70s & older"].map((decade) => (
            <FilterChip key={decade} selected={activeDecades.includes(decade)} onClick={() => onToggleDecade(decade)}>
              {decade === "All Decades" ? "All" : decade}
            </FilterChip>
          ))}
        </FilterRow>
      </div>

      {movies.length === 0 ? (
        <EmptyState
          icon="filter_list_off"
          title="Nothing matches these filters"
          body="Try fewer genres or a wider decade range."
          action={
            <Button variant="primary" onClick={onResetFilters}>
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-12">
          {sortedGroups.map((groupKey) => {
            const groupMovies = groupedMovies[groupKey];
            if (!groupMovies || groupMovies.length === 0) return null;
            return (
              <section key={groupKey} className="space-y-5">
                <div
                  className={cx(
                    isGrid &&
                      "sticky top-[calc(4rem+env(safe-area-inset-top,0px))] z-30 -mx-4 border-b border-white/[0.06] bg-background/90 px-4 py-3 backdrop-blur-xl md:top-0 md:-mx-10 md:flex md:h-[92px] md:items-center md:px-10 md:py-0 [&>*]:w-full"
                  )}
                >
                  <SectionHeading as="h2" size="sm" title={getRatingGroupLabel(groupKey)} count={groupMovies.length} />
                </div>
                {isGrid ? (
                  <PosterGrid>{groupMovies.map((movie) => renderMovieCard(movie))}</PosterGrid>
                ) : (
                  <div className="-mx-4 -mt-3 flex gap-4 overflow-x-auto px-4 pb-3 pt-4 hide-scrollbar">
                    {groupMovies.map((movie) => (
                      <div key={movie.id} className="w-40 shrink-0 md:w-44">
                        {renderMovieCard(movie)}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
