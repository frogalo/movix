"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui";

export function BottomNavBar() {
  const pathname = usePathname();
  const homeHref = "/trending";
  const [showTopRated, setShowTopRated] = useState(false);

  useEffect(() => {
    const checkSetting = () => {
      if (typeof window !== "undefined") {
        const val = localStorage.getItem("movix_show_top_rated_mobile");
        setShowTopRated(val === "true");
      }
    };

    checkSetting();
    window.addEventListener("storage", checkSetting);
    window.addEventListener("movix-settings-changed", checkSetting);

    return () => {
      window.removeEventListener("storage", checkSetting);
      window.removeEventListener("movix-settings-changed", checkSetting);
    };
  }, []);

  const isActive = (path: string) =>
    path === "/trending"
      ? (pathname === "/" || pathname === "/trending")
      : (path === "/" ? pathname === path : pathname.startsWith(path));

  const linkClass = (path: string) =>
    `flex flex-1 flex-col items-center justify-center gap-1 h-14 rounded-xl transition-colors touch-manipulation ${
      isActive(path) ? "text-primary-container" : "text-zinc-400 active:text-zinc-200"
    }`;

  return (
    <nav aria-label="Primary" className="md:hidden fixed bottom-0 z-[60] flex w-full items-center justify-around border-t border-white/[0.06] bg-surface-container-lowest/85 px-2 pt-1.5 pb-1.5 backdrop-blur-2xl safe-bottom">
      <Link href={homeHref} className={linkClass(homeHref)} aria-current={isActive(homeHref) ? "page" : undefined}>
        <Icon name="movie" size={22} />
        <span className="text-[11px] font-medium">Home</span>
      </Link>
      {showTopRated && (
        <Link href="/top-rated" className={linkClass("/top-rated")} aria-current={isActive("/top-rated") ? "page" : undefined}>
          <Icon name="star" size={22} />
          <span className="text-[11px] font-medium truncate">Top Rated</span>
        </Link>
      )}
      <Link href="/library" className={linkClass("/library")} aria-current={isActive("/library") ? "page" : undefined}>
        <Icon name="video_library" size={22} />
        <span className="text-[11px] font-medium">Library</span>
      </Link>
      <Link href="/social" className={linkClass("/social")} aria-current={isActive("/social") ? "page" : undefined}>
        <Icon name="group" size={22} />
        <span className="text-[11px] font-medium">Social</span>
      </Link>
      <Link href="/profile" className={linkClass("/profile")} aria-current={isActive("/profile") ? "page" : undefined}>
        <Icon name="person" size={22} />
        <span className="text-[11px] font-medium">Profile</span>
      </Link>
    </nav>
  );
}
