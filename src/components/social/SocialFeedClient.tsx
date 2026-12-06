"use client";

import { EpisodeCode } from "@/components/ui/EpisodeCode";
import { pressable } from "@/lib/pressable";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Chip, Icon, Surface } from "@/components/ui";
import { UserAvatar } from "@/components/common/UserAvatar";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { MovieModal } from "@/components/movie/MovieModal";
import { TvShowModal } from "@/components/tv/TvShowModal";

import type {
  EpisodeDetail,
  FeedRatingItem,
  FeedEpisodeGroupItem,
  FeedGroupedItem,
} from "@/app/api/social/feed/route";

export type {
  EpisodeDetail,
  FeedRatingItem,
  FeedEpisodeGroupItem,
  FeedGroupedItem,
};

export interface DayGroup {
  dayLabel: string;
  items: FeedGroupedItem[];
}

interface SocialFeedClientProps {
  groupedByDay: DayGroup[];
  myRatingMapObj: Record<number, number | null>;
  myWatchedShowKeysArr: string[];
}

function formatTimeAgo(timestampStr: string): string {
  try {
    const date = new Date(timestampStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;

    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  } catch {
    return "";
  }
}

export function SocialFeedClient({
  groupedByDay,
  myRatingMapObj,
  myWatchedShowKeysArr,
}: SocialFeedClientProps) {
  // Modal states
  const [selectedMovie, setSelectedMovie] = useState<any | null>(null);
  const [selectedTvShowId, setSelectedTvShowId] = useState<number | null>(null);

  const [userLibrary, setUserLibrary] = useState<{ watchlists: any[]; ratings: any[] }>({
    watchlists: [],
    ratings: [],
  });

  const myWatchedShowKeys = new Set(myWatchedShowKeysArr);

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

  const handleCoverClick = async (item: FeedGroupedItem) => {
    const isRating = item.type === "rating";

    if (isRating) {
      if (item.movieId) {
        setSelectedMovie({
          id: item.movieId,
          title: item.movieTitle || `Movie #${item.movieId}`,
          poster_path: item.posterUrl ? item.posterUrl.replace("https://image.tmdb.org/t/p/w300", "") : null,
        });
      }
    } else {
      let tmdbId = item.showTmdbId;

      if (!tmdbId && item.showTitle) {
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(item.showTitle)}`);
          if (res.ok) {
            const searchData = await res.json();
            const tvMatch = searchData.results?.find(
              (r: any) => r.media_type === "tv" || r.first_air_date
            );
            if (tvMatch) tmdbId = tvMatch.id;
          }
        } catch { /* ignore */ }
      }

      if (tmdbId) {
        setSelectedTvShowId(tmdbId);
      }
    }
  };

  return (
    <>
      <div className="space-y-10">
        {groupedByDay.map((dayGroup, dayIdx) => (
          <section key={dayIdx} aria-label={dayGroup.dayLabel}>
            <div className="mb-4 flex items-center gap-4">
              <h2 className="font-display text-base font-semibold text-zinc-100">{dayGroup.dayLabel}</h2>
              <div className="h-px flex-1 bg-white/[0.07]" />
            </div>

            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {dayGroup.items.map((item, idx) => {
                const isRating = item.type === "rating";
                const posterUrl = item.posterUrl;
                const backdropUrl = item.backdropUrl;
                const cardImageUrl = backdropUrl || posterUrl;
                const movieTitle = isRating ? item.movieTitle : null;
                const ratingItem = isRating ? item : null;
                const groupItem = !isRating ? item : null;

                // Group episodes by season & episode number to deduplicate rows
                const uniqueEpisodeMap = new Map<string, {
                  seasonNumber: number;
                  episodeNumber: number;
                  episodeName: string | null;
                  users: Array<{ id: string; name: string | null; image: string | null }>;
                }>();

                if (!isRating && groupItem) {
                  groupItem.episodes.forEach((ep) => {
                    const key = `S${ep.seasonNumber}-E${ep.episodeNumber}`;
                    if (!uniqueEpisodeMap.has(key)) {
                      uniqueEpisodeMap.set(key, {
                        seasonNumber: ep.seasonNumber,
                        episodeNumber: ep.episodeNumber,
                        episodeName: ep.episodeName,
                        users: [],
                      });
                    }
                    const row = uniqueEpisodeMap.get(key)!;
                    const epUser = ep.user;
                    if (epUser && !row.users.some((u) => u.id === epUser.id)) {
                      row.users.push(epUser);
                    }
                  });
                }

                const uniqueEpisodeRows = Array.from(uniqueEpisodeMap.values()).sort(
                  (a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber
                );

                const isSingleEpisodeGroup = !isRating && uniqueEpisodeRows.length === 1;
                const singleEpRow = !isRating && uniqueEpisodeRows.length === 1 ? uniqueEpisodeRows[0] : null;

                const myRating = isRating ? myRatingMapObj[ratingItem!.movieId] : undefined;
                const userHasRatedMovie = isRating && ratingItem!.movieId in myRatingMapObj;
                const userHasWatchedShow =
                  !isRating &&
                  myWatchedShowKeys.has(groupItem!.showTitle.toLowerCase().trim());

                const title = isRating
                  ? movieTitle ?? `Movie #${ratingItem!.movieId}`
                  : groupItem!.showTitle;
                const people = isRating ? [ratingItem!.user] : groupItem!.users || [];
                const epCode = (row: { seasonNumber: number; episodeNumber: number }) =>
                  `S${row.seasonNumber.toString().padStart(2, "0")} E${row.episodeNumber.toString().padStart(2, "0")}`;

                return (
                  <li key={idx}>
                    <Surface
                      as="article"
                      {...pressable(() => handleCoverClick(item), `Open ${title}`)}
                      className="group flex h-full cursor-pointer gap-4 p-3 outline-offset-2 transition-colors hover:border-white/15 hover:bg-surface-container/70 sm:p-4"
                    >
                      <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl bg-surface-container-high ring-1 ring-white/10 sm:w-24">
                        {posterUrl || cardImageUrl ? (
                          <ImageWithLoader
                            src={(posterUrl || cardImageUrl)!}
                            alt=""
                            className="h-full w-full object-cover"
                            wrapperClassName="absolute inset-0 h-full w-full"
                            loaderSize={10}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-600">
                            <Icon name={isRating ? "movie" : "live_tv"} size={28} />
                          </div>
                        )}
                        <span
                          className={`absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md border bg-black/55 backdrop-blur-md ${
                            isRating ? "border-media-movie/30 text-media-movie" : "border-media-tv/30 text-media-tv"
                          }`}
                        >
                          <Icon name={isRating ? "movie" : "live_tv"} size={14} />
                          <span className="sr-only">{isRating ? "Movie" : "TV series"}</span>
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex shrink-0 -space-x-2">
                              {people.map((u) => (
                                <Link
                                  key={u.id}
                                  href={`/users/${u.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  title={u.name ?? "Member"}
                                  className="rounded-full"
                                >
                                  <UserAvatar
                                    image={u.image}
                                    name={u.name}
                                    sizeClassName="w-7 h-7 ring-2 ring-surface-container-low"
                                    textClassName="text-[11px]"
                                  />
                                </Link>
                              ))}
                            </div>
                            <p className="min-w-0 truncate text-[13px] leading-snug text-zinc-400">
                              {people.map((u, index) => (
                                <span key={u.id}>
                                  <Link
                                    href={`/users/${u.id}`}
                                    onClick={(e) => e.stopPropagation()}
                                    className="font-semibold text-zinc-100 transition-colors hover:text-primary-fixed"
                                  >
                                    {u.name ?? "movix member"}
                                  </Link>
                                  {index < people.length - 1 && ", "}
                                </span>
                              ))}{" "}
                              {isRating
                                ? "rated"
                                : uniqueEpisodeRows.length === 1
                                  ? "watched"
                                  : `watched ${uniqueEpisodeRows.length} episodes`}
                            </p>
                          </div>
                          <time className="shrink-0 text-xs text-zinc-400">
                            {formatTimeAgo(isRating ? ratingItem!.timestamp : groupItem!.latestTimestamp)}
                          </time>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <h3 className="line-clamp-2 min-w-0 font-display text-lg font-bold leading-tight tracking-[-0.01em] text-white transition-colors group-hover:text-primary-fixed">
                            {title}
                          </h3>
                          {isRating && ratingItem!.rating ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary-container/10 px-2 py-1 text-sm font-semibold tabular-nums text-white">
                              <Icon name="star" size={15} filled className="text-primary-container" />
                              {ratingItem!.rating}
                              <span className="text-xs font-medium text-zinc-400">/10</span>
                            </span>
                          ) : null}
                        </div>

                        {!isRating && isSingleEpisodeGroup && singleEpRow && (
                          <p className="flex min-w-0 items-center gap-2 text-sm text-zinc-400">
                            <EpisodeCode code={epCode(singleEpRow)} />
                            {singleEpRow.episodeName && <span className="truncate">{singleEpRow.episodeName}</span>}
                          </p>
                        )}

                        {!isRating && !isSingleEpisodeGroup && (() => {
                          const MAX_VISIBLE = 4;
                          const visibleRows = uniqueEpisodeRows.slice(0, MAX_VISIBLE);
                          const hiddenCount = uniqueEpisodeRows.length - MAX_VISIBLE;
                          return (
                            <ul className="space-y-1.5">
                              {visibleRows.map((row, i) => (
                                <li key={i} className="flex items-center justify-between gap-2 text-[13px]">
                                  <span className="flex min-w-0 items-center gap-2">
                                    <EpisodeCode code={epCode(row)} />
                                    {row.episodeName && <span className="truncate text-zinc-400">{row.episodeName}</span>}
                                  </span>
                                  {row.users.length > 0 && groupItem!.users.length > 1 && (
                                    <span className="flex shrink-0 -space-x-1.5">
                                      {row.users.map((u) => (
                                        <UserAvatar
                                          key={u.id}
                                          image={u.image}
                                          name={u.name}
                                          sizeClassName="w-5 h-5 ring-1 ring-surface-container-low"
                                          textClassName="text-[11px]"
                                        />
                                      ))}
                                    </span>
                                  )}
                                </li>
                              ))}
                              {hiddenCount > 0 && (
                                <li className="text-xs text-zinc-400">
                                  +{hiddenCount} more episode{hiddenCount > 1 ? "s" : ""}
                                </li>
                              )}
                            </ul>
                          );
                        })()}

                        {(userHasRatedMovie || userHasWatchedShow) && (
                          <div className="mt-auto flex flex-wrap gap-2 pt-1">
                            {userHasRatedMovie && (
                              <Chip icon="star" tone="accent">
                                You rated {myRating || "—"}/10
                              </Chip>
                            )}
                            {userHasWatchedShow && <Chip icon="check_circle">You watch this</Chip>}
                          </div>
                        )}
                      </div>
                    </Surface>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {/* Movie Modal */}
      <MovieModal
        movie={selectedMovie}
        isOpen={!!selectedMovie}
        onClose={() => setSelectedMovie(null)}
        userLibrary={userLibrary}
        onLibraryUpdate={fetchUserLibrary}
      />

      {/* TV Show Modal */}
      <TvShowModal
        showId={selectedTvShowId}
        isOpen={!!selectedTvShowId}
        onClose={() => setSelectedTvShowId(null)}
        onLibraryUpdate={fetchUserLibrary}
      />
    </>
  );
}