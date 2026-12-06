"use client";

import Link from "next/link";
import { Wordmark } from "./Wordmark";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Icon } from "@/components/ui";

export function SideNavBar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const landingHref = session?.user ? "/library" : "/";
  const homeHref = "/trending";

  const isActive = (path: string) =>
    path === "/trending"
      ? (pathname === "/" || pathname === "/trending")
      : (path === "/" ? pathname === path : pathname.startsWith(path));

  const baseLinkStyle = "flex h-11 items-center gap-3.5 rounded-xl px-3.5 text-[15px] transition-colors duration-200";
  const activeLinkStyle = "bg-primary-container/10 text-primary-container font-semibold";
  const inactiveLinkStyle = "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100";

  return (
    <aside className="hidden md:flex fixed left-0 top-0 z-40 h-full w-64 flex-col gap-4 border-r border-white/[0.06] bg-surface-container-lowest/90 py-8 backdrop-blur-2xl">
      <div className="px-7 pb-6">
        <Wordmark href={landingHref} loop className="text-[32px] leading-none" />
      </div>
      <nav aria-label="Primary" className="flex-1 space-y-1 px-4 font-display">
        <Link href={homeHref} aria-current={isActive(homeHref) ? "page" : undefined} className={`${baseLinkStyle} ${isActive(homeHref) ? activeLinkStyle : inactiveLinkStyle}`}>
          <Icon name="movie" size={22} />
          Home
        </Link>
        <Link href="/top-rated" aria-current={isActive('/top-rated') ? "page" : undefined} className={`${baseLinkStyle} ${isActive('/top-rated') ? activeLinkStyle : inactiveLinkStyle}`}>
          <Icon name="star" size={22} />
          Top Rated
        </Link>
        <Link href="/library" aria-current={isActive('/library') ? "page" : undefined} className={`${baseLinkStyle} ${isActive('/library') ? activeLinkStyle : inactiveLinkStyle}`}>
          <Icon name="video_library" size={22} />
          Library
        </Link>
        <Link href="/social" aria-current={isActive('/social') ? "page" : undefined} className={`${baseLinkStyle} ${isActive('/social') ? activeLinkStyle : inactiveLinkStyle}`}>
          <Icon name="group" size={22} />
          Social
        </Link>
        <Link href="/profile" aria-current={isActive('/profile') ? "page" : undefined} className={`${baseLinkStyle} ${isActive('/profile') ? activeLinkStyle : inactiveLinkStyle}`}>
          <Icon name="person" size={22} />
          Profile
        </Link>
      </nav>
    </aside>
  );
}
