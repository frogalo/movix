"use client";

import { Chip, EmptyState, SectionHeading } from "@/components/ui";
import type { ChipTone } from "@/components/ui";
import { PosterBadge, PosterCard, PosterGrid, PosterGridSkeleton } from "@/components/ui/PosterCard";

interface TrackedGamesSectionProps {
  localGames: any[];
  setSelectedGameId: (id: number) => void;
  loading?: boolean;
}

const STATUS: Record<string, { label: string; tone: ChipTone }> = {
  PLAYING: { label: "Playing", tone: "accent" },
  COMPLETED: { label: "Completed", tone: "success" },
  DROPPED: { label: "Dropped", tone: "danger" },
};

export function TrackedGamesSection({ localGames, setSelectedGameId, loading = false }: TrackedGamesSectionProps) {
  return (
    <section className="space-y-6">
      <SectionHeading title="Tracked games" icon="sports_esports" count={loading ? undefined : localGames.length} />

      {loading ? (
        <PosterGridSkeleton count={6} />
      ) : localGames.length === 0 ? (
        <EmptyState icon="sports_esports" title="No games tracked" body="Games you track will appear here with their status." />
      ) : (
        <PosterGrid>
          {localGames.map((game) => {
            const status = STATUS[game.status] ?? { label: "Backlog", tone: "neutral" as ChipTone };
            return (
              <PosterCard
                key={game.id}
                title={game.title}
                kind="game"
                image={game.posterPath || null}
                badge={game.rating ? <PosterBadge icon="star">{game.rating}</PosterBadge> : undefined}
                footer={<Chip tone={status.tone}>{status.label}</Chip>}
                onSelect={() => setSelectedGameId(game.gameId)}
              />
            );
          })}
        </PosterGrid>
      )}
    </section>
  );
}
