"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Button,
  EmptyState,
  FactList,
  MediaBody,
  MediaHero,
  MediaModal,
  MediaModalSkeleton,
  SectionHeading,
  SegmentedControl,
} from "@/components/ui";
import { PosterCard } from "@/components/ui/PosterCard";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";

export type PersonCredit = {
  id: number;
  title: string;
  media_type: "movie" | "tv";
  character: string;
  release_date: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  overview: string;
  episode_count?: number | null;
};

import { TrophyShowcase } from "@/components/common/TrophyShowcase";
import { AwardsSummary } from "@/lib/awards";

export type PersonDetails = {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department: string;
  gender: number;
  popularity: number;
  imdb_id: string | null;
  also_known_as: string[];
  homepage: string | null;
  photos: string[];
  awards?: AwardsSummary;
  credits: {
    cast: PersonCredit[];
  };
};

interface ActorModalProps {
  personId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectMovie?: (movie: any) => void;
  onSelectTvShow?: (showId: number | string) => void;
}

export function ActorModal({
  personId,
  isOpen,
  onClose,
  onSelectMovie,
  onSelectTvShow,
}: ActorModalProps) {
  const [data, setData] = useState<PersonDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "movie" | "tv">("all");
  const [isBioExpanded, setIsBioExpanded] = useState(false);
  const [showAllCredits, setShowAllCredits] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (personId && isOpen) {
      setIsLoading(true);
      setIsBioExpanded(false);
      setActiveTab("all");
      setShowAllCredits(false);

      fetch(`/api/person/${personId}`)
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch person details");
          return res.json();
        })
        .then((personData: PersonDetails) => {
          setData(personData);
        })
        .catch((err) => {
          console.error("[ACTOR_MODAL_FETCH_ERROR]", err);
          setData(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      setData(null);
    }
  }, [personId, isOpen, reloadKey]);

  const castCredits = useMemo(() => data?.credits?.cast || [], [data]);

  const filteredCredits = useMemo(() => {
    if (activeTab === "all") return castCredits;
    return castCredits.filter((c) => c.media_type === activeTab);
  }, [castCredits, activeTab]);

  const movieCount = useMemo(
    () => castCredits.filter((c) => c.media_type === "movie").length,
    [castCredits]
  );
  const tvCount = useMemo(
    () => castCredits.filter((c) => c.media_type === "tv").length,
    [castCredits]
  );

  const calculateAge = (birthday: string, deathday: string | null) => {
    const birthDate = new Date(birthday);
    const endDate = deathday ? new Date(deathday) : new Date();
    let age = endDate.getFullYear() - birthDate.getFullYear();
    const m = endDate.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && endDate.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleMediaClick = (credit: PersonCredit) => {
    if (credit.media_type === "tv") {
      if (onSelectTvShow) {
        onSelectTvShow(credit.id);
      }
    } else {
      if (onSelectMovie) {
        onSelectMovie({
          id: credit.id,
          title: credit.title,
          poster_path: credit.poster_path,
          backdrop_path: credit.backdrop_path,
          release_date: credit.release_date,
          vote_average: credit.vote_average,
          vote_count: credit.vote_count,
          overview: credit.overview,
        });
      }
    }
  };

  const handleAwardClick = async (award: any) => {
    if (!award.forWork) return;
    const workName = award.forWork.trim().toLowerCase();

    // 1. Try to find the title in the actor's cast credits
    const creditMatch = data?.credits?.cast?.find((c: any) => {
      const titleLower = (c.title || c.name || '').toLowerCase();
      return titleLower === workName || titleLower.includes(workName) || workName.includes(titleLower);
    });

    if (creditMatch) {
      handleMediaClick(creditMatch);
      return;
    }

    // 2. Search TMDB API for the movie/tv show
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(award.forWork)}`);
      if (res.ok) {
        const searchData = await res.json();
        const match = searchData.results?.find((r: any) => r.media_type === 'movie' || r.media_type === 'tv') || searchData.results?.[0];
        if (match) {
          if (match.media_type === 'tv' && onSelectTvShow) {
            onSelectTvShow(match.id);
          } else if (onSelectMovie) {
            onSelectMovie({
              id: match.id,
              title: match.title || match.name,
              poster_path: match.poster_path,
              backdrop_path: match.backdrop_path,
              release_date: match.release_date || match.first_air_date,
              vote_average: match.vote_average,
              vote_count: match.vote_count,
              overview: match.overview,
            });
          }
        }
      }
    } catch (e) {
      console.error('[AWARD_CLICK_SEARCH_ERROR]', e);
    }
  };

  const knownFor = [...castCredits]
    .filter((c) => c.backdrop_path)
    .sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0))[0];
  const birthYear = data?.birthday ? new Date(data.birthday).getFullYear() : null;
  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" });
  const visibleCredits = showAllCredits ? filteredCredits : filteredCredits.slice(0, 24);
  const awards = data?.awards?.hasAwards ? data.awards : null;
  const bioIsLong = (data?.biography?.length ?? 0) > 420;

  return (
    <MediaModal isOpen={isOpen} onClose={onClose} labelledBy="actor-modal-title" busy={isLoading} zIndex={110}>
      {isLoading ? (
        <MediaModalSkeleton posterShape="portrait" />
      ) : !data ? (
        <div className="px-5 pb-12 pt-24 md:px-10">
          <h2 id="actor-modal-title" className="sr-only">Person</h2>
          <EmptyState
            icon="person_off"
            title="Couldn't load this person"
            body="Check your connection and try again."
            action={
              <div className="flex gap-2.5">
                <Button variant="primary" icon="refresh" onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </Button>
                <Button onClick={onClose}>Close</Button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <MediaHero
            titleId="actor-modal-title"
            title={data.name}
            backdrop={knownFor?.backdrop_path ? `https://image.tmdb.org/t/p/w1280${knownFor.backdrop_path}` : null}
            poster={data.profile_path ? `https://image.tmdb.org/t/p/h632${data.profile_path}` : null}
            posterShape="portrait"
            fallbackIcon="person"
            eyebrowChips={awards ? <TrophyShowcase awards={awards} variant="badge-only" /> : null}
            meta={[
              data.known_for_department || null,
              birthYear
                ? data.deathday
                  ? `${birthYear}–${new Date(data.deathday).getFullYear()}`
                  : `Born ${birthYear}`
                : null,
              data.place_of_birth || null,
            ]}
          />

          <MediaBody
            main={
              <>
                {data.biography ? (
                  <section className="space-y-3">
                    <SectionHeading title="Biography" size="sm" as="h3" />
                    <p
                      className={`max-w-[68ch] whitespace-pre-line text-[15px] leading-7 text-zinc-300 ${
                        !isBioExpanded && bioIsLong ? "line-clamp-5" : ""
                      }`}
                    >
                      {data.biography}
                    </p>
                    {bioIsLong ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={isBioExpanded ? "expand_less" : "expand_more"}
                        onClick={() => setIsBioExpanded(!isBioExpanded)}
                        aria-expanded={isBioExpanded}
                        className="-ml-3"
                      >
                        {isBioExpanded ? "Show less" : "Read more"}
                      </Button>
                    ) : null}
                  </section>
                ) : null}

                {awards ? <TrophyShowcase awards={awards} onAwardClick={handleAwardClick} /> : null}

              </>
            }
            full={
              <>
                <section className="space-y-4">
                  <SectionHeading
                    title="Filmography"
                    size="sm"
                    as="h3"
                    action={
                      movieCount > 0 && tvCount > 0 ? (
                        <SegmentedControl
                          label="Filter filmography"
                          size="sm"
                          value={activeTab}
                          onChange={(v) => {
                            setActiveTab(v);
                            setShowAllCredits(false);
                          }}
                          segments={[
                            { value: "all", label: "All", count: castCredits.length },
                            { value: "movie", label: "Movies", count: movieCount },
                            { value: "tv", label: "Series", count: tvCount },
                          ]}
                        />
                      ) : null
                    }
                  />
                  {filteredCredits.length === 0 ? (
                    <EmptyState icon="movie" title="No titles here" body="Try another filter." />
                  ) : (
                    <>
                      <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 md:grid-cols-6 md:gap-x-4">
                        {visibleCredits.map((item) => {
                          const year = item.release_date ? item.release_date.split("-")[0] : "";
                          return (
                            <li key={`${item.media_type}-${item.id}`}>
                              <PosterCard
                                title={item.title}
                                kind={item.media_type === "tv" ? "tv" : "movie"}
                                image={item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : null}
                                meta={[year, item.character].filter(Boolean).join(" · ") || undefined}
                                onSelect={() => handleMediaClick(item)}
                              />
                            </li>
                          );
                        })}
                      </ul>
                      {filteredCredits.length > visibleCredits.length ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon="expand_more"
                          onClick={() => setShowAllCredits(true)}
                        >
                          Show all {filteredCredits.length}
                        </Button>
                      ) : null}
                    </>
                  )}
                </section>

                {data.photos && data.photos.length > 1 ? (
                  <section className="space-y-4">
                    <SectionHeading title="Photos" size="sm" as="h3" count={data.photos.length} />
                    <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 hide-scrollbar md:-mx-1 md:px-1">
                      {data.photos.map((photoPath, idx) => (
                        <div
                          key={idx}
                          className="aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-xl bg-surface-container-high ring-1 ring-white/[0.07]"
                        >
                          <ImageWithLoader
                            src={`https://image.tmdb.org/t/p/w185${photoPath}`}
                            alt={`${data.name}, photo ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}
              </>
            }
            aside={
              <FactList
                facts={[
                  data.known_for_department ? { label: "Known for", value: data.known_for_department } : null,
                  data.birthday
                    ? {
                        label: "Born",
                        value: data.deathday
                          ? formatDate(data.birthday)
                          : `${formatDate(data.birthday)} (${calculateAge(data.birthday, null)})`,
                      }
                    : null,
                  data.deathday
                    ? {
                        label: "Died",
                        value: `${formatDate(data.deathday)}${data.birthday ? ` (${calculateAge(data.birthday, data.deathday)})` : ""}`,
                      }
                    : null,
                  data.place_of_birth ? { label: "Birthplace", value: data.place_of_birth } : null,
                  castCredits.length ? { label: "Credits", value: castCredits.length } : null,
                ]}
              />
            }
          />
        </>
      )}
    </MediaModal>
  );
}
