"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { UserAvatar } from "@/components/common/UserAvatar";
import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { Icon, IconButton } from "@/components/ui";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w200";

interface NotificationItem {
  id: string;
  type: "follow" | "tv_premiere" | "movie_premiere";
  title: string;
  message: string;
  user?: {
    id: string;
    name: string | null;
    image: string | null;
  };
  media?: {
    id: number;
    title: string;
    posterPath: string | null;
    mediaType: "movie" | "tv";
    extraInfo?: string;
  };
  link: string;
  timestamp: string;
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "1d ago";
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        const list: NotificationItem[] = data.notifications || [];
        setNotifications(list);

        const lastRead = localStorage.getItem("movix_notifications_last_read");
        const lastReadTimestamp = lastRead ? new Date(lastRead).getTime() : 0;

        const unread = list.filter(
          (n) => new Date(n.timestamp).getTime() > lastReadTimestamp
        ).length;

        setUnreadCount(unread);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleToggle = () => {
    if (!open) {
      localStorage.setItem("movix_notifications_last_read", new Date().toISOString());
      setUnreadCount(0);
    }
    setOpen((prev) => !prev);
  };

  const kind = (item: NotificationItem) =>
    item.type === "follow"
      ? { icon: "person_add", label: "New follower" }
      : item.type === "tv_premiere"
        ? { icon: "live_tv", label: "New episode" }
        : { icon: "movie", label: "Now out" };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Icon name="notifications" size={22} filled={open} />
        {unreadCount > 0 && (
          <span
            aria-hidden
            className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-container px-1 text-[11px] font-bold leading-none text-on-primary-fixed ring-2 ring-surface-container-low"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-labelledby="notifications-heading"
          className="fixed inset-x-4 top-[calc(env(safe-area-inset-top,0px)+4.5rem)] z-[100] overflow-hidden rounded-2xl border border-white/[0.08] bg-surface-container-high shadow-[0_24px_60px_-16px_rgba(0,0,0,0.8)] animate-fade-in md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-3 md:w-[380px]"
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] py-2 pl-4 pr-2">
            <h3 id="notifications-heading" className="font-display text-base font-semibold text-white">
              Notifications
            </h3>
            <IconButton
              icon="refresh"
              label="Refresh notifications"
              variant="ghost"
              size="sm"
              onClick={fetchNotifications}
              disabled={loading}
              className={loading ? "[&>span]:animate-spin" : undefined}
            />
          </div>

          <div className="max-h-[min(28rem,70vh)] overflow-y-auto p-1.5">
            {notifications.length === 0 && loading ? (
              <div className="space-y-1 p-1" role="status" aria-label="Loading notifications">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-3 p-2">
                    <div className="h-14 w-10 animate-pulse rounded-lg bg-white/[0.06]" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" />
                      <div className="h-3.5 w-2/3 animate-pulse rounded bg-white/[0.06]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {notifications.length === 0 && !loading && (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <Icon name="notifications_off" size={32} className="text-zinc-400" />
                <p className="font-display text-[15px] font-semibold text-white">You&apos;re all caught up</p>
                <p className="text-[13px] leading-relaxed text-zinc-400">
                  Follow people or track series to hear about new episodes and followers.
                </p>
              </div>
            )}

            <ul>
              {notifications.map((item) => {
                const k = kind(item);
                return (
                  <li key={item.id}>
                    <Link
                      href={item.link}
                      onClick={() => setOpen(false)}
                      className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/[0.05]"
                    >
                      <div className="flex h-14 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-container-highest">
                        {item.type === "follow" && item.user ? (
                          <UserAvatar
                            image={item.user.image}
                            name={item.user.name}
                            sizeClassName="w-10 h-10"
                            textClassName="text-[12px]"
                          />
                        ) : item.media?.posterPath ? (
                          <ImageWithLoader
                            src={TMDB_IMAGE_BASE + item.media.posterPath}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Icon name={k.icon} size={20} className="text-zinc-400" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <Icon name={k.icon} size={14} />
                            {k.label}
                          </span>
                          <time dateTime={item.timestamp} className="shrink-0 tabular-nums">
                            {timeAgo(item.timestamp)}
                          </time>
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-zinc-200 group-hover:text-white">
                          {item.type === "follow" ? (
                            <>
                              <strong className="font-semibold text-white">{item.user?.name ?? "Someone"}</strong> started
                              following you
                            </>
                          ) : (
                            <>
                              <strong className="font-semibold text-white">{item.media?.title}</strong>
                              {item.type === "tv_premiere" && item.media?.extraInfo ? (
                                <span className="text-zinc-400"> · {item.media.extraInfo}</span>
                              ) : item.type === "movie_premiere" ? (
                                " is out now"
                              ) : null}
                            </>
                          )}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
