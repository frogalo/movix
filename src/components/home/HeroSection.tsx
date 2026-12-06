"use client";

import { Button, Chip, Icon, Skeleton } from "@/components/ui";
import { mutate, toast } from "@/lib/toast";
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Movie } from "./TrendingMoviesCarousel";
import { useSession } from "next-auth/react";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { TrailerPlayer } from "@/components/common/TrailerPlayer";
import { VotingComponent } from "@/components/common/VotingComponent";
import { ActorModal } from "@/components/person/ActorModal";

const GENRE_MAP: Record<number, string> = {
  // Movies
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
  // TV
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};

interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}

interface HeroSectionProps {
  movie?: Movie | null;
  userLibrary: { watchlists: any[], ratings: any[] };
  onLibraryUpdate: () => void;
  onTvShowClick?: (movie: Movie) => void;
}

export function HeroSection({ movie, userLibrary, onLibraryUpdate, onTvShowClick }: HeroSectionProps) {
  const { data: session } = useSession();
  const isLoggedIn = !!session?.user;
  const [isAdding, setIsAdding] = useState(false);
  const [isRating, setIsRating] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [topCast, setTopCast] = useState<CastMember[]>([]);
  const [isLoadingCast, setIsLoadingCast] = useState(true);
  const [extraGenres, setExtraGenres] = useState<string[]>([]);
  const [selectedActorId, setSelectedActorId] = useState<number | null>(null);
  const [isActorModalOpen, setIsActorModalOpen] = useState(false);
  const [hoveredActor, setHoveredActor] = useState<CastMember | null>(null);

  useEffect(() => {
    setHoveredActor(null);
    if (!movie?.id) {
      setTopCast([]);
      setExtraGenres([]);
      setIsLoadingCast(false);
      return;
    }
    setIsLoadingCast(true);
    setTopCast([]);
    let isMounted = true;
    const isTv = movie.media_type === 'tv' || (!movie.title && !!movie.name);
    const endpoint = isTv ? `/api/tv/${movie.id}` : `/api/movies/${movie.id}`;

    fetch(endpoint)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (!isMounted || !data) return;
        const castList = data.details?.cast || data.cast || [];
        setTopCast(castList.slice(0, 5));
        const gList = data.details?.genres || data.genres;
        if (gList && Array.isArray(gList)) {
          setExtraGenres(gList.map((g: any) => typeof g === 'string' ? g : g.name).filter(Boolean));
        }
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setIsLoadingCast(false);
      });

    return () => {
      isMounted = false;
    };
  }, [movie?.id, movie?.media_type, movie?.title, movie?.name]);

  if (!movie) {
    return (
      <section aria-busy className="relative h-[calc(100vh-350px)] min-h-[380px] w-full overflow-hidden bg-surface-container-lowest">
        <div className="absolute bottom-0 left-0 z-20 flex w-full flex-col gap-3 p-4 sm:p-6 md:w-2/3 md:px-10 md:pb-8">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-14 w-full max-w-2xl" />
          <div className="mt-2 flex flex-wrap gap-2.5">
            <Skeleton className="h-12 w-44 rounded-xl" />
            <Skeleton className="h-12 w-36 rounded-xl" />
            <Skeleton className="h-12 w-28 rounded-xl" />
          </div>
        </div>
      </section>
    );
  }

  const isInWatchlist = userLibrary?.watchlists?.some(w => w.movieId === movie.id);
  const userRating = userLibrary?.ratings?.find(r => r.movieId === movie.id)?.rating;
  const userVote = userLibrary?.ratings?.find(r => r.movieId === movie.id)?.vote;
  const title = movie.title || movie.name || 'Unknown';
  const releaseDate = movie.release_date || movie.first_air_date || '';

  // Resolve Genres
  const genreNames: string[] = (movie.genres && (movie.genres as any[]).length > 0)
    ? (movie.genres as any[]).map((g: any) => typeof g === 'string' ? g : g.name).filter(Boolean)
    : (movie.genre_ids && movie.genre_ids.length > 0)
      ? movie.genre_ids.map((id: number) => GENRE_MAP[id]).filter(Boolean)
      : extraGenres;

  const handleWatchlist = async () => {
    if (!movie) return;
    setIsAdding(true);
    try {
      await mutate('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movieId: movie.id })
      });
      onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't save that change. Try again.", "error");
    } finally {
      setIsAdding(false);
    }
  };

  const handleRating = async (ratingValue: number | null) => {
    if (!movie) return;
    setIsRating(true);

    try {
      if (ratingValue === null && !userVote) {
        await mutate(`/api/rating?movieId=${movie.id}`, { method: "DELETE" });
      } else {
        await mutate("/api/rating", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movieId: movie.id, rating: ratingValue }),
        });
      }
      onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't save that change. Try again.", "error");
    } finally {
      setIsRating(false);
    }
  };

  const handleVote = async (voteValue: string | null) => {
    if (!movie) return;
    setIsRating(true);

    try {
      if (voteValue === null && !userRating) {
        await mutate(`/api/rating?movieId=${movie.id}`, { method: "DELETE" });
      } else {
        await mutate("/api/rating", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movieId: movie.id, vote: voteValue }),
        });
      }
      onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't save that change. Try again.", "error");
    } finally {
      setIsRating(false);
    }
  };

  const bgImage = movie.backdrop_path 
    ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}`
    : movie.poster_path 
      ? `https://image.tmdb.org/t/p/original${movie.poster_path}`
      : null;

  return (
    <>
    <section className="relative w-full h-[calc(100vh-350px)] min-h-[380px] overflow-hidden group">
      {/* Full cover backdrop expanding behind title all the way down */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {bgImage ? (
          <ImageWithLoader
            alt=""
            className="w-full h-full object-cover object-top opacity-85"
            src={bgImage}
            loading="eager"
            fetchPriority="high"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-surface-container to-surface-container-lowest" />
        )}
        {/* Soft horizontal and top gradients */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/20 to-transparent z-10"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/35 to-transparent z-10 w-[75%]"></div>
        {/* Lower blurred bottom border vignette */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background via-background/70 to-transparent z-10"></div>
      </div>

      <div className="absolute bottom-0 left-0 z-20 flex w-full flex-col justify-end gap-3 p-4 sm:p-6 md:w-[75%] md:px-10 md:pb-8 lg:w-[65%]">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={movie.media_type === "tv" ? "tv" : "movie"} icon={movie.media_type === "tv" ? "live_tv" : "movie"}>
            {movie.media_type === "tv" ? "TV series" : "Movie"}
          </Chip>
          {genreNames.slice(0, 3).map((g) => (
            <Chip key={g}>{g}</Chip>
          ))}
        </div>
        <h1 className="line-clamp-2 font-display text-[30px] font-bold leading-[1.05] tracking-[-0.03em] text-white text-balance sm:text-[36px] md:text-[48px] lg:text-[60px]">
          {title}
        </h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-300">
          {movie.vote_average ? (
            <span className="inline-flex items-center gap-1 text-primary-fixed">
              <Icon name="star" size={16} filled className="text-primary-container" />
              <span className="font-semibold tabular-nums">{movie.vote_average.toFixed(1)}</span>
            </span>
          ) : null}
          {releaseDate ? (
            <>
              {movie.vote_average ? <span aria-hidden className="h-1 w-1 rounded-full bg-zinc-600" /> : null}
              <span>{new Date(releaseDate).getFullYear()}</span>
            </>
          ) : null}
        </p>
        <p className="line-clamp-2 max-w-[62ch] text-[15px] leading-relaxed text-zinc-300 md:line-clamp-3">
          {movie.overview}
        </p>
        <div className="relative mt-2 flex flex-wrap items-center gap-3 md:gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" size="lg" icon="play_arrow" iconFilled onClick={() => setShowTrailer(true)}>
              Watch trailer
            </Button>

            {movie.media_type === "tv" ? (
              <Button size="lg" icon="info" onClick={() => onTvShowClick && onTvShowClick(movie)}>
                {isLoggedIn ? "Episodes & tracking" : "Details"}
              </Button>
            ) : isLoggedIn ? (
              <>
                <Button
                  size="lg"
                  icon={isInWatchlist ? "bookmark_added" : "bookmark"}
                  iconFilled={isInWatchlist}
                  onClick={handleWatchlist}
                  loading={isAdding}
                  aria-pressed={isInWatchlist}
                  className={isInWatchlist ? "text-primary-fixed" : undefined}
                >
                  {isInWatchlist ? "In watchlist" : "Watchlist"}
                </Button>
                <VotingComponent
                  vote={userVote || null}
                  rating={userRating || null}
                  onVoteChange={handleVote}
                  onRatingChange={handleRating}
                  isActionInProgress={isRating}
                  label="Movie"
                  buttonClassName="h-12 px-6 text-[15px]"
                />
              </>
            ) : null}
          </div>

          {/* Top Cast Actor Avatars / Skeleton */}
          {isLoadingCast ? (
            <div className="flex items-center gap-2.5 pl-0 md:pl-2 border-l-0 md:border-l md:border-white/15 py-1">
              <div className="flex items-center -space-x-2.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="relative rounded-full p-0.5 bg-surface-container ring-1 ring-white/15 animate-pulse"
                  >
                    <div className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-white/[0.06]" />
                  </div>
                ))}
              </div>
              <span className="hidden text-[13px] text-zinc-400 sm:inline-block">Cast</span>
            </div>
          ) : topCast.length > 0 ? (
            <div className="flex items-center gap-2.5 pl-0 md:pl-2 border-l-0 md:border-l md:border-white/15 py-1">
              <div className="flex items-center -space-x-2.5">
                {topCast.map((actor) => (
                  <div key={actor.id} className="relative">
                    <button
                      onMouseEnter={() => setHoveredActor(actor)}
                      onMouseLeave={() => setHoveredActor(null)}
                      onFocus={() => setHoveredActor(actor)}
                      onBlur={() => setHoveredActor(null)}
                      aria-label={actor.character ? `${actor.name} as ${actor.character}` : actor.name}
                      onClick={() => {
                        setSelectedActorId(actor.id);
                        setIsActorModalOpen(true);
                      }}
                      className="relative rounded-full bg-surface-container p-0.5 ring-1 ring-white/15 transition-[transform,box-shadow] duration-200 hover:z-40 hover:scale-110 hover:ring-primary-container/70 cursor-pointer"
                    >
                      <div className="w-10 h-10 md:w-11 md:h-11 rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center">
                        {actor.profile_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Icon name="person" size={20} className="text-zinc-400" />
                        )}
                      </div>
                    </button>

                    {/* Single floating tooltip rendered strictly on hover of this actor */}
                    <AnimatePresence>
                      {hoveredActor?.id === actor.id && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.92 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.92 }}
                          transition={{ duration: 0.15 }}
                          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 pointer-events-none z-50 whitespace-nowrap"
                        >
                          <div className="rounded-lg border border-white/10 bg-surface-container-high px-3 py-1.5 text-center shadow-[0_12px_28px_-10px_rgba(0,0,0,0.8)]">
                            <p className="text-[13px] font-medium leading-tight text-white">{actor.name}</p>
                            {actor.character && (
                              <p className="mt-0.5 text-[11px] leading-tight text-zinc-400">{actor.character}</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
              <span className="hidden text-[13px] text-zinc-400 sm:inline-block">Cast</span>
            </div>
          ) : null}
        </div>
      </div>
    </section>

    <TrailerPlayer
      movieId={movie.id}
      movieTitle={title}
      isOpen={showTrailer}
      onClose={() => setShowTrailer(false)}
    />

    <ActorModal
      personId={selectedActorId}
      isOpen={isActorModalOpen}
      onClose={() => setIsActorModalOpen(false)}
    />
    </>
  );
}
