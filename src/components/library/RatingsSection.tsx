"use client";

import { Button, EmptyState, SectionHeading } from "@/components/ui";
import { PosterBadge, PosterCard, PosterGrid, PosterGridSkeleton } from "@/components/ui/PosterCard";

interface RatingsSectionProps {
  ratedMovies: any[];
  ratingsPagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
  } | null;
  setSelectedMovie: (movie: any) => void;
  setPage: (type: "ratings" | "shows", pageNum: number) => void;
  loading?: boolean;
  isLoadingMore?: boolean;
}

export function RatingsSection({
  ratedMovies,
  ratingsPagination,
  setSelectedMovie,
  setPage,
  loading = false,
  isLoadingMore = false,
}: RatingsSectionProps) {
  const hasMore = !!ratingsPagination && ratingsPagination.currentPage < ratingsPagination.totalPages;
  return (
    <section className="space-y-6">
      <SectionHeading title="Your ratings" icon="star" count={loading ? undefined : ratingsPagination?.totalItems || 0} />

      {loading ? (
        <PosterGridSkeleton count={6} />
      ) : ratedMovies.length === 0 ? (
        <EmptyState
          icon="star_rate"
          title="No ratings yet"
          body="Rate a movie from its detail page and it will show up here."
        />
      ) : (
        <div className="space-y-8">
          <PosterGrid>
            {ratedMovies.map((m) => (
              <PosterCard
                key={m.id}
                title={m.title}
                image={m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : null}
                meta={m.release_date ? new Date(m.release_date).getFullYear() : undefined}
                badge={m.userRating ? <PosterBadge icon="star">{m.userRating}</PosterBadge> : undefined}
                onSelect={() => setSelectedMovie(m)}
              />
            ))}
          </PosterGrid>

          {hasMore || isLoadingMore ? (
            <div className="flex justify-center">
              <Button
                loading={isLoadingMore}
                onClick={() => ratingsPagination && setPage("ratings", ratingsPagination.currentPage + 1)}
              >
                Show more ratings
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
