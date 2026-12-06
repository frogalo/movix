"use client";

import { useSession } from "next-auth/react";
import { IconButton } from "@/components/ui";
import { Wordmark } from "./Wordmark";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";

export function TopNavBar() {
  const { data: session } = useSession();
  const landingHref = session?.user ? "/library" : "/";

  return (
    <nav className="md:hidden fixed top-0 z-[60] w-full border-b border-white/[0.06] bg-surface-container-lowest/85 px-4 pt-[env(safe-area-inset-top,0px)] backdrop-blur-2xl">
      <div className="h-16 flex justify-between items-center w-full">
        <Wordmark href={landingHref} className="text-[26px] leading-none" />
        <div className="flex items-center gap-2">
        {session?.user && (
          <div className="w-10 h-10 flex items-center justify-center">
            <NotificationCenter />
          </div>
        )}
        <IconButton icon="search" label="Search" onClick={() => window.dispatchEvent(new Event('open-mobile-search'))} />
        </div>
      </div>
    </nav>
  );
}
