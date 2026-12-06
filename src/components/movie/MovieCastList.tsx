"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pressable } from "@/lib/pressable";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { Icon, IconButton, SectionHeading, Skeleton } from "@/components/ui";

export type CastMember = {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
};

interface MovieCastListProps {
  isLoading: boolean;
  cast?: CastMember[];
  onSelectActor?: (actorId: number) => void;
  title?: string;
}

/** Horizontal cast rail shared by movie and series modals. */
export function MovieCastList({ isLoading, cast, onSelectActor, title = "Cast" }: MovieCastListProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const updateEdges = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    updateEdges();
    const el = railRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateEdges, cast, isLoading]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (!isLoading && !cast?.length) return null;
  const canScroll = !edges.start || !edges.end;
  return (
    <section className="space-y-4">
      <SectionHeading
        title={title}
        size="sm"
        as="h3"
        count={cast?.length || undefined}
        action={
          canScroll ? (
            <div className="hidden items-center gap-2 md:flex">
              <IconButton icon="chevron_left" label="Previous cast members" size="sm" variant="glass" disabled={edges.start} onClick={() => scrollByPage(-1)} />
              <IconButton icon="chevron_right" label="More cast members" size="sm" variant="glass" disabled={edges.end} onClick={() => scrollByPage(1)} />
            </div>
          ) : null
        }
      />
      <div
        ref={railRef}
        onScroll={updateEdges}
        className="-mx-5 flex snap-x scroll-px-5 md:scroll-px-1 -mt-2 gap-4 overflow-x-auto px-5 pb-1 pt-2 hide-scrollbar md:-mx-1 md:px-1">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex w-[88px] shrink-0 flex-col gap-2">
                <Skeleton className="aspect-square w-full rounded-full" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
            ))
          : cast!.map((actor) => (
              <div
                key={actor.id}
                {...(onSelectActor
                  ? pressable(
                      () => onSelectActor(actor.id),
                      `${actor.name}${actor.character ? ` as ${actor.character}` : ""}`
                    )
                  : {})}
                className={`group flex w-[88px] shrink-0 snap-start flex-col gap-2 rounded-xl ${onSelectActor ? "cursor-pointer" : ""}`}
              >
                <div className="aspect-square w-full overflow-hidden rounded-full bg-surface-container-high ring-1 ring-white/10 transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:ring-2 group-hover:ring-primary-container/70">
                  {actor.profile_path ? (
                    <ImageWithLoader
                      src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-400">
                      <Icon name="person" size={28} />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-white transition-colors group-hover:text-primary-container">
                    {actor.name}
                  </p>
                  {actor.character ? <p className="truncate text-xs text-zinc-400">{actor.character}</p> : null}
                </div>
              </div>
            ))}
      </div>
    </section>
  );
}
