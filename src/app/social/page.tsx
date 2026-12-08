import { TMDB_BASE_URL } from '@/lib/config';
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';
import { ButtonLink, EmptyState } from "@/components/ui";
import { PageContainer, PageHeader } from "@/components/ui/PageShell";
import {
  SocialFeedClient,
  FeedGroupedItem,
  FeedRatingItem,
  FeedEpisodeGroupItem,
  EpisodePosition,
} from "@/components/social/SocialFeedClient";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w300";
const TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/w780";

const FEED_SIZE = 40;
const EPISODE_FETCH_LIMIT = 300;
const DAY_MS = 24 * 60 * 60 * 1000;

async function getFeedWithPosters(feed: FeedGroupedItem[], apiKey: string | undefined) {
  const movieIds = [
    ...new Set(
      feed
        .filter((i): i is FeedRatingItem => i.type === "rating")
        .map((i) => i.movieId)
    ),
  ];

  const moviePosters = apiKey
    ? await Promise.all(
        movieIds.map(async (id) => {
          try {
            const res = await fetch(`${TMDB_BASE_URL}/movie/${id}?api_key=${apiKey}`, {
              next: { revalidate: 3600 },
            });
            if (res.ok) {
              const data = await res.json();
              return {
                id,
                posterPath: data.poster_path as string | null,
                backdropPath: data.backdrop_path as string | null,
                title: data.title as string,
              };
            }
          } catch { /* ignore */ }
          return { id, posterPath: null, backdropPath: null, title: null };
        })
      )
    : [];

  const movieMap = new Map(moviePosters.map((p) => [p.id, p]));

  const tvPosterMap = new Map<string, string>();
  const tvBackdropMap = new Map<string, string>();
  const tvGroupsNeedingPoster = feed.filter(
    (i): i is FeedEpisodeGroupItem =>
      i.type === "episode_group" && (!i.showPosterPath || !i.showPosterPath.startsWith("/"))
  );

  if (apiKey && tvGroupsNeedingPoster.length > 0) {
    const uniqueTvKeys = [
      ...new Map(
        tvGroupsNeedingPoster.map((s) => [
          s.showTitle.toLowerCase().trim(),
          { title: s.showTitle, tmdbId: s.showTmdbId },
        ])
      ).values(),
    ];

    await Promise.all(
      uniqueTvKeys.map(async (item) => {
        try {
          if (item.tmdbId) {
            const res = await fetch(`${TMDB_BASE_URL}/tv/${item.tmdbId}?api_key=${apiKey}`, {
              next: { revalidate: 3600 },
            });
            if (res.ok) {
              const data = await res.json();
              if (data.poster_path) {
                tvPosterMap.set(item.title.toLowerCase().trim(), data.poster_path);
              }
              if (data.backdrop_path) {
                tvBackdropMap.set(item.title.toLowerCase().trim(), data.backdrop_path);
              }
              if (data.poster_path || data.backdrop_path) return;
            }
          }

          const searchRes = await fetch(
            `${TMDB_BASE_URL}/search/tv?api_key=${apiKey}&query=${encodeURIComponent(item.title)}`,
            { next: { revalidate: 3600 } }
          );
          if (searchRes.ok) {
            const searchData = await searchRes.json();
            const match = searchData.results?.find((r: any) => r.poster_path);
            if (match?.poster_path) {
              tvPosterMap.set(item.title.toLowerCase().trim(), match.poster_path);
            }
            if (match?.backdrop_path) {
              tvBackdropMap.set(item.title.toLowerCase().trim(), match.backdrop_path);
            }
          }
        } catch { /* ignore */ }
      })
    );
  }

  // Episode names are often missing from imported libraries. A name is only
  // shown for single-episode entries, so only those are looked up.
  const episodeNameMap = new Map<string, string>();
  if (apiKey) {
    const missingNames = new Map<string, { tmdbId: number; season: number; episode: number }>();
    for (const item of feed) {
      if (item.type !== "episode_group" || !item.showTmdbId) continue;
      const first = item.episodes[0];
      const isSingle = item.episodes.every(
        (e) => e.seasonNumber === first.seasonNumber && e.episodeNumber === first.episodeNumber
      );
      if (!isSingle || item.episodes.some((e) => e.episodeName)) continue;
      missingNames.set(`${item.showTmdbId}-${first.seasonNumber}-${first.episodeNumber}`, {
        tmdbId: item.showTmdbId,
        season: first.seasonNumber,
        episode: first.episodeNumber,
      });
    }

    await Promise.all(
      [...missingNames].map(async ([key, ep]) => {
        try {
          const res = await fetch(
            `${TMDB_BASE_URL}/tv/${ep.tmdbId}/season/${ep.season}/episode/${ep.episode}?api_key=${apiKey}`,
            { next: { revalidate: 86400 } }
          );
          if (res.ok) {
            const data = await res.json();
            if (data.name) episodeNameMap.set(key, data.name as string);
          }
        } catch { /* ignore */ }
      })
    );
  }

  return feed.map((item) => {
    if (item.type === "rating") {
      const info = movieMap.get(item.movieId);
      return {
        ...item,
        posterUrl: info?.posterPath ? TMDB_IMAGE_BASE + info.posterPath : null,
        backdropUrl: info?.backdropPath ? TMDB_BACKDROP_BASE + info.backdropPath : null,
        movieTitle: info?.title ?? null,
      };
    }

    const key = item.showTitle.toLowerCase().trim();
    const fetchedPoster = tvPosterMap.get(key);
    const backdropPath = item.showBackdropPath?.startsWith("/")
      ? item.showBackdropPath
      : tvBackdropMap.get(key);
    const posterPath = item.showPosterPath || fetchedPoster;

    return {
      ...item,
      episodes: item.episodes.map((e) => ({
        ...e,
        episodeName:
          e.episodeName ??
          episodeNameMap.get(`${item.showTmdbId}-${e.seasonNumber}-${e.episodeNumber}`) ??
          null,
      })),
      posterUrl: posterPath ? (posterPath.startsWith("http") ? posterPath : TMDB_IMAGE_BASE + posterPath) : null,
      backdropUrl: backdropPath ? TMDB_BACKDROP_BASE + backdropPath : null,
    };
  });
}

