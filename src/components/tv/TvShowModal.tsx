"use client";

import { mutate, toast } from "@/lib/toast";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { TrailerPlayer } from "@/components/common/TrailerPlayer";
import { MovieCastList } from "@/components/movie/MovieCastList";
import { ActorModal } from "@/components/person/ActorModal";
import { VotingComponent } from "@/components/common/VotingComponent";
import { TvShowSeasonSelector } from "./TvShowSeasonSelector";
import { TvShowEpisodeCard, EpisodeProgress } from "./TvShowEpisodeCard";
import {
  Button,
  Chip,
  EmptyState,
  FactList,
  IconButton,
  MediaBody,
  MediaHero,
  MediaModal,
  MediaModalSkeleton,
  ScoreBadge,
  SectionHeading,
  Skeleton,
} from "@/components/ui";

interface TvShowModalProps {
  showId: string | number | null;
  isOpen: boolean;
  onClose: () => void;
  onLibraryUpdate?: () => void;
  initialSeason?: number | null;
  highlightEpisode?: number | null;
}

type Genre = {
  id: number;
  name: string;
};

type CastMember = {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
};

type SeasonInfo = {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  poster_path: string | null;
};

import { TrophyShowcase } from "@/components/common/TrophyShowcase";
import { AwardsSummary } from "@/lib/awards";

type TvShowDetails = {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  number_of_seasons: number;
  number_of_episodes: number;
  genres: Genre[];
  seasons: SeasonInfo[];
  cast: CastMember[];
  awards?: AwardsSummary;
};

type TvShowData = {
  dbShow: {
    id: string;
    tvdbId: number;
    tmdbId: number | null;
    title: string;
    status: string;
    isFavorite: boolean;
    totalEpisodesTracked: number;
    vote: string | null;
    rating: number | null;
  } | null;
  details: TvShowDetails;
  season: {
    seasonNumber: number;
    episodes: EpisodeProgress[];
  };
};

