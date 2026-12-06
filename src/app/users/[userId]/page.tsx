import { TMDB_BASE_URL } from '@/lib/config';
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';
import { ProfileHero } from "@/components/profile/ProfileHero";
import { ButtonLink, Chip, EmptyState, SectionHeading } from "@/components/ui";
import { PageContainer } from "@/components/ui/PageShell";
import { StatGrid, formatWatchTime } from "@/components/ui/StatGrid";
import { FollowButton } from "@/components/social/FollowButton";
import { UserProfileClient } from "@/components/profile/UserProfileClient";

interface Props {
  params: Promise<{ userId: string }>;
}

export default async function UserProfilePage({ params }: Props) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const { userId } = await params;

  // Redirect to own profile page
  if (userId === session.user.id) redirect("/profile");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, image: true, createdAt: true, isPrivate: true },
  });

  if (!user) notFound();

  const isFollowing = session.user.id
    ? !!(await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: session.user.id,
            followingId: userId,
          },
        },
      }))
    : false;

  if (user.isPrivate) {
    return (
      <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]">
        <PageContainer>
          <ProfileHero
            name={user.name ?? "movix member"}
            image={user.image}
            meta={<>Member since {new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(user.createdAt)}</>}
            badges={<Chip icon="lock">Private profile</Chip>}
            actions={<FollowButton targetUserId={userId} initialIsFollowing={isFollowing} />}
          />
          <EmptyState
            icon="lock"
            title="This profile is private"
            body={`${user.name ?? "This member"} keeps their ratings, watchlist and series to themselves.`}
            action={
              <ButtonLink href="/social" icon="arrow_back">
                Back to Social
              </ButtonLink>
            }
          />
        </PageContainer>
      </main>
    );
  }

  const apiKey = process.env.TMDB_API_KEY;

  const [ratingsData, watchedEpisodesData, tvShowsData, totalTvShowsCount, episodesWatchedCount] = await Promise.all([
    prisma.rating.findMany({
      where: { userId },
      select: { movieId: true, rating: true, vote: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.tvEpisode.findMany({
      where: { show: { userId }, isWatched: true },
      select: {
        seasonNumber: true,
        episodeNumber: true,
        name: true,
        watchedAt: true,
        show: { select: { id: true, tvdbId: true, tmdbId: true, title: true, posterPath: true } },
      },
      orderBy: { watchedAt: "desc" },
      take: 6,
    }),
    prisma.tvShow.findMany({
      where: { userId },
      select: { id: true, tvdbId: true, tmdbId: true, title: true, posterPath: true, backdropPath: true, rating: true, vote: true, status: true, isFavorite: true },
      orderBy: { updatedAt: "desc" },
      take: 12,
    }),
    prisma.tvShow.count({ where: { userId } }),
    prisma.tvEpisode.count({ where: { show: { userId }, isWatched: true } }),
  ]);

  // Resolve any missing poster paths for TV shows in DB and memory
  if (apiKey) {
    const showsNeedingPoster: Array<{ id: string; title: string; tvdbId: number; tmdbId: number | null }> = [];
    const seenShowIds = new Set<string>();

    watchedEpisodesData.forEach((ep) => {
      if (!ep.show.posterPath && !seenShowIds.has(ep.show.id)) {
        seenShowIds.add(ep.show.id);
        showsNeedingPoster.push(ep.show);
      }
    });

    tvShowsData.forEach((s) => {
      if (!s.posterPath && !seenShowIds.has(s.id)) {
        seenShowIds.add(s.id);
        showsNeedingPoster.push(s);
      }
    });

    if (showsNeedingPoster.length > 0) {
      await Promise.all(
        showsNeedingPoster.map(async (s) => {
          try {
            let foundPoster: string | null = null;
            let foundTmdbId: number | null = s.tmdbId;

            if (s.tmdbId) {
              const res = await fetch(`${TMDB_BASE_URL}/tv/${s.tmdbId}?api_key=${apiKey}`, {
                next: { revalidate: 3600 },
              });
              if (res.ok) {
                const data = await res.json();
                foundPoster = data.poster_path || null;
              }
            }

            if (!foundPoster && s.tvdbId) {
              const findRes = await fetch(
                `${TMDB_BASE_URL}/find/${s.tvdbId}?external_source=tvdb_id&api_key=${apiKey}`,
                { next: { revalidate: 3600 } }
              );
              if (findRes.ok) {
                const findData = await findRes.json();
                const match = findData.tv_results?.[0];
                if (match?.poster_path) {
                  foundPoster = match.poster_path;
                  if (!foundTmdbId && match.id) foundTmdbId = match.id;
                }
              }
            }

            if (!foundPoster) {
              const searchRes = await fetch(
                `${TMDB_BASE_URL}/search/tv?api_key=${apiKey}&query=${encodeURIComponent(s.title)}`,
                { next: { revalidate: 3600 } }
              );
              if (searchRes.ok) {
                const searchData = await searchRes.json();
                const match = searchData.results?.find((r: any) => r.poster_path);
                if (match?.poster_path) {
                  foundPoster = match.poster_path;
                  if (!foundTmdbId && match.id) foundTmdbId = match.id;
                }
              }
            }

            if (foundPoster) {
              await prisma.tvShow.update({
                where: { id: s.id },
                data: {
                  posterPath: foundPoster,
                  ...(foundTmdbId ? { tmdbId: foundTmdbId } : {}),
                },
              });

              watchedEpisodesData.forEach((ep) => {
                if (ep.show.id === s.id) ep.show.posterPath = foundPoster;
              });
              tvShowsData.forEach((showItem) => {
                if (showItem.id === s.id) showItem.posterPath = foundPoster;
              });
            }
          } catch (e) {
            console.error(`Failed to resolve poster for ${s.title}:`, e);
          }
        })
      );
    }
  }

  const movieInfoObj: Record<number, { posterPath: string | null; title: string }> = {};
  if (apiKey && ratingsData.length > 0) {
    const uniqueIds = [...new Set(ratingsData.slice(0, 12).map((r) => r.movieId))];
    const results = await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const res = await fetch(`${TMDB_BASE_URL}/movie/${id}?api_key=${apiKey}`, {
            next: { revalidate: 3600 },
          });
          if (res.ok) {
            const data = await res.json();
            return { id, posterPath: data.poster_path as string | null, title: data.title as string };
          }
        } catch { /* ignore */ }
        return { id, posterPath: null, title: `Movie #${id}` };
      })
    );
    results.forEach((r) => {
      movieInfoObj[r.id] = { posterPath: r.posterPath, title: r.title };
    });
  }

  // Calculate watch times (minutes)
  let movieMinutes = 0;
  let tvMinutes = 0;

  const allWatchedEpisodes = await prisma.tvEpisode.findMany({
    where: { show: { userId }, isWatched: true },
    select: { show: { select: { tmdbId: true } } },
  });

  if (apiKey) {
    const uniqueMovieIds = Array.from(new Set(ratingsData.map((r) => r.movieId)));
    const movieRuntimes = await Promise.all(
      uniqueMovieIds.map(async (id) => {
        try {
          const res = await fetch(`${TMDB_BASE_URL}/movie/${id}?api_key=${apiKey}`, {
            next: { revalidate: 3600 },
          });
          if (res.ok) {
            const data = await res.json();
            return data.runtime || 120;
          }
        } catch { /* ignore */ }
        return 120;
      })
    );
    const movieRuntimeMap = new Map<number, number>();
    uniqueMovieIds.forEach((id, idx) => {
      movieRuntimeMap.set(id, movieRuntimes[idx]);
    });
    ratingsData.forEach((r) => {
      movieMinutes += movieRuntimeMap.get(r.movieId) || 120;
    });

    const uniqueTvIds = Array.from(
      new Set(allWatchedEpisodes.map((ep) => ep.show.tmdbId).filter(Boolean))
    ) as number[];
    const tvRuntimes = await Promise.all(
      uniqueTvIds.map(async (id) => {
        try {
          const res = await fetch(`${TMDB_BASE_URL}/tv/${id}?api_key=${apiKey}`, {
            next: { revalidate: 3600 },
          });
          if (res.ok) {
            const data = await res.json();
            const runtime = data.episode_run_time?.[0] || 45;
            return { id, runtime };
          }
        } catch { /* ignore */ }
        return { id, runtime: 45 };
      })
    );
    const tvRuntimeMap = new Map<number, number>();
    tvRuntimes.forEach((item) => {
      tvRuntimeMap.set(item.id, item.runtime);
    });
    allWatchedEpisodes.forEach((ep) => {
      if (ep.show.tmdbId) {
        tvMinutes += tvRuntimeMap.get(ep.show.tmdbId) || 45;
      } else {
        tvMinutes += 45;
      }
    });
  } else {
    movieMinutes = ratingsData.length * 120;
    tvMinutes = episodesWatchedCount * 45;
  }

  const totalMinutes = movieMinutes + tvMinutes;

  const joinedDate = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(user.createdAt);

  return (
    <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]">
      <PageContainer>
        <ProfileHero
          name={user.name ?? "movix member"}
          image={user.image}
          meta={<>Member since {joinedDate}</>}
          actions={
            <>
              <FollowButton targetUserId={userId} initialIsFollowing={isFollowing} />
              <ButtonLink href="/social" variant="ghost" icon="arrow_back">
                Social
              </ButtonLink>
            </>
          }
        />

        <div className="space-y-16">
          <section className="space-y-6">
            <SectionHeading title="Viewing stats" icon="insights" />
            <StatGrid
              stats={[
                { label: "Total watch time", value: formatWatchTime(totalMinutes), icon: "schedule", hint: "Rated movies plus watched episodes" },
                { label: "Movies", value: formatWatchTime(movieMinutes), icon: "movie" },
                { label: "Series", value: formatWatchTime(tvMinutes), icon: "live_tv" },
                { label: "Movies rated", value: ratingsData.length, icon: "star" },
                { label: "Episodes watched", value: episodesWatchedCount, icon: "done_all" },
              ]}
            />
          </section>

          <UserProfileClient
            userId={userId}
            ratingsData={ratingsData.map((r) => ({
              ...r,
              updatedAt: r.updatedAt.toISOString(),
            }))}
            movieInfoMap={movieInfoObj}
            watchedEpisodesData={watchedEpisodesData.map((ep) => ({
              ...ep,
              watchedAt: ep.watchedAt ? ep.watchedAt.toISOString() : null,
            }))}
            initialTvShows={tvShowsData.map((s) => ({
              ...s,
            }))}
            totalTvShowsCount={totalTvShowsCount}
          />

          {ratingsData.length === 0 && watchedEpisodesData.length === 0 && tvShowsData.length === 0 && (
            <EmptyState
              icon="movie"
              title="No activity yet"
              body="This member hasn't rated a movie or tracked a series yet."
            />
          )}
        </div>
      </PageContainer>
    </main>
  );
}
