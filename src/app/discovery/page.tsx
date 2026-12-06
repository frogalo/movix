"use client";

import { useEffect, useState } from "react";
import { Movie } from "@/components/home/TrendingMoviesCarousel";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { Button, Icon, Skeleton } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageShell";
import { PosterBadge } from "@/components/ui/PosterCard";

type ApiResponse = {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
};

export default function Discovery() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    fetch(`/api/trending?page=2`) // Using page 2 for different movies from Home
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        setMovies(data.results);
      });
  }, []);

  const handleNext = () => {
    if (currentIndex < movies.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setCurrentIndex(0);
    }
  };

  const currentMovie = movies[currentIndex];

  const [isSaving, setIsSaving] = useState(false);
  const handleSave = async () => {
    if (!currentMovie) return;
    setIsSaving(true);
    try {
      await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId: currentMovie.id }),
      });
    } finally {
      setIsSaving(false);
      handleNext();
    }
  };

  const year = currentMovie?.release_date ? new Date(currentMovie.release_date).getFullYear() : null;

  return (
    <main className="relative flex h-[100dvh] w-full flex-col overflow-hidden md:ml-64 md:w-[calc(100%-16rem)]">
      <div className="mx-auto w-full max-w-[1600px] px-4 pt-24 md:px-10 md:pt-12">
        <PageHeader title="Discover" description="Skip, save for later, or like. One movie at a time." className="mb-6 md:mb-8" />
      </div>

      <div className="relative flex w-full flex-1 items-center justify-center px-4">
        {currentMovie ? (
          <article
            aria-live="polite"
            className="relative h-[58vh] w-full max-w-[420px] overflow-hidden rounded-2xl bg-surface-container-high shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10 md:h-[600px]"
          >
            {currentMovie.poster_path ? (
              <ImageWithLoader
                src={`https://image.tmdb.org/t/p/w500${currentMovie.poster_path}`}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                loaderSize={60}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-zinc-600">
                <Icon name="movie" size={56} />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />

            <div className="absolute left-4 top-4">
              <PosterBadge icon="star">{currentMovie.vote_average ? currentMovie.vote_average.toFixed(1) : "N/A"}</PosterBadge>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 md:p-7">
              <h2 className="line-clamp-2 font-display text-2xl font-bold leading-tight tracking-[-0.02em] text-white md:text-[34px]">
                {currentMovie.title || currentMovie.name}
              </h2>
              {year ? <p className="text-sm text-zinc-300">{year}</p> : null}
              <p className="line-clamp-3 text-sm leading-relaxed text-zinc-300">{currentMovie.overview}</p>
            </div>
          </article>
        ) : (
          <Skeleton className="h-[58vh] w-full max-w-[420px] rounded-2xl md:h-[600px]" />
        )}
      </div>

      <div className="flex items-center justify-center gap-2.5 px-4 pb-28 pt-6 md:gap-3 md:pb-12">
        <Button size="lg" icon="close" onClick={handleNext} disabled={!currentMovie}>
          Skip
        </Button>
        <Button
          size="lg"
          icon="bookmark_add"
          aria-label="Save to watchlist and show next"
          loading={isSaving}
          onClick={handleSave}
          disabled={isSaving || !currentMovie}
        >
          Save
        </Button>
        <Button variant="primary" size="lg" icon="thumb_up" iconFilled onClick={handleNext} disabled={!currentMovie}>
          Like
        </Button>
      </div>
    </main>
  );
}
