"use client";

import { useEffect, useState } from "react";
import { Movie } from "@/components/home/TrendingMoviesCarousel";
import { useSession } from "next-auth/react";
import {
  Button,
  Chip,
  FactList,
  MediaBody,
  MediaHero,
  MediaModal,
  ScoreBadge,
  SectionHeading,
} from "@/components/ui";
import { TrailerPlayer } from "@/components/common/TrailerPlayer";
import { VotingComponent } from "@/components/common/VotingComponent";
import { MovieCastList, CastMember } from "@/components/movie/MovieCastList";
import { MovieProvidersList, StreamingProvider } from "@/components/movie/MovieProvidersList";
import { ActorModal } from "@/components/person/ActorModal";
import { mutate, toast } from "@/lib/toast";

type LibraryEntry = {
  movieId: number;
  rating?: number | null;
  vote?: string | null;
};

import { TrophyShowcase } from "@/components/common/TrophyShowcase";
import { AwardsSummary } from "@/lib/awards";

type Genre = {
  id: number;
  name: string;
};

type MovieExtraInfo = {
  title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  tagline?: string;
  genres?: Genre[];
  runtime?: number | null;
  cast?: CastMember[];
  providers?: StreamingProvider[];
  awards?: AwardsSummary;
};

interface MovieModalProps {
  movie: Movie | null;
  isOpen: boolean;
  onClose: () => void;
  userLibrary: { watchlists: LibraryEntry[]; ratings: LibraryEntry[] };
  onLibraryUpdate: () => void;
}

