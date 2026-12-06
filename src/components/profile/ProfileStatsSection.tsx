import { TMDB_BASE_URL } from '@/lib/config';
import { SectionHeading } from "@/components/ui";
import { StatGrid, StatGridSkeleton, formatWatchTime } from "@/components/ui/StatGrid";
import { prisma } from "@/lib/prisma";
import { fetchWithCache } from '@/lib/tmdbCache';

interface ProfileStatsSectionProps {
  userId: string;
}

export async function ProfileStatsSection({ userId }: ProfileStatsSectionProps) {
  const apiKey = process.env.TMDB_API_KEY;

  // 1. Get statistics data
  const [ratings, watchedEpisodes] = await Promise.all([
    prisma.rating.findMany({
      where: { userId },
      select: { movieId: true },
    }),
    prisma.tvEpisode.findMany({
      where: {
        show: { userId },
        isWatched: true,
      },
      select: {
        show: {
          select: {
            tmdbId: true,
          },
        },
      },
    }),
  ]);

  const moviesRatedCount = ratings.length;
  const episodesWatchedCount = watchedEpisodes.length;

  // TV Time calculation (minutes)
  let movieMinutes = 0;
  let tvMinutes = 0;

  if (apiKey) {
    // Unique movie runtimes
    const uniqueMovieIds = Array.from(new Set(ratings.map((r) => r.movieId)));
    const movieRuntimes = await Promise.all(
      uniqueMovieIds.map(async (id) => {
        try {
          const data = await fetchWithCache(`${TMDB_BASE_URL}/movie/${id}?api_key=${apiKey}`, 86400);
          if (data?.runtime) {
            return data.runtime;
          }
        } catch { /* ignore */ }
        return 120; // fallback
      })
    );
    const movieRuntimeMap = new Map<number, number>();
    uniqueMovieIds.forEach((id, idx) => {
      movieRuntimeMap.set(id, movieRuntimes[idx]);
    });
    ratings.forEach((r) => {
      movieMinutes += movieRuntimeMap.get(r.movieId) || 120;
    });

    // Unique TV show episode runtimes
    const uniqueTvIds = Array.from(
      new Set(watchedEpisodes.map((ep) => ep.show.tmdbId).filter(Boolean))
    ) as number[];
    const tvRuntimes = await Promise.all(
      uniqueTvIds.map(async (id) => {
        try {
          const data = await fetchWithCache(`${TMDB_BASE_URL}/tv/${id}?api_key=${apiKey}`, 86400);
          if (data) {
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
    watchedEpisodes.forEach((ep) => {
      if (ep.show.tmdbId) {
        tvMinutes += tvRuntimeMap.get(ep.show.tmdbId) || 45;
      } else {
        tvMinutes += 45;
      }
    });
  } else {
    // Fallback if apiKey is missing
    movieMinutes = moviesRatedCount * 120;
    tvMinutes = episodesWatchedCount * 45;
  }

  const totalMinutes = movieMinutes + tvMinutes;

  return (
    <section className="space-y-6">
      <SectionHeading title="Viewing stats" icon="insights" />
      <StatGrid
        stats={[
          { label: "Total watch time", value: formatWatchTime(totalMinutes), icon: "schedule", hint: "Rated movies plus watched episodes" },
          { label: "Movies", value: formatWatchTime(movieMinutes), icon: "movie" },
          { label: "Series", value: formatWatchTime(tvMinutes), icon: "live_tv" },
          { label: "Movies rated", value: moviesRatedCount, icon: "star" },
          { label: "Episodes watched", value: episodesWatchedCount, icon: "done_all" },
        ]}
      />
    </section>
  );
}

export function ProfileStatsSkeleton() {
  return (
    <section className="space-y-6" aria-busy>
      <SectionHeading title="Viewing stats" icon="insights" />
      <StatGridSkeleton />
    </section>
  );
}
