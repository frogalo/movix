"use client";

import { Button, SegmentedControl, Select } from "@/components/ui";

type SeasonInfo = {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
};

interface TvShowSeasonSelectorProps {
  seasons: SeasonInfo[];
  selectedSeason: number | "auto";
  setSelectedSeason: (season: number) => void;
  isLoggedIn: boolean;
  dbShow: {
    totalEpisodesTracked: number;
  } | null;
  isCurrentSeasonAllWatched: boolean;
  isEntireSeriesAllWatched: boolean;
  isActionInProgress: boolean;
  handleMarkSeasonWatched: () => Promise<void>;
  handleMarkSeriesWatched: () => Promise<void>;
}

/**
 * Season picker + bulk actions. Segmented tabs for short shows,
 * a select once there are more seasons than fit comfortably.
 */
export function TvShowSeasonSelector({
  seasons,
  selectedSeason,
  setSelectedSeason,
  isLoggedIn,
  isCurrentSeasonAllWatched,
  isEntireSeriesAllWatched,
  isActionInProgress,
  handleMarkSeasonWatched,
  handleMarkSeriesWatched,
}: TvShowSeasonSelectorProps) {
  const regular = seasons.filter((s) => s.season_number > 0);
  const current = selectedSeason === "auto" ? regular[0]?.season_number : selectedSeason;

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      {regular.length > 6 ? (
        <div className="md:w-64">
          <Select
            aria-label="Season"
            value={current ?? ""}
            onChange={(e) => setSelectedSeason(Number(e.target.value))}
          >
            {regular.map((s) => (
              <option key={s.id} value={s.season_number}>
                {s.name || `Season ${s.season_number}`} · {s.episode_count} episodes
              </option>
            ))}
          </Select>
        </div>
      ) : regular.length > 1 ? (
        <SegmentedControl
          label="Season"
          size="sm"
          className="max-w-full overflow-x-auto hide-scrollbar"
          value={String(current)}
          onChange={(v) => setSelectedSeason(Number(v))}
          segments={regular.map((s) => ({ value: String(s.season_number), label: `S${s.season_number}` }))}
        />
      ) : null}

      {isLoggedIn && (!isCurrentSeasonAllWatched || !isEntireSeriesAllWatched) ? (
        <div className="flex flex-wrap gap-2">
          {!isCurrentSeasonAllWatched && (
            <Button size="sm" icon="done_all" onClick={handleMarkSeasonWatched} disabled={isActionInProgress}>
              Mark season watched
            </Button>
          )}
          {!isEntireSeriesAllWatched && regular.length > 1 && (
            <Button size="sm" variant="ghost" icon="done_all" onClick={handleMarkSeriesWatched} disabled={isActionInProgress}>
              Mark all watched
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
