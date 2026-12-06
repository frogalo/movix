"use client";

import { useEffect, useState, startTransition } from "react";
import { insetSurfaceClasses, cx, ScorePicker } from "@/components/ui";
import { useSession } from "next-auth/react";
import { mutate, toast } from "@/lib/toast";
import {
  Button,
  Chip,
  EmptyState,
  FactList,
  Field,
  Icon,
  IconButton,
  Input,
  MediaBody,
  MediaHero,
  MediaModal,
  MediaModalSkeleton,
  ScoreBadge,
  SectionHeading,
  Select,
  Textarea,
} from "@/components/ui";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";

interface GameModalProps {
  gameId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onLibraryUpdate?: () => void;
  onSelectMovieId?: (id: number) => void;
  onSelectTvShowId?: (id: number) => void;
}

export function GameModal({
  gameId,
  isOpen,
  onClose,
  onLibraryUpdate,
  onSelectMovieId,
  onSelectTvShowId,
}: GameModalProps) {
  const { data: session } = useSession();
  const isLoggedIn = !!session?.user;

  const [game, setGame] = useState<any | null>(null);
  const [userGame, setUserGame] = useState<any | null>(null);
  const [linkedMedia, setLinkedMedia] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Tracking form states
  const [status, setStatus] = useState<string>("BACKLOG");
  const [rating, setRating] = useState<number>(0);
  const [review, setReview] = useState<string>("");

  // Adaptation search and link states
  const [showLinker, setShowLinker] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearchingMedia, setIsSearchingMedia] = useState(false);


  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!gameId || !isOpen) {
      setGame(null);
      setUserGame(null);
      setLinkedMedia([]);
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      try {
        const detailsRes = await fetch(`/api/search/details?gameId=${gameId}`);
        if (detailsRes.ok) {
          const detailsData = await detailsRes.json();
          setGame(detailsData);
        }

        // Fetch User's Tracking status if logged in
        if (isLoggedIn) {
          const userGameRes = await fetch(`/api/games?gameId=${gameId}`);
          if (userGameRes.ok) {
            const ugData = await userGameRes.json();
            setUserGame(ugData);
            if (ugData) {
              setStatus(ugData.status || "BACKLOG");
              setRating(ugData.rating || 0);
              setReview(ugData.review || "");
            } else {
              setStatus("BACKLOG");
              setRating(0);
              setReview("");
            }
          }
        }

        const linksRes = await fetch(`/api/games/match?gameId=${gameId}`);
        if (linksRes.ok) {
          const linksData = await linksRes.json();
          setLinkedMedia(linksData);
        }
      } catch (err) {
        console.error("Error loading game details:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [gameId, isOpen, isLoggedIn, reloadKey]);

  // Search adaptation movies/TV shows
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      setIsSearchingMedia(true);
      try {
        // Use general search but filter out game media type
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          // Filter to just movies & TV shows
          const filtered = (data.results || []).filter((r: any) => r.media_type === "movie" || r.media_type === "tv");
          setSearchResults(filtered.slice(0, 5));
        }
      } catch (err) {
        console.error("Error searching media adaptations:", err);
      } finally {
        setIsSearchingMedia(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleSaveTracking = async () => {
    if (!game) return;
    setIsSaving(true);
    try {
      const res = await mutate("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: game.id,
          title: game.title,
          status,
          rating: rating > 0 ? rating : undefined,
          review: review || undefined,
          posterPath: game.posterPath,
          backdropPath: game.backdropPath,
          platforms: game.platforms,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setUserGame(updated);
        onLibraryUpdate?.();
        toast(userGame ? "Saved your changes" : `Added ${game.title} to your library`);
      }
    } catch (err) {
      console.error(err);
      toast("Couldn't save. Try again.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTracking = async () => {
    if (!game) return;
    setIsSaving(true);
    try {
      const res = await mutate(`/api/games?gameId=${game.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setUserGame(null);
        setStatus("BACKLOG");
        setRating(0);
        setReview("");
        onLibraryUpdate?.();
        toast(`Removed ${game.title} from your library`);
      }
    } catch (err) {
      console.error(err);
      toast("Couldn't remove it. Try again.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLinkMedia = async (media: any) => {
    if (!game) return;
    try {
      const res = await fetch("/api/games/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: game.id,
          gameTitle: game.title,
          mediaType: media.media_type,
          mediaId: media.id,
          mediaTitle: media.title || media.name,
          confidence: 1.0,
        }),
      });

      if (res.ok) {
        const newLink = await res.json();
        setLinkedMedia((prev) => [...prev.filter((l) => !(l.mediaId === media.id && l.mediaType === media.media_type)), newLink]);
        setSearchQuery("");
        setSearchResults([]);
        setShowLinker(false);
      }
    } catch (err) {
      console.error("Link media adaptation error:", err);
    }
  };

  const handleUnlinkMedia = async (mediaId: number, mediaType: string) => {
    if (!game) return;
    try {
      const res = await fetch(`/api/games/match?gameId=${game.id}&mediaType=${mediaType}&mediaId=${mediaId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setLinkedMedia((prev) => prev.filter((l) => !(l.mediaId === mediaId && l.mediaType === mediaType)));
      }
    } catch (err) {
      console.error("Unlink media adaptation error:", err);
    }
  };

  if (!gameId) return null;

  const STATUS_LABELS: Record<string, string> = {
    BACKLOG: "Backlog",
    PLAYING: "Playing",
    COMPLETED: "Completed",
    DROPPED: "Dropped",
  };
  const releaseYear = game?.releaseDate ? new Date(game.releaseDate).getFullYear() : null;

  const goToLinked = (link: { mediaType: string; mediaId: number }) => {
    startTransition(() => {
      onClose();
      if (link.mediaType === "movie" && onSelectMovieId) onSelectMovieId(link.mediaId);
      else if (link.mediaType === "tv" && onSelectTvShowId) onSelectTvShowId(link.mediaId);
    });
  };

  return (
    <MediaModal isOpen={isOpen} onClose={onClose} labelledBy="game-modal-title" busy={isLoading}>
      {isLoading ? (
        <MediaModalSkeleton />
      ) : !game ? (
        <div className="px-5 pb-12 pt-24 md:px-10">
          <h2 id="game-modal-title" className="sr-only">Game</h2>
          <EmptyState
            icon="sports_esports"
            title="Couldn't load this game"
            body="Check your connection and try again."
            action={
              <div className="flex gap-2.5">
                <Button variant="primary" icon="refresh" onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </Button>
                <Button onClick={onClose}>Close</Button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <MediaHero
            titleId="game-modal-title"
            title={game.title}
            backdrop={game.backdropPath || null}
            poster={game.posterPath || null}
            fallbackIcon="sports_esports"
            eyebrowChips={
              <>
                <Chip tone="game" icon="sports_esports">Game</Chip>
                {userGame ? <Chip tone="accent">{STATUS_LABELS[userGame.status] ?? userGame.status}</Chip> : null}
              </>
            }
            meta={[
              releaseYear ? String(releaseYear) : null,
              game.platforms?.length ? game.platforms.slice(0, 3).join(", ") : null,
            ]}
            chips={game.genres?.length ? game.genres.slice(0, 3).map((g: string) => <Chip key={g}>{g}</Chip>) : null}
            actions={
              isLoggedIn && !userGame ? (
                <Button
                  variant="primary"
                  icon="add"
                  loading={isSaving}
                  onClick={() => {
                    document.getElementById("game-log")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                >
                  Add to library
                </Button>
              ) : null
            }
          />

          <MediaBody
            main={
              <>
                <section className="space-y-3">
                  <SectionHeading title="About" size="sm" as="h3" />
                  <p className="max-w-[68ch] text-[15px] leading-7 text-zinc-300">
                    {game.summary || "No description available for this title yet."}
                  </p>
                </section>

                {game.screenshots && game.screenshots.length > 1 ? (
                  <section className="space-y-4">
                    <SectionHeading title="Screenshots" size="sm" as="h3" />
                    <div className="-mx-5 flex snap-x scroll-px-5 md:scroll-px-1 gap-3 overflow-x-auto px-5 pb-1 hide-scrollbar md:-mx-1 md:px-1">
                      {game.screenshots.slice(1, 7).map((shot: string, i: number) => (
                        <div
                          key={i}
                          className="aspect-video w-64 shrink-0 snap-start overflow-hidden rounded-xl bg-surface-container-high ring-1 ring-white/[0.07]"
                        >
                          <ImageWithLoader src={shot} alt={`${game.title}, screenshot ${i + 1}`} className="h-full w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}

                {isLoggedIn ? (
                  <section id="game-log" className="scroll-mt-20 space-y-4">
                    <SectionHeading title={userGame ? "Your log" : "Add to your library"} size="sm" as="h3" />
                    <div className={cx(insetSurfaceClasses, "space-y-5 p-5")}>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Status">
                          {({ id }) => (
                            <Select id={id} value={status} onChange={(e) => setStatus(e.target.value)}>
                              <option value="BACKLOG">Backlog</option>
                              <option value="PLAYING">Playing</option>
                              <option value="COMPLETED">Completed</option>
                              <option value="DROPPED">Dropped</option>
                            </Select>
                          )}
                        </Field>
                        <div className="flex flex-col gap-2">
                          <span id="game-rating-label" className="text-sm font-medium text-zinc-200">
                            Your rating{" "}
                            <span className="font-normal tabular-nums text-zinc-400">
                              {rating > 0 ? `${rating}/10` : "Not rated"}
                            </span>
                          </span>
                          <ScorePicker
                            labelledBy="game-rating-label"
                            columns={10}
                            value={rating > 0 ? rating : null}
                            onChange={(val) => setRating(val === rating ? 0 : val)}
                          />
                        </div>
                      </div>
                      <Field label="Notes" hint="Optional. Only you can see this.">
                        {({ id, describedBy }) => (
                          <Textarea
                            id={id}
                            aria-describedby={describedBy}
                            value={review}
                            onChange={(e) => setReview(e.target.value)}
                            placeholder="What did you think?"
                            rows={3}
                          />
                        )}
                      </Field>
                      <div className="flex flex-wrap justify-end gap-2.5">
                        {userGame ? (
                          <Button variant="danger" icon="delete" onClick={handleDeleteTracking} disabled={isSaving}>
                            Remove
                          </Button>
                        ) : null}
                        <Button variant="primary" icon="check" onClick={handleSaveTracking} loading={isSaving}>
                          {userGame ? "Save changes" : "Add to library"}
                        </Button>
                      </div>
                    </div>
                  </section>
                ) : null}

                <section className="space-y-4">
                  <SectionHeading
                    title="Adaptations"
                    size="sm"
                    as="h3"
                    action={
                      isLoggedIn ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={showLinker ? "close" : "add_link"}
                          onClick={() => setShowLinker(!showLinker)}
                          aria-expanded={showLinker}
                        >
                          {showLinker ? "Cancel" : "Link a title"}
                        </Button>
                      ) : null
                    }
                  />

                  {showLinker ? (
                    <div className="space-y-3">
                      <Input
                        type="search"
                        aria-label="Search movies and series to link"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search movies and series, e.g. The Witcher"
                        autoFocus
                      />
                      {isSearchingMedia ? (
                        <p role="status" className="text-sm text-zinc-400">Searching…</p>
                      ) : null}
                      {searchResults.length > 0 ? (
                        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07]">
                          {searchResults.map((result) => (
                            <li key={`${result.media_type}-${result.id}`} className="flex items-center gap-3 px-3 py-2.5">
                              <div className="h-[60px] w-10 shrink-0 overflow-hidden rounded-lg bg-surface-container-high">
                                {result.poster_path ? (
                                  <img
                                    src={`https://image.tmdb.org/t/p/w92${result.poster_path}`}
                                    className="h-full w-full object-cover"
                                    alt=""
                                    loading="lazy"
                                  />
                                ) : null}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-white">{result.title || result.name}</p>
                                <div className="mt-1 flex items-center gap-2">
                                  <Chip tone={result.media_type === "tv" ? "tv" : "movie"}>
                                    {result.media_type === "tv" ? "Series" : "Movie"}
                                  </Chip>
                                  {result.release_date || result.first_air_date ? (
                                    <span className="text-xs tabular-nums text-zinc-400">
                                      {new Date(result.release_date || result.first_air_date).getFullYear()}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                              <Button size="sm" onClick={() => handleLinkMedia(result)}>
                                Link
                              </Button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}

                  {linkedMedia.length > 0 ? (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {linkedMedia.map((link) => (
                        <li
                          key={link.id}
                          className={cx(insetSurfaceClasses, "group flex items-center gap-1 pr-2 transition-colors hover:border-white/15")}
                        >
                          <button
                            type="button"
                            onClick={() => goToLinked(link)}
                            className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 text-left"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300">
                              <Icon name={link.mediaType === "tv" ? "live_tv" : "movie"} size={20} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-white transition-colors group-hover:text-primary-fixed">
                                {link.mediaTitle}
                              </span>
                              <span className="text-xs text-zinc-400">{link.mediaType === "tv" ? "Series" : "Movie"}</span>
                            </span>
                          </button>
                          {isLoggedIn ? (
                            <IconButton
                              icon="link_off"
                              label={`Unlink ${link.mediaTitle}`}
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUnlinkMedia(link.mediaId, link.mediaType)}
                            />
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : !showLinker ? (
                    <p className="text-sm text-zinc-400">No movie or series adaptations linked yet.</p>
                  ) : null}
                </section>
              </>
            }
            aside={
              <>
                <ScoreBadge score={game.rating ? game.rating / 10 : null} source="IGDB" />
                <FactList
                  facts={[
                    game.releaseDate
                      ? {
                          label: "Released",
                          value: new Date(game.releaseDate).toLocaleDateString("en", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }),
                        }
                      : null,
                    game.platforms?.length ? { label: "Platforms", value: game.platforms.length } : null,
                    game.genres?.length ? { label: "Genre", value: game.genres.slice(0, 2).join(", ") } : null,
                  ]}
                />
                {game.platforms?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {game.platforms.map((p: string) => (
                      <Chip key={p}>{p}</Chip>
                    ))}
                  </div>
                ) : null}
              </>
            }
          />
        </>
      )}
    </MediaModal>
  );
}