export default async function SocialPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  const currentUserId = session.user.id;
  const apiKey = process.env.TMDB_API_KEY;

  const follows = await prisma.follow.findMany({
    where: { followerId: currentUserId },
    select: {
      followingId: true,
      following: { select: { id: true, name: true, image: true, isPrivate: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const followedUserIds = follows.map((f) => f.followingId);
  const friends = follows.map((f) => f.following);

  if (followedUserIds.length === 0) {
    return (
      <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]">
        <PageContainer className="max-w-3xl!">
        <PageHeader
          title="Social"
          description="Ratings and episodes from the people you follow."
          actions={
            <ButtonLink href="/social/search" icon="person_search">
              Find friends
            </ButtonLink>
          }
        />
          <EmptyState
            icon="group_add"
            title="You aren't following anyone yet"
            body="Follow other movix members to see their movie ratings and series activity here."
            action={
              <ButtonLink href="/social/search" variant="primary" icon="search">
                Find people to follow
              </ButtonLink>
            }
          />
        </PageContainer>
      </main>
    );
  }

  const [myRatings, myWatchedEpisodes, recentRatings, recentEpisodes] = await Promise.all([
    prisma.rating.findMany({
      where: { userId: currentUserId },
      select: { movieId: true, rating: true },
    }),
    prisma.tvEpisode.findMany({
      where: {
        show: { userId: currentUserId },
        isWatched: true,
      },
      select: {
        seasonNumber: true,
        episodeNumber: true,
        show: { select: { title: true, tmdbId: true } },
      },
    }),
    prisma.rating.findMany({
      where: {
        user: { isPrivate: false },
        userId: { in: followedUserIds },
      },
      select: {
        movieId: true,
        rating: true,
        vote: true,
        updatedAt: true,
        user: { select: { id: true, name: true, image: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: FEED_SIZE,
    }),
    prisma.tvEpisode.findMany({
      where: {
        isWatched: true,
        // Undated watches (imports) have no place in a timeline, and Postgres
        // sorts NULLs first in DESC order, so they would fill the whole page.
        watchedAt: { not: null },
        show: {
          user: { isPrivate: false },
          userId: { in: followedUserIds },
        },
      },
      select: {
        seasonNumber: true,
        episodeNumber: true,
        name: true,
        watchedAt: true,
        show: {
          select: {
            title: true,
            posterPath: true,
            backdropPath: true,
            tmdbId: true,
            user: { select: { id: true, name: true, image: true } },
          },
        },
      },
      orderBy: { watchedAt: "desc" },
      // Episodes collapse into one entry per show, so fetch well past
      // FEED_SIZE or a single binge crowds everything else out.
      take: EPISODE_FETCH_LIMIT,
    }),
  ]);

  const myRatingMapObj: Record<number, number | null> = {};
  myRatings.forEach((r) => {
    myRatingMapObj[r.movieId] = r.rating;
  });

  // Furthest episode I've watched per show; specials (season 0) don't count.
  const myProgress: Record<string, EpisodePosition> = {};
  for (const e of myWatchedEpisodes) {
    if (e.seasonNumber === 0) continue;
    const key = e.show.title.toLowerCase().trim();
    const best = myProgress[key];
    if (
      !best ||
      e.seasonNumber > best.seasonNumber ||
      (e.seasonNumber === best.seasonNumber && e.episodeNumber > best.episodeNumber)
    ) {
      myProgress[key] = { seasonNumber: e.seasonNumber, episodeNumber: e.episodeNumber };
    }
  }

  const rawItems = [
    ...recentRatings.map((r) => ({
      kind: "rating" as const,
      user: r.user,
      movieId: r.movieId,
      rating: r.rating,
      vote: r.vote,
      timestamp: r.updatedAt.toISOString(),
    })),
    ...recentEpisodes.map((e) => ({
      kind: "episode" as const,
      user: e.show.user,
      showTitle: e.show.title,
      showPosterPath: e.show.posterPath,
      showBackdropPath: e.show.backdropPath,
      showTmdbId: e.show.tmdbId,
      seasonNumber: e.seasonNumber,
      episodeNumber: e.episodeNumber,
      episodeName: e.name,
      timestamp: (e.watchedAt ?? new Date(0)).toISOString(),
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Merge a show's episodes watched within 24h into one entry, even when
  // other activity happened in between.
  const feed: FeedGroupedItem[] = [];
  const openGroups = new Map<string, FeedEpisodeGroupItem>();

  for (const item of rawItems) {
    if (item.kind === "rating") {
      feed.push({
        type: "rating",
        user: item.user,
        movieId: item.movieId,
        rating: item.rating,
        vote: item.vote,
        timestamp: item.timestamp,
      });
      continue;
    }

    const showKey = item.showTitle.toLowerCase().trim();
    const episode = {
      seasonNumber: item.seasonNumber,
      episodeNumber: item.episodeNumber,
      episodeName: item.episodeName,
      timestamp: item.timestamp,
      user: item.user,
    };
    const open = openGroups.get(showKey);

    if (
      open &&
      new Date(open.latestTimestamp).getTime() - new Date(item.timestamp).getTime() <= DAY_MS
    ) {
      open.episodes.push(episode);
      if (!open.users.some((u) => u.id === item.user.id)) open.users.push(item.user);
      open.showPosterPath ??= item.showPosterPath;
      open.showBackdropPath ??= item.showBackdropPath;
      open.showTmdbId ??= item.showTmdbId;
    } else {
      const group: FeedEpisodeGroupItem = {
        type: "episode_group",
        showTitle: item.showTitle,
        showPosterPath: item.showPosterPath,
        showBackdropPath: item.showBackdropPath,
        showTmdbId: item.showTmdbId,
        users: [item.user],
        episodes: [episode],
        latestTimestamp: item.timestamp,
      };
      feed.push(group);
      openGroups.set(showKey, group);
    }
  }

  const feedWithPosters = await getFeedWithPosters(feed.slice(0, FEED_SIZE), apiKey);

  return (
    <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]">
      <PageContainer>
        <PageHeader
          title="Social"
          description="Ratings and episodes from the people you follow."
          actions={
            <ButtonLink href="/social/search" icon="person_search">
              Find friends
            </ButtonLink>
          }
        />
        {feedWithPosters.length === 0 ? (
          <EmptyState
            icon="dynamic_feed"
            title="No recent activity"
            body="The people you follow haven't rated a movie or watched an episode lately."
          />
        ) : (
          <SocialFeedClient
            feed={feedWithPosters}
            nowIso={new Date().toISOString()}
            friends={friends}
            myRatingMapObj={myRatingMapObj}
            myProgress={myProgress}
          />
        )}
      </PageContainer>
    </main>
  );
}