export function TvShowModal({
  showId,
  isOpen,
  onClose,
  onLibraryUpdate,
  initialSeason = null,
  highlightEpisode = null,
}: TvShowModalProps) {
  const { data: session } = useSession();
  const isLoggedIn = !!session?.user;
  const [activeShowId, setActiveShowId] = useState<string | number | null>(showId);
  const [data, setData] = useState<TvShowData | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | 'auto'>('auto');
  const [isLoading, setIsLoading] = useState(false);
  const [isActionInProgress, setIsActionInProgress] = useState<string | null>(null);
  const [isWatchlistAction, setIsWatchlistAction] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [selectedActorId, setSelectedActorId] = useState<number | null>(null);
  const [hasScrolledToEpisode, setHasScrolledToEpisode] = useState(false);

  useEffect(() => {
    setActiveShowId(showId);
  }, [showId]);

  useEffect(() => {
    if (isOpen && initialSeason !== null && initialSeason !== undefined) {
      setSelectedSeason(initialSeason);
    } else if (!isOpen) {
      setSelectedSeason('auto');
    }
  }, [isOpen, initialSeason]);

  useEffect(() => {
    if (!isOpen) {
      setHasScrolledToEpisode(false);
    }
  }, [isOpen]);

  // On open, bring the viewer to where they are in the show: the requested
  // episode if one was passed, otherwise the latest one they've watched.
  // Runs once per open, so changing season by hand never scrolls.
  useEffect(() => {
    if (!isOpen || isLoading || !data || selectedSeason === 'auto' || hasScrolledToEpisode) return;

    const latestWatched = data.season?.episodes
      ?.filter((ep) => ep.isWatched)
      .reduce<number | null>((max, ep) => (max === null || ep.episode_number > max ? ep.episode_number : max), null);
    const targetEpisode = highlightEpisode ?? latestWatched;

    if (!targetEpisode) {
      setHasScrolledToEpisode(true);
      return;
    }

    const timer = setTimeout(() => {
      const element = document.getElementById(`episode-card-${targetEpisode}`);
      if (element) {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        element.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        setHasScrolledToEpisode(true);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [isOpen, isLoading, data, selectedSeason, highlightEpisode, hasScrolledToEpisode]);

  useEffect(() => {
    if (activeShowId && isOpen) {
      setIsLoading(true);
      fetch(`/api/tv/${activeShowId}?season=${selectedSeason}`)
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch");
          return res.json();
        })
        .then((tvData: TvShowData) => {
          setData(tvData);
          if (selectedSeason === 'auto') {
            setSelectedSeason(tvData.season.seasonNumber);
          }
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    } else {
      setData(null);
      setSelectedSeason('auto');
      setShowTrailer(false);
    }
  }, [activeShowId, isOpen, selectedSeason]);

  if (!activeShowId) return null;

  const details = data?.details;
  const dbShow = data?.dbShow;
  const season = data?.season;
  const isFavorite = dbShow?.isFavorite || false;
  const isInLibrary = !!dbShow;

  const isCurrentSeasonAllWatched = season?.episodes ? season.episodes.length > 0 && season.episodes.every((ep) => ep.isWatched) : false;
  const totalRegularEpisodes = details?.seasons
    ?.filter((s) => s.season_number > 0)
    ?.reduce((sum, s) => sum + s.episode_count, 0) || 0;
  const isEntireSeriesAllWatched = dbShow ? dbShow.totalEpisodesTracked >= totalRegularEpisodes : false;

  const handleLibraryToggle = async () => {
    if (!data?.details || isWatchlistAction) return;
    setIsWatchlistAction(true);
    
    try {
      if (isInLibrary) {
        await mutate(`/api/tv?tvdbId=${dbShow?.tvdbId || data.details.id}`, {
          method: "DELETE",
        });
      } else {
        await mutate("/api/tv", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tvdbId: data.details.id,
            tmdbId: data.details.id,
            title: data.details.name,
            status: "watching",
          }),
        });
      }

      // Refetch info
      const res = await fetch(`/api/tv/${showId}?season=${selectedSeason}`);
      const updated = await res.json();
      setData(updated);
      if (onLibraryUpdate) onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsWatchlistAction(false);
    }
  };

  const handleFavoriteToggle = async () => {
    if (!isInLibrary || !dbShow || !data?.details || isWatchlistAction) return;
    setIsWatchlistAction(true);

    try {
      await mutate("/api/tv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow.tvdbId,
          tmdbId: data.details.id,
          title: data.details.name,
          isFavorite: !isFavorite,
        }),
      });

      // Refetch info
      const res = await fetch(`/api/tv/${showId}?season=${selectedSeason}`);
      const updated = await res.json();
      setData(updated);
      if (onLibraryUpdate) onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsWatchlistAction(false);
    }
  };

  const handleEpisodeWatchToggle = async (episode: EpisodeProgress) => {
    if (!data?.details) return;
    const actionKey = `watch-${episode.episode_number}`;
    if (isActionInProgress) return;
    setIsActionInProgress(actionKey);

    try {
      await mutate("/api/tv/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow?.tvdbId || null,
          tmdbId: data.details.id,
          showTitle: data.details.name,
          seasonNumber: selectedSeason,
          episodeNumber: episode.episode_number,
          isWatched: !episode.isWatched,
        }),
      });

      setData((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          season: {
            ...prev.season,
            episodes: prev.season.episodes.map((ep) =>
              ep.episode_number === episode.episode_number
                ? { ...ep, isWatched: !ep.isWatched }
                : ep
            ),
          },
        };
      });

      if (onLibraryUpdate) onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsActionInProgress(null);
    }
  };

  const handleEpisodeVote = async (episode: EpisodeProgress, emotionValue: string | null) => {
    if (!data?.details) return;
    const actionKey = `vote-${episode.episode_number}`;
    if (isActionInProgress) return;
    setIsActionInProgress(actionKey);

    try {
      await mutate("/api/tv/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow?.tvdbId || null,
          tmdbId: data.details.id,
          showTitle: data.details.name,
          seasonNumber: selectedSeason,
          episodeNumber: episode.episode_number,
          vote: emotionValue,
        }),
      });

      setData((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          season: {
            ...prev.season,
            episodes: prev.season.episodes.map((ep) =>
              ep.episode_number === episode.episode_number
                ? { ...ep, vote: emotionValue }
                : ep
            ),
          },
        };
      });
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsActionInProgress(null);
    }
  };

  const handleEpisodeRating = async (episode: EpisodeProgress, ratingValue: number | null) => {
    if (!data?.details) return;
    const actionKey = `rating-${episode.episode_number}`;
    if (isActionInProgress) return;
    setIsActionInProgress(actionKey);

    try {
      await mutate("/api/tv/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow?.tvdbId || null,
          tmdbId: data.details.id,
          showTitle: data.details.name,
          seasonNumber: selectedSeason,
          episodeNumber: episode.episode_number,
          rating: ratingValue,
        }),
      });

      setData((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          season: {
            ...prev.season,
            episodes: prev.season.episodes.map((ep) =>
              ep.episode_number === episode.episode_number
                ? { ...ep, rating: ratingValue }
                : ep
            ),
          },
        };
      });
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsActionInProgress(null);
    }
  };

  const handleSeriesVote = async (emotionValue: string | null) => {
    if (!isInLibrary || !dbShow || !data?.details || isActionInProgress) return;
    setIsActionInProgress("series-vote");

    try {
      await mutate("/api/tv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow.tvdbId,
          tmdbId: data.details.id,
          title: data.details.name,
          vote: emotionValue,
        }),
      });

      setData((prev) => {
        if (!prev || !prev.dbShow) return prev;
        return {
          ...prev,
          dbShow: {
            ...prev.dbShow,
            vote: emotionValue,
          },
        };
      });
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsActionInProgress(null);
    }
  };

  const handleSeriesRating = async (ratingValue: number | null) => {
    if (!isInLibrary || !dbShow || !data?.details || isActionInProgress) return;
    setIsActionInProgress("series-rating");

    try {
      await mutate("/api/tv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow.tvdbId,
          tmdbId: data.details.id,
          title: data.details.name,
          rating: ratingValue,
        }),
      });

      setData((prev) => {
        if (!prev || !prev.dbShow) return prev;
        return {
          ...prev,
          dbShow: {
            ...prev.dbShow,
            rating: ratingValue,
          },
        };
      });
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsActionInProgress(null);
    }
  };

  const handleMarkSeasonWatched = async () => {
    if (!data?.details || isActionInProgress) return;
    setIsActionInProgress(`mark-season-${selectedSeason}`);

    const currentSeasonMeta = data.details.seasons.find((s) => s.season_number === selectedSeason);
    const episodeCount = currentSeasonMeta ? currentSeasonMeta.episode_count : 0;

    try {
      await mutate("/api/tv/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow?.tvdbId || null,
          tmdbId: data.details.id,
          showTitle: data.details.name,
          seasonNumber: selectedSeason,
          episodeCount: episodeCount,
          isWatched: true,
          bulk: "season",
        }),
      });

      const res = await fetch(`/api/tv/${showId}?season=${selectedSeason}`);
      const updated = await res.json();
      setData(updated);
      if (onLibraryUpdate) onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsActionInProgress(null);
    }
  };

  const handleMarkSeriesWatched = async () => {
    if (!data?.details || isActionInProgress) return;
    setIsActionInProgress("mark-series-watched");

    const seasonsData = data.details.seasons
      .filter((s) => s.season_number > 0)
      .map((s) => ({
        seasonNumber: s.season_number,
        episodeCount: s.episode_count,
      }));

    try {
      await mutate("/api/tv/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tvdbId: dbShow?.tvdbId || null,
          tmdbId: data.details.id,
          showTitle: data.details.name,
          seasonsData,
          isWatched: true,
          bulk: "series",
        }),
      });

      const res = await fetch(`/api/tv/${showId}?season=${selectedSeason}`);
      const updated = await res.json();
      setData(updated);
      if (onLibraryUpdate) onLibraryUpdate();
    } catch (e) {
      console.error(e);
      toast("Couldn't update your progress. Try again.", "error");
    } finally {
      setIsActionInProgress(null);
    }
  };

  const handleAwardClick = async (award: { recipient?: string | null }) => {
    if (!award.recipient || !details) return;
    const recipientName = award.recipient.trim().toLowerCase();
    const castMatch = details.cast?.find((c) => {
      const name = (c.name || "").toLowerCase();
      return name === recipientName || name.includes(recipientName) || recipientName.includes(name);
    });
    if (castMatch?.id) {
      setSelectedActorId(castMatch.id);
      return;
    }
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(award.recipient)}`);
      if (res.ok) {
        const searchData = await res.json();
        const personMatch =
          searchData.results?.find((r: { media_type?: string }) => r.media_type === "person") || searchData.results?.[0];
        if (personMatch?.id) setSelectedActorId(personMatch.id);
      }
    } catch (e) {
      console.error("[AWARD_CLICK_TV_SEARCH_ERROR]", e);
    }
  };

  const firstAired = details?.first_air_date ? new Date(details.first_air_date) : null;
  const genreNames = details?.genres?.slice(0, 3).map((g) => g.name) ?? [];
  const awards = details?.awards?.hasAwards ? details.awards : null;

  return (
    <>
      <MediaModal
        isOpen={isOpen}
        onClose={onClose}
        labelledBy="tv-modal-title"
        busy={!data || isLoading}
      >
        {!details ? (
          <MediaModalSkeleton />
        ) : (
          <>
            <MediaHero
              titleId="tv-modal-title"
              title={details.name}
              stickyTitle
              backdrop={details.backdrop_path ? `https://image.tmdb.org/t/p/w1280${details.backdrop_path}` : null}
              poster={details.poster_path ? `https://image.tmdb.org/t/p/w342${details.poster_path}` : null}
              fallbackIcon="live_tv"
              eyebrowChips={
                <>
                  <Chip tone="tv" icon="live_tv">Series</Chip>
                  {awards ? <TrophyShowcase awards={awards} variant="badge-only" /> : null}
                </>
              }
              meta={[
                firstAired ? String(firstAired.getFullYear()) : null,
                details.number_of_seasons
                  ? `${details.number_of_seasons} season${details.number_of_seasons === 1 ? "" : "s"}`
                  : null,
              ]}
              chips={genreNames.length ? genreNames.map((g) => <Chip key={g}>{g}</Chip>) : null}
              actions={
                <>
                  {isLoggedIn && !isInLibrary ? (
                    <Button
                      variant="primary"
                      icon="add"
                      onClick={handleLibraryToggle}
                      loading={isWatchlistAction}
                    >
                      Track series
                    </Button>
                  ) : null}
                  <Button
                    variant={isLoggedIn && !isInLibrary ? "secondary" : "primary"}
                    icon="play_arrow"
                    iconFilled
                    onClick={() => setShowTrailer(true)}
                  >
                    Watch trailer
                  </Button>
                  {isLoggedIn && isInLibrary ? (
                    <>
                      <Button
                        icon="check"
                        onClick={handleLibraryToggle}
                        loading={isWatchlistAction}
                        aria-pressed
                        aria-label="Tracking. Stop tracking this series"
                        className="text-primary-fixed"
                      >
                        Tracking
                      </Button>
                      <VotingComponent
                        vote={dbShow?.vote || null}
                        rating={dbShow?.rating || null}
                        onVoteChange={handleSeriesVote}
                        onRatingChange={handleSeriesRating}
                        isActionInProgress={isActionInProgress !== null}
                        label="Series"
                      />
                      <IconButton
                        icon="favorite"
                        label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                        aria-pressed={isFavorite}
                        active={isFavorite}
                        onClick={handleFavoriteToggle}
                        disabled={isWatchlistAction}
                        className="h-11 w-11"
                      />
                    </>
                  ) : null}
                </>
              }
            />

            <MediaBody
              main={
                <>
                  <section className="space-y-3">
                    <SectionHeading title="Overview" size="sm" as="h3" />
                    <p className="max-w-[68ch] text-[15px] leading-7 text-zinc-300">
                      {details.overview || "No synopsis available yet."}
                    </p>
                  </section>

                  <MovieCastList
                    isLoading={false}
                    cast={details.cast}
                    onSelectActor={(actorId) => setSelectedActorId(actorId)}
                  />

                  <section className="space-y-4" aria-labelledby="tv-episodes-heading">
                    <SectionHeading
                      id="tv-episodes-heading"
                      title="Episodes"
                      size="sm"
                      as="h3"
                      count={season?.episodes?.length}
                    />
                    <TvShowSeasonSelector
                      seasons={details.seasons}
                      selectedSeason={selectedSeason}
                      setSelectedSeason={setSelectedSeason}
                      isLoggedIn={isLoggedIn}
                      dbShow={dbShow || null}
                      isCurrentSeasonAllWatched={isCurrentSeasonAllWatched}
                      isEntireSeriesAllWatched={isEntireSeriesAllWatched}
                      isActionInProgress={isActionInProgress !== null}
                      handleMarkSeasonWatched={handleMarkSeasonWatched}
                      handleMarkSeriesWatched={handleMarkSeriesWatched}
                    />
                    <div className="space-y-3" aria-busy={isLoading || undefined}>
                      {isLoading ? (
                        [1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
                      ) : !season || season.episodes.length === 0 ? (
                        <EmptyState icon="live_tv" title="No episodes yet" body="This season hasn't been listed." />
                      ) : (
                        season.episodes.map((ep) => (
                          <TvShowEpisodeCard
                            key={ep.id}
                            ep={ep}
                            isLoggedIn={isLoggedIn}
                            isActionInProgress={isActionInProgress !== null}
                            isHighlighted={ep.episode_number === Number(highlightEpisode)}
                            handleEpisodeWatchToggle={handleEpisodeWatchToggle}
                            handleEpisodeVote={handleEpisodeVote}
                            handleEpisodeRating={handleEpisodeRating}
                          />
                        ))
                      )}
                    </div>
                  </section>

                  {awards ? (
                    <TrophyShowcase awards={awards} title={details.name} onAwardClick={handleAwardClick} />
                  ) : null}
                </>
              }
              aside={
                <>
                  <ScoreBadge score={details.vote_average} />
                  <FactList
                    facts={[
                      firstAired
                        ? {
                            label: "First aired",
                            value: firstAired.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }),
                          }
                        : null,
                      details.number_of_seasons ? { label: "Seasons", value: details.number_of_seasons } : null,
                      details.number_of_episodes ? { label: "Episodes", value: details.number_of_episodes } : null,
                      dbShow ? { label: "You've watched", value: `${dbShow.totalEpisodesTracked} episodes` } : null,
                    ]}
                  />
                </>
              }
            />
          </>
        )}
      </MediaModal>

      {isOpen && data && details && (
        <TrailerPlayer
          movieId={details.id}
          movieTitle={details.name}
          isOpen={showTrailer}
          onClose={() => setShowTrailer(false)}
          mediaType="tv"
        />
      )}

      <ActorModal
        personId={selectedActorId}
        isOpen={!!selectedActorId}
        onClose={() => setSelectedActorId(null)}
        onSelectTvShow={(newShowId) => {
          setActiveShowId(newShowId);
          setSelectedActorId(null);
        }}
      />
    </>
  );
}
