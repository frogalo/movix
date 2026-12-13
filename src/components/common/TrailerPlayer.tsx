"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useModalDialog } from "@/components/common/useModalDialog";
import { Icon, IconButton, buttonClasses } from "@/components/ui";

type TrailerVideo = {
  id: string;
  key: string;
  name: string;
  type: string;
  official: boolean;
};

interface TrailerPlayerProps {
  movieId: number | string;
  movieTitle: string;
  isOpen: boolean;
  onClose: () => void;
  mediaType?: "movie" | "tv";
}

export function TrailerPlayer({
  movieId,
  movieTitle,
  isOpen,
  onClose,
  mediaType = "movie",
}: TrailerPlayerProps) {
  const [videos, setVideos] = useState<TrailerVideo[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Fetch trailers when opened
  useEffect(() => {
    if (!isOpen || !movieId) return;

    setIsLoading(true);
    setError(null);
    setActiveIndex(0);

    const apiPath = mediaType === "tv" ? `/api/tv/${movieId}/videos` : `/api/movies/${movieId}/videos`;

    fetch(apiPath)
      .then((res) => res.json())
      .then((data) => {
        if (data.videos?.length) {
          setVideos(data.videos);
        } else {
          setError("No trailers available for this title.");
          setVideos([]);
        }
      })
      .catch(() => setError("Failed to load trailers. Please try again."))
      .finally(() => setIsLoading(false));
  }, [isOpen, movieId, mediaType]);

  const { ref: dialogRef, dialogProps } = useModalDialog(isOpen, onClose, {
    labelledBy: "trailer-title",
  });

  // Reset state on close
  useEffect(() => {
    if (!isOpen) {
      setVideos([]);
      setError(null);
      setActiveIndex(0);
    }
  }, [isOpen]);

  const activeVideo = videos[activeIndex] ?? null;

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  // Portaled to <body>: rendered in place, a transformed or z-indexed ancestor
  // could clip it or stack it underneath the detail modal it was opened from.
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex overflow-y-auto overscroll-contain p-4 md:p-10">
          <motion.div
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/92 backdrop-blur-xl"
            onClick={onClose}
          />

          <motion.div
            ref={dialogRef}
            {...dialogProps}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16, transition: { duration: 0.16, ease: "easeIn" } }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            // Width follows the viewport height too, so title, close button,
            // video and tabs all fit on short/landscape screens. m-auto centres
            // without pushing the top out of reach when it does overflow.
            style={{ maxWidth: "min(64rem, calc((100dvh - 10rem) * 16 / 9))" }}
            className="relative z-10 m-auto flex w-full min-w-[min(100%,280px)] flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="trailer-title" className="min-w-0 truncate font-display text-lg font-semibold text-white md:text-xl">
                {movieTitle}
                <span className="ml-2 font-sans text-sm font-normal text-zinc-400">Trailer</span>
              </h2>
              <IconButton icon="close" label="Close trailer" onClick={onClose} />
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10 shadow-[0_32px_80px_-16px_rgba(0,0,0,0.8)]">
              {isLoading ? (
                <div role="status" aria-label="Loading trailer" className="h-full w-full animate-pulse bg-surface-container" />
              ) : error ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-surface-container p-6 text-center">
                  <Icon name="videocam_off" size={40} className="text-zinc-400" />
                  <p className="text-sm text-zinc-400">{error}</p>
                </div>
              ) : activeVideo ? (
                <iframe
                  ref={iframeRef}
                  key={activeVideo.key}
                  src={`https://www.youtube.com/embed/${activeVideo.key}?autoplay=1&rel=0&modestbranding=1&color=white`}
                  title={activeVideo.name}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : null}
            </div>

            {videos.length > 1 && (
              <div role="tablist" aria-label="Videos" className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
                {videos.map((video, index) => {
                  const selected = index === activeIndex;
                  return (
                    <button
                      key={video.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveIndex(index)}
                      className={buttonClasses({
                        size: "sm",
                        variant: "secondary",
                        className: selected
                          ? "border-primary-container/40 bg-primary-container/10 text-primary-fixed"
                          : "text-zinc-300",
                      })}
                    >
                      <Icon name={selected ? "graphic_eq" : "play_arrow"} size={16} filled />
                      <span className="max-w-[200px] truncate">{video.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
