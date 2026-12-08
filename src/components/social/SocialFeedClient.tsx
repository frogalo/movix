"use client";

import { EpisodeCode } from "@/components/ui/EpisodeCode";
import { pressable } from "@/lib/pressable";
import { useState, useEffect, useMemo, useSyncExternalStore } from "react";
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

export interface EpisodePosition {
  seasonNumber: number;
  episodeNumber: number;
}

export interface FeedFriend {
  id: string;
  name: string | null;
  image: string | null;
  isPrivate: boolean;
}

type FeedPerson = { id: string; name: string | null; image: string | null };

interface SocialFeedClientProps {
  feed: FeedGroupedItem[];
  /** Everyone the viewer follows, including people with no recent activity. */
  friends: FeedFriend[];
  /** Server render time, so the first client render matches the server's. */
  nowIso: string;
  myRatingMapObj: Record<number, number | null>;
  /** Furthest episode the viewer has watched, keyed by lowercased show title. */
  myProgress: Record<string, EpisodePosition>;
}

const MAX_RANGE_CHIPS = 3;
const MAX_POPULAR = 5;
const MAX_CATCH_UP = 4;
const MAX_FRIENDS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

const subscribeNoop = () => () => {};

const pad = (n: number) => n.toString().padStart(2, "0");
const epCode = (p: EpisodePosition) => `S${pad(p.seasonNumber)} E${pad(p.episodeNumber)}`;
const comparePosition = (a: EpisodePosition, b: EpisodePosition) =>
  a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber;

const itemTimestamp = (item: FeedGroupedItem) =>
  item.type === "rating" ? item.timestamp : item.latestTimestamp;

const itemPeople = (item: FeedGroupedItem): FeedPerson[] =>
  item.type === "rating" ? [item.user] : item.users || [];

const itemTitle = (item: FeedGroupedItem) =>
  item.type === "rating" ? item.movieTitle ?? `Movie #${item.movieId}` : item.showTitle;

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] || "A friend";

const railCardClasses =
  "flex w-full items-center gap-3 rounded-xl p-1.5 text-left outline-offset-2 transition-colors hover:bg-white/[0.05]";

function RailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500">{title}</h2>
      <Surface className="p-2">{children}</Surface>
    </section>
  );
}

function RailPoster({ item }: { item: FeedGroupedItem }) {
  const imageUrl = item.posterUrl || item.backdropUrl;
  return (
    <div className="relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-surface-container-high ring-1 ring-white/10">
      {imageUrl ? (
        <ImageWithLoader
          src={imageUrl}
          alt=""
          className="h-full w-full object-cover"
          wrapperClassName="absolute inset-0 h-full w-full"
          loaderSize={8}
        />
      ) : null}
    </div>
  );
}

/** Collapses sorted episodes into runs: S02 E04, E05, E06 -> "S02 E04–E06". */
function toEpisodeRanges(rows: EpisodePosition[]): string[] {
  const runs: Array<{ season: number; start: number; end: number }> = [];
  for (const row of rows) {
    const last = runs[runs.length - 1];
    if (last && last.season === row.seasonNumber && row.episodeNumber === last.end + 1) {
      last.end = row.episodeNumber;
    } else {
      runs.push({ season: row.seasonNumber, start: row.episodeNumber, end: row.episodeNumber });
    }
  }
  return runs.map((r) =>
    r.start === r.end
      ? `S${pad(r.season)} E${pad(r.start)}`
      : `S${pad(r.season)} E${pad(r.start)}–E${pad(r.end)}`
  );
}

function progressLabel(mine: EpisodePosition, theirs: EpisodePosition): string {
  const diff = comparePosition(mine, theirs);
  if (diff === 0) return "You're at the same episode";
  if (diff > 0) return `You're ahead · ${epCode(mine)}`;
  if (mine.seasonNumber === theirs.seasonNumber) {
    return `You're on ${epCode(mine)} · ${theirs.episodeNumber - mine.episodeNumber} behind`;
  }
  return `You're on ${epCode(mine)}`;
}

