"use client";

import { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button, Icon, IconButton, SectionHeading, cx } from '@/components/ui';
import { PosterBadge, PosterCard } from '@/components/ui/PosterCard';
import { FilterChip } from '@/components/ui/FilterChip';

export type Movie = {
  id: number;
  title?: string;
  name?: string;
  poster_path: string;
  backdrop_path?: string;
  overview: string;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  vote_count: number;
  media_type?: string;
  genre_ids?: number[];
  genres?: Array<{ id: number; name: string } | string>;
};

interface TrendingMoviesCarouselProps {
  movies: Movie[];
  selectedMovieId?: number;
  onMovieSelect: (movie: Movie) => void;
  isGrid?: boolean;
  onToggleGrid?: () => void;
  userLibrary?: { watchlists: any[], ratings: any[], tvShows?: any[], games?: any[] };
  onLoadMore?: () => void;
  showMovies: boolean;
  showTv: boolean;
  showGames: boolean;
  onToggleMovies: () => void;
  onToggleTv: () => void;
  onToggleGames: () => void;
}

export function TrendingMoviesCarousel({
  movies,
  selectedMovieId,
  onMovieSelect,
  isGrid = false,
  onToggleGrid,
  userLibrary,
  onLoadMore,
  showMovies,
  showTv,
  onToggleMovies,
  onToggleTv,
}: TrendingMoviesCarouselProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsMobile(true);
    }
  }, []);

  const isSelected = (id: number) => !isGrid && selectedMovieId === id;

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -300, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 300, behavior: 'smooth' });
    }
  };

  return (
    <section className={cx("relative z-20 w-full px-4 md:px-10", isGrid ? "pb-24 pt-24 md:pt-12" : "pb-6 pt-2")}>
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <SectionHeading as={isGrid ? "h1" : "h2"} size={isGrid ? "lg" : "md"} title={isGrid ? "Trending" : "Trending now"} />
          <div role="group" aria-label="Filter by type" className="flex items-center gap-1.5">
            <FilterChip selected={showMovies} onClick={onToggleMovies} icon="movie">
              Movies
            </FilterChip>
            <FilterChip selected={showTv} onClick={onToggleTv} icon="live_tv">
              Series
            </FilterChip>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {!isGrid && (
            <div className="hidden items-center gap-2 sm:flex">
              <IconButton icon="chevron_left" label="Scroll left" size="sm" onClick={scrollLeft} />
              <IconButton icon="chevron_right" label="Scroll right" size="sm" onClick={scrollRight} />
            </div>
          )}
          {onToggleGrid ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleGrid}
              className="hidden md:inline-flex"
            >
              {isGrid ? "Show less" : "See all"}
              <Icon name={isGrid ? "expand_less" : "arrow_forward"} size={16} />
            </Button>
          ) : null}
        </div>
      </div>
      <div
        ref={scrollContainerRef}
        onScroll={(e: React.UIEvent<HTMLDivElement>) => {
          if (isGrid) return;
          const { scrollLeft, clientWidth, scrollWidth } = e.currentTarget;
          if (scrollWidth - scrollLeft <= clientWidth + 300) {
            if (onLoadMore) onLoadMore();
          }
        }}
        className={
          isGrid
            ? "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            : "-mx-4 flex snap-x scroll-px-4 md:scroll-px-10 gap-4 -mt-3 overflow-x-auto px-4 pb-3 pt-4 hide-scrollbar touch-pan-x md:-mx-10 md:px-10"
        }
      >
        {movies.map((movie, index) => {
          const title = movie.title || movie.name || "Untitled";
          const releaseDate = movie.release_date || movie.first_air_date || "";
          const isGame = movie.media_type === "game";
          const isTv = !isGame && (movie.media_type === "tv" || (!movie.title && !!movie.name));
          const userRating = userLibrary?.ratings?.find((r) => r.movieId === movie.id)?.rating;
          const inWatchlist =
            !isTv && !isGame && userLibrary?.watchlists?.some((w) => w.movieId === movie.id) && !userRating;
          const isTrackedTv = isTv && userLibrary?.tvShows?.some((s) => s.tmdbId === movie.id);
          const isTrackedGame = isGame && userLibrary?.games?.some((g) => g.gameId === movie.id);
          const year = releaseDate ? new Date(releaseDate).getFullYear() : null;
          const score = movie.vote_average ? movie.vote_average.toFixed(1) : null;

          const badge = userRating ? (
            <PosterBadge icon="star">{userRating}</PosterBadge>
          ) : inWatchlist || isTrackedTv || isTrackedGame ? (
            <PosterBadge>
              <Icon name={inWatchlist ? "bookmark" : isTrackedTv ? "live_tv" : "sports_esports"} size={15} filled />
              <span className="sr-only">{inWatchlist ? "In watchlist" : "Tracked"}</span>
            </PosterBadge>
          ) : undefined;

          return (
            <motion.div
              layout={!isMobile}
              transition={isMobile ? { duration: 0 } : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              key={movie.id}
              className={cx(
                isGrid ? "min-w-0" : "w-[38vw] max-w-[176px] shrink-0 snap-start sm:w-40 md:w-44"
              )}
            >
              <PosterCard
                infoOnHover
                title={title}
                kind={isGame ? "game" : isTv ? "tv" : "movie"}
                image={
                  movie.poster_path
                    ? movie.poster_path.startsWith("http")
                      ? movie.poster_path
                      : `https://image.tmdb.org/t/p/w342${movie.poster_path}`
                    : null
                }
                priority={index < 6}
                selected={isSelected(movie.id)}
                badge={badge}
                meta={
                  <>
                    {score ? (
                      <span className="mr-2 inline-flex items-center gap-1 align-middle text-sm font-bold tabular-nums text-primary-container">
                        <Icon name="star" size={17} filled />
                        {score}
                      </span>
                    ) : null}
                    <span className="align-middle">
                      {!isGrid && index < 10 ? <span className="text-primary-fixed">#{index + 1} · </span> : null}
                      {year ?? (score ? null : "—")}
                    </span>
                  </>
                }
                onSelect={() => onMovieSelect(movie)}
              />
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
