"use client";

import { useState, useEffect } from "react";
import { TvShowModal } from "@/components/tv/TvShowModal";
import { Button, EmptyState, SectionHeading } from "@/components/ui";
import { Notice } from "@/components/ui/Notice";
import { PosterBadge, PosterCard, PosterGrid } from "@/components/ui/PosterCard";
import { REACTION_EMOJI } from "@/components/ui/reactions";
import { formatTvStatus } from "@/lib/format-status";

type Episode = {
  id: string;
  isWatched: boolean;
};

type TvShow = {
  id: string;
  tvdbId: number;
  tmdbId: number | null;
  title: string;
  status: string;
  isFavorite: boolean;
  posterPath: string | null;
  backdropPath: string | null;
  episodes: Episode[];
  updatedAt: string;
  vote: string | null;
  rating: number | null;
};

interface ProfileTvShowsSectionProps {
  initialTvShows: TvShow[];
}

export function ProfileTvShowsSection({ initialTvShows }: ProfileTvShowsSectionProps) {
  const [tvShows, setTvShows] = useState<TvShow[]>(initialTvShows);
  const [selectedShowId, setSelectedShowId] = useState<string | number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  // Progressive resolution of missing poster paths
  useEffect(() => {
    const showsToResolve = tvShows.filter((s) => !s.posterPath);
    if (showsToResolve.length === 0) return;

    let isMounted = true;

    async function resolvePosters() {
      for (const show of showsToResolve) {
        if (!isMounted) break;
        try {
          const res = await fetch(`/api/tv/${show.tvdbId}?season=1`);
          if (res.ok) {
            const data = await res.json();
            const posterPath = data.details?.poster_path;
            const backdropPath = data.details?.backdrop_path;
            if (posterPath) {
              setTvShows((prev) =>
                prev.map((s) =>
                  s.id === show.id
                    ? { ...s, posterPath, backdropPath }
                    : s
                )
              );
            }
          }
          // Sleep for 150ms to rate-limit and prevent server spam
          await new Promise((r) => setTimeout(r, 150));
        } catch (e) {
          console.error("Failed to resolve poster for:", show.title, e);
        }
      }
    }

    resolvePosters();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tvShows.length]);

  const fetchTvShows = async () => {
    try {
      const res = await fetch("/api/tv");
      if (res.ok) {
        const data = await res.json();
        setTvShows(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleImport = async () => {
    setIsImporting(true);
    setImportMessage("Importing TV Time export file. This might take a few seconds...");

    try {
      const res = await fetch("/api/user/import-tvtime", {
        method: "POST",
      });

      if (res.ok) {
        const data = await res.json();
        setImportMessage(
          `Successfully imported ${data.showsCount} shows and ${data.episodesCount} watched episodes!`
        );
        fetchTvShows();
      } else {
        const errText = await res.text();
        setImportMessage(`Import failed: ${errText}`);
      }
    } catch (e: any) {
      setImportMessage(`Import error: ${e.message || e}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleShowClick = (show: TvShow) => {
    setSelectedShowId(show.id);
    setIsModalOpen(true);
  };

  return (
    <section className="space-y-6">
      <SectionHeading
        title="Tracked series"
        icon="live_tv"
        count={tvShows.length}
        action={
          <Button size="sm" icon="publish" loading={isImporting} onClick={handleImport}>
            {isImporting ? "Importing…" : "Import TV Time data"}
          </Button>
        }
      />

      {importMessage && <Notice tone="info">{importMessage}</Notice>}

      {tvShows.length === 0 ? (
        <EmptyState
          icon="live_tv"
          title="No series tracked yet"
          body="Search for a series to start tracking it, or import your TV Time history."
        />
      ) : (
        <PosterGrid>
          {tvShows.map((show) => {
            const watchedCount = show.episodes.filter((e) => e.isWatched).length;
            const status = formatTvStatus(show.status);
            return (
              <PosterCard
                key={show.id}
                kind="tv"
                title={show.title}
                image={show.posterPath ? `https://image.tmdb.org/t/p/w342${show.posterPath}` : null}
                onSelect={() => handleShowClick(show)}
                badge={
                  show.rating ? (
                    <PosterBadge icon="star">{show.rating}</PosterBadge>
                  ) : show.isFavorite ? (
                    <PosterBadge icon="favorite">Fav</PosterBadge>
                  ) : undefined
                }
                meta={
                  <>
                    {status.label} · {watchedCount} watched
                    {show.vote && REACTION_EMOJI[show.vote] ? ` · ${REACTION_EMOJI[show.vote]}` : ""}
                  </>
                }
              />
            );
          })}
        </PosterGrid>
      )}

      <TvShowModal
        showId={selectedShowId}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onLibraryUpdate={fetchTvShows}
      />
    </section>
  );
}