export function SocialFeedClient({ feed, friends, nowIso, myRatingMapObj, myProgress }: SocialFeedClientProps) {
  const [filterUserId, setFilterUserId] = useState<string | null>(null);
  // Modal states
  const [selectedMovie, setSelectedMovie] = useState<any | null>(null);
  const [selectedTvShowId, setSelectedTvShowId] = useState<number | null>(null);

  const [userLibrary, setUserLibrary] = useState<{ watchlists: any[]; ratings: any[] }>({
    watchlists: [],
    ratings: [],
  });

  // Days are calendar days in the viewer's timezone. The server doesn't know
  // it, so render in UTC until hydrated, then switch to local.
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const timeZone = hydrated ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";

  const groupedByDay = useMemo(() => {
    const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const dayKey = (date: Date) => dayKeyFormat.format(date); // YYYY-MM-DD

    const now = hydrated ? new Date() : new Date(nowIso);
    const todayKey = dayKey(now);
    const todayMs = Date.parse(todayKey);

    const labelFor = (key: string) => {
      const daysAgo = Math.round((todayMs - Date.parse(key)) / DAY_MS);
      if (daysAgo === 0) return "Today";
      if (daysAgo === 1) return "Yesterday";
      return new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        weekday: daysAgo > 0 && daysAgo < 7 ? "long" : undefined,
        month: "short",
        day: "numeric",
        year: key.slice(0, 4) !== todayKey.slice(0, 4) ? "numeric" : undefined,
      }).format(new Date(key));
    };

    const groups: Array<{ key: string; label: string; items: FeedGroupedItem[] }> = [];
    const visibleFeed = filterUserId
      ? feed.filter((item) => itemPeople(item).some((u) => u.id === filterUserId))
      : feed;
    for (const item of visibleFeed) {
      const key = dayKey(new Date(itemTimestamp(item)));
      const last = groups[groups.length - 1];
      if (last && last.key === key) {
        last.items.push(item);
      } else {
        groups.push({ key, label: labelFor(key), items: [item] });
      }
    }
    return groups;
  }, [feed, filterUserId, nowIso, hydrated, timeZone]);

  // Side-rail summaries, always computed from the whole feed.
  const { popular, catchUp, activityByUser } = useMemo(() => {
    const activityByUser = new Map<string, number>();
    const titles = new Map<string, { item: FeedGroupedItem; people: Map<string, FeedPerson> }>();
    const ahead = new Map<string, { item: FeedGroupedItem; mine: EpisodePosition; theirs: EpisodePosition; who: FeedPerson }>();

    for (const item of feed) {
      const people = itemPeople(item);
      people.forEach((u) => activityByUser.set(u.id, (activityByUser.get(u.id) ?? 0) + 1));

      const titleKey = item.type === "rating" ? `movie:${item.movieId}` : `tv:${item.showTitle.toLowerCase().trim()}`;
      const entry = titles.get(titleKey) ?? { item, people: new Map<string, FeedPerson>() };
      people.forEach((u) => entry.people.set(u.id, u));
      titles.set(titleKey, entry);

      if (item.type !== "episode_group") continue;
      const mine = myProgress[item.showTitle.toLowerCase().trim()];
      if (!mine) continue;
      for (const ep of item.episodes) {
        const best = ahead.get(titleKey);
        if (comparePosition(ep, mine) > 0 && (!best || comparePosition(ep, best.theirs) > 0)) {
          ahead.set(titleKey, { item, mine, theirs: ep, who: ep.user ?? people[0] });
        }
      }
    }

    return {
      activityByUser,
      popular: [...titles.values()]
        .filter((t) => t.people.size > 1)
        .sort((a, b) => b.people.size - a.people.size)
        .slice(0, MAX_POPULAR)
        .map((t) => ({ item: t.item, people: [...t.people.values()] })),
      catchUp: [...ahead.values()].slice(0, MAX_CATCH_UP),
    };
  }, [feed, myProgress]);

  // Most recently active first; the feed is already newest-first.
  const sortedFriends = useMemo(() => {
    const order = new Map<string, number>();
    feed.forEach((item, i) => itemPeople(item).forEach((u) => !order.has(u.id) && order.set(u.id, i)));
    return [...friends].sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
  }, [feed, friends]);
  const filterUser = filterUserId ? friends.find((f) => f.id === filterUserId) : null;

  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }),
    [timeZone]
  );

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
    if (item.type === "rating") {
      if (item.movieId) {
        setSelectedMovie({
          id: item.movieId,
          title: item.movieTitle || `Movie #${item.movieId}`,
          poster_path: item.posterUrl ? item.posterUrl.replace("https://image.tmdb.org/t/p/w300", "") : null,
        });
      }
      return;
    }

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
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-x-8 gap-y-10 xl:grid-cols-[minmax(0,1fr)_320px] min-[1800px]:grid-cols-[280px_minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-8">
        {filterUser && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-sm text-zinc-300">
            <span className="min-w-0 truncate">
              Showing only <span className="font-semibold text-white">{filterUser.name ?? "this member"}</span>
            </span>
            <button
              type="button"
              onClick={() => setFilterUserId(null)}
              className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-primary-fixed hover:bg-white/[0.06]"
            >
              Show everyone
            </button>
          </div>
        )}
        {groupedByDay.length === 0 && (
          <p className="py-10 text-center text-sm text-zinc-400">No recent activity from this person.</p>
        )}
        {groupedByDay.map((dayGroup) => (
          <section key={dayGroup.key} aria-label={dayGroup.label}>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500">
              {dayGroup.label}
            </h2>

            <ul className="space-y-2">
              {dayGroup.items.map((item, idx) => {
                const isRating = item.type === "rating";
                const ratingItem = item.type === "rating" ? item : null;
                const groupItem = item.type === "episode_group" ? item : null;
                // Wide frame fills the card edge; the poster is only a fallback.
                const imageUrl = item.backdropUrl || item.posterUrl;

                // Several people can log the same episode; count each once.
                const episodeMap = new Map<string, EpisodePosition & { episodeName: string | null }>();
                groupItem?.episodes.forEach((ep) => {
                  const key = `${ep.seasonNumber}-${ep.episodeNumber}`;
                  if (!episodeMap.has(key)) {
                    episodeMap.set(key, {
                      seasonNumber: ep.seasonNumber,
                      episodeNumber: ep.episodeNumber,
                      episodeName: ep.episodeName,
                    });
                  }
                });
                const episodes = Array.from(episodeMap.values()).sort(comparePosition);
                const singleEpisode = episodes.length === 1 ? episodes[0] : null;
                const ranges = toEpisodeRanges(episodes);
                const hiddenRanges = ranges.length - MAX_RANGE_CHIPS;

                const myRating = ratingItem ? myRatingMapObj[ratingItem.movieId] : undefined;
                const userHasRatedMovie = !!ratingItem && ratingItem.movieId in myRatingMapObj;
                const myPosition = groupItem ? myProgress[groupItem.showTitle.toLowerCase().trim()] : undefined;
                const theirPosition = episodes[episodes.length - 1];

                const title = itemTitle(item);
                const people = itemPeople(item);
                const timestamp = itemTimestamp(item);

                return (
                  <li key={`${dayGroup.key}-${idx}`}>
                    <Surface
                      as="article"
                      {...pressable(() => handleCoverClick(item), `Open ${title}`)}
                      className="group flex min-h-[112px] cursor-pointer overflow-hidden outline-offset-2 transition-colors hover:border-white/15 hover:bg-surface-container/70"
                    >
                      <div className="relative w-28 shrink-0 self-stretch overflow-hidden bg-surface-container-high sm:w-44 lg:w-52">
                        {imageUrl ? (
                          <ImageWithLoader
                            src={imageUrl}
                            alt=""
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            wrapperClassName="absolute inset-0 h-full w-full"
                            loaderSize={10}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-600">
                            <Icon name={isRating ? "movie" : "live_tv"} size={24} />
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-4 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2">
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
                                    sizeClassName="w-6 h-6 ring-2 ring-surface-container-low"
                                    textClassName="text-[10px]"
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
                                ? "rated a movie"
                                : singleEpisode
                                  ? "watched an episode"
                                  : `watched ${episodes.length} episodes`}
                            </p>
                          </div>
                          <time dateTime={timestamp} className="shrink-0 text-xs tabular-nums text-zinc-500">
                            {timeFormat.format(new Date(timestamp))}
                          </time>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <h3 className="line-clamp-2 min-w-0 font-display text-base font-bold leading-tight tracking-[-0.01em] text-white transition-colors group-hover:text-primary-fixed sm:text-lg">
                            {title}
                          </h3>
                          {ratingItem?.rating ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary-container/10 px-2 py-1 text-sm font-semibold tabular-nums text-white">
                              <Icon name="star" size={15} filled className="text-primary-container" />
                              {ratingItem.rating}
                              <span className="text-xs font-medium text-zinc-400">/10</span>
                            </span>
                          ) : null}
                        </div>

                        {groupItem && (
                          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-zinc-400">
                            {ranges.slice(0, MAX_RANGE_CHIPS).map((range) => (
                              <EpisodeCode key={range} code={range} />
                            ))}
                            {hiddenRanges > 0 && <span className="text-xs">+{hiddenRanges} more</span>}
                            {singleEpisode?.episodeName && (
                              <span className="min-w-0 truncate">{singleEpisode.episodeName}</span>
                            )}
                          </div>
                        )}

                        {(userHasRatedMovie || myPosition) && (
                          <div className="flex flex-wrap gap-2 pt-0.5">
                            {userHasRatedMovie && (
                              <Chip icon="star" tone="accent">
                                You rated {myRating || "—"}/10
                              </Chip>
                            )}
                            {myPosition && theirPosition && (
                              <Chip icon="check_circle">{progressLabel(myPosition, theirPosition)}</Chip>
                            )}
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

      {/* Side rail: one column on xl, split either side of the feed on ultrawide. */}
      <div className="hidden xl:sticky xl:top-12 xl:flex xl:flex-col xl:gap-8 xl:self-start min-[1800px]:contents">
        <aside className="min-[1800px]:sticky min-[1800px]:top-12 min-[1800px]:order-first min-[1800px]:self-start">
          <RailSection title="Following">
            <ul>
              {sortedFriends.slice(0, MAX_FRIENDS).map((friend) => {
                const count = activityByUser.get(friend.id) ?? 0;
                const active = filterUserId === friend.id;
                return (
                  <li key={friend.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={count === 0}
                      aria-pressed={active}
                      onClick={() => setFilterUserId(active ? null : friend.id)}
                      title={count ? `Show only ${friend.name ?? "this member"}` : undefined}
                      className={`${railCardClasses} min-w-0 flex-1 disabled:cursor-default disabled:hover:bg-transparent ${
                        active ? "bg-primary-container/10 hover:bg-primary-container/15" : ""
                      }`}
                    >
                      <UserAvatar image={friend.image} name={friend.name} sizeClassName="w-8 h-8" textClassName="text-[11px]" />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm font-semibold ${count ? "text-zinc-100" : "text-zinc-400"}`}>
                          {friend.name ?? "movix member"}
                        </span>
                        <span className="block truncate text-xs text-zinc-500">
                          {friend.isPrivate
                            ? "Private profile"
                            : count
                              ? `${count} recent update${count > 1 ? "s" : ""}`
                              : "Nothing recent"}
                        </span>
                      </span>
                    </button>
                    <Link
                      href={`/users/${friend.id}`}
                      aria-label={`Open ${friend.name ?? "member"}'s profile`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200"
                    >
                      <Icon name="chevron_right" size={18} />
                    </Link>
                  </li>
                );
              })}
            </ul>
            {sortedFriends.length > MAX_FRIENDS && (
              <p className="px-2 pb-1 pt-2 text-xs text-zinc-500">+{sortedFriends.length - MAX_FRIENDS} more</p>
            )}
          </RailSection>
        </aside>

        {(popular.length > 0 || catchUp.length > 0) && (
          <aside className="space-y-8 min-[1800px]:sticky min-[1800px]:top-12 min-[1800px]:self-start">
            {catchUp.length > 0 && (
              <RailSection title="Friends are ahead of you">
                <ul>
                  {catchUp.map(({ item, mine, theirs, who }) => (
                    <li key={itemTitle(item)}>
                      <button type="button" onClick={() => handleCoverClick(item)} className={railCardClasses}>
                        <RailPoster item={item} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-zinc-100">{itemTitle(item)}</span>
                          <span className="mt-0.5 block truncate text-xs text-zinc-400">
                            {firstName(who?.name ?? null)} is on {epCode(theirs)}
                          </span>
                          <span className="block truncate text-xs text-zinc-500">You&apos;re on {epCode(mine)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </RailSection>
            )}

            {popular.length > 0 && (
              <RailSection title="Popular with friends">
                <ul>
                  {popular.map(({ item, people }) => (
                    <li key={`${item.type}-${itemTitle(item)}`}>
                      <button type="button" onClick={() => handleCoverClick(item)} className={railCardClasses}>
                        <RailPoster item={item} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-zinc-100">{itemTitle(item)}</span>
                          <span className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                            <span className="flex shrink-0 -space-x-1.5">
                              {people.slice(0, 4).map((u) => (
                                <UserAvatar
                                  key={u.id}
                                  image={u.image}
                                  name={u.name}
                                  sizeClassName="w-5 h-5 ring-1 ring-surface-container-low"
                                  textClassName="text-[9px]"
                                />
                              ))}
                            </span>
                            {people.length} friends
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </RailSection>
            )}
          </aside>
        )}
      </div>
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