export function MovieModal({
  movie,
  isOpen,
  onClose,
  userLibrary,
  onLibraryUpdate,
}: MovieModalProps) {
  const { data: session } = useSession();
  const isLoggedIn = !!session?.user;
  const [currentMovie, setCurrentMovie] = useState<Movie | null>(movie);
  const [isAdding, setIsAdding] = useState(false);
  const [isRating, setIsRating] = useState(false);
  const [extraInfo, setExtraInfo] = useState<MovieExtraInfo | null>(null);
  const [isLoadingExtra, setIsLoadingExtra] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [selectedActorId, setSelectedActorId] = useState<number | null>(null);
  useEffect(() => {
    setCurrentMovie(movie);
  }, [movie]);

  useEffect(() => {
    if (currentMovie && isOpen) {
      setIsLoadingExtra(true);
      fetch(`/api/movies/${currentMovie.id}`)
        .then((res) => res.json())
        .then((data: MovieExtraInfo) => setExtraInfo(data))
        .catch(console.error)
        .finally(() => setIsLoadingExtra(false));
    } else {
      setExtraInfo(null);
    }
  }, [currentMovie, isOpen]);


  if (!currentMovie) return null;

  const handleAwardClick = async (award: any) => {
    if (!award.recipient) return;
    const recipientName = award.recipient.trim().toLowerCase();

    // 1. Check cast list in extraInfo
    const castMatch = extraInfo?.cast?.find((c: any) => {
      const name = (c.name || '').toLowerCase();
      return name === recipientName || name.includes(recipientName) || recipientName.includes(name);
    });

    if (castMatch?.id) {
      setSelectedActorId(castMatch.id);
      return;
    }

    // 2. Search TMDB API for person
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(award.recipient)}`);
      if (res.ok) {
        const searchData = await res.json();
        const personMatch = searchData.results?.find((r: any) => r.media_type === 'person') || searchData.results?.[0];
        if (personMatch?.id) {
          setSelectedActorId(personMatch.id);
        }
      }
    } catch (e) {
      console.error('[AWARD_CLICK_PERSON_SEARCH_ERROR]', e);
    }
  };

  const movieTitle = currentMovie.title || extraInfo?.title || "Movie";
  const backdropPath = currentMovie.backdrop_path || extraInfo?.backdrop_path || null;
  const posterPath = currentMovie.poster_path || extraInfo?.poster_path || null;


  const isInWatchlist = userLibrary.watchlists.some((entry) => entry.movieId === currentMovie.id);
  const userRating = userLibrary.ratings.find((entry) => entry.movieId === currentMovie.id)?.rating;
  const userVote = userLibrary.ratings.find((entry) => entry.movieId === currentMovie.id)?.vote;

  const releaseDate = currentMovie.release_date || extraInfo?.release_date;
  const releaseYear = releaseDate ? new Date(releaseDate).getFullYear() : "N/A";
  const runtimeLabel = extraInfo?.runtime
    ? `${Math.floor(extraInfo.runtime / 60)}h ${extraInfo.runtime % 60}m`
    : null;
  const genreNames = extraInfo?.genres?.slice(0, 3).map((genre) => genre.name) ?? [];

  const voteAverage = currentMovie.vote_average ?? extraInfo?.vote_average;
  const voteCount = currentMovie.vote_count ?? extraInfo?.vote_count ?? 0;

  const overview = currentMovie.overview || extraInfo?.overview || (isLoadingExtra ? "Loading overview…" : "No overview available yet.");

  const handleWatchlist = async () => {
    setIsAdding(true);

    try {
      await mutate("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId: currentMovie.id }),
      });
      toast(isInWatchlist ? `Removed ${movieTitle} from your watchlist` : `Saved ${movieTitle} to your watchlist`);
      onLibraryUpdate();
    } catch (error) {
      console.error(error);
      toast("Couldn't update your watchlist. Check your connection and try again.", "error");
    } finally {
      setIsAdding(false);
    }
  };

  const handleRating = async (ratingValue: number | null) => {
    setIsRating(true);

    try {
      if (ratingValue === null && !userVote) {
        await mutate(`/api/rating?movieId=${currentMovie.id}`, { method: "DELETE" });
      } else {
        await mutate("/api/rating", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movieId: currentMovie.id, rating: ratingValue }),
        });
      }
      onLibraryUpdate();
    } catch (error) {
      console.error(error);
      toast("Couldn't save your rating. Try again.", "error");
    } finally {
      setIsRating(false);
    }
  };

  const handleVote = async (voteValue: string | null) => {
    setIsRating(true);

    try {
      if (voteValue === null && !userRating) {
        await mutate(`/api/rating?movieId=${currentMovie.id}`, { method: "DELETE" });
      } else {
        await mutate("/api/rating", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movieId: currentMovie.id, vote: voteValue }),
        });
      }
      onLibraryUpdate();
    } catch (error) {
      console.error(error);
      toast("Couldn't save your rating. Try again.", "error");
    } finally {
      setIsRating(false);
    }
  };

  const awards = extraInfo?.awards?.hasAwards ? extraInfo.awards : null;
  const runtimeFact = extraInfo?.runtime ? runtimeLabel : null;

  return (
    <>
      <MediaModal isOpen={isOpen} onClose={onClose} labelledBy="movie-modal-title" busy={isLoadingExtra}>
        <MediaHero
          titleId="movie-modal-title"
          title={movieTitle}
          backdrop={backdropPath ? `https://image.tmdb.org/t/p/w1280${backdropPath}` : null}
          poster={posterPath ? `https://image.tmdb.org/t/p/w342${posterPath}` : null}
          eyebrowChips={
            <>
              <Chip tone="movie" icon="movie">Movie</Chip>
              {awards ? <TrophyShowcase awards={awards} variant="badge-only" /> : null}
            </>
          }
          meta={[
            releaseYear !== "N/A" ? String(releaseYear) : null,
            runtimeLabel,
          ]}
          chips={genreNames.length ? genreNames.map((g) => <Chip key={g}>{g}</Chip>) : null}
          actions={
            <>
              <Button variant="primary" icon="play_arrow" iconFilled onClick={() => setShowTrailer(true)}>
                Watch trailer
              </Button>
              {isLoggedIn ? (
                <>
                  <Button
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
                  />
                </>
              ) : null}
            </>
          }
        />

        <MediaBody
          main={
            <>
              {extraInfo?.tagline ? (
                <p className="font-display text-lg italic leading-snug text-zinc-300 text-balance">
                  &ldquo;{extraInfo.tagline}&rdquo;
                </p>
              ) : null}
              <section className="space-y-3">
                <SectionHeading title="Overview" size="sm" as="h3" />
                <p className="max-w-[68ch] text-[15px] leading-7 text-zinc-300">{overview}</p>
              </section>

              <MovieCastList
                isLoading={isLoadingExtra}
                cast={extraInfo?.cast}
                onSelectActor={(actorId) => setSelectedActorId(actorId)}
              />

              {awards ? (
                <TrophyShowcase
                  awards={awards}
                  title={movie?.title || extraInfo?.title}
                  onAwardClick={handleAwardClick}
                />
              ) : null}
            </>
          }
          aside={
            <>
              <ScoreBadge score={voteAverage} votes={voteCount} />
              <MovieProvidersList isLoading={isLoadingExtra} providers={extraInfo?.providers} />
              <FactList
                facts={[
                  releaseDate
                    ? {
                        label: "Released",
                        value: new Date(releaseDate).toLocaleDateString("en", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }),
                      }
                    : null,
                  runtimeFact ? { label: "Runtime", value: runtimeFact } : null,
                  genreNames.length ? { label: "Genre", value: genreNames.slice(0, 2).join(", ") } : null,
                ]}
              />
            </>
          }
        />
      </MediaModal>

      {currentMovie && (
        <TrailerPlayer
          movieId={currentMovie.id}
          movieTitle={movieTitle}
          isOpen={showTrailer}
          onClose={() => setShowTrailer(false)}
        />
      )}

      <ActorModal
        personId={selectedActorId}
        isOpen={!!selectedActorId}
        onClose={() => setSelectedActorId(null)}
        onSelectMovie={(selectedMov) => {
          setCurrentMovie(selectedMov);
          setSelectedActorId(null);
        }}
      />
    </>
  );
}
