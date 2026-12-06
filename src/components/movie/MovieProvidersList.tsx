"use client";

import { ImageWithLoader } from "@/components/common/ImageWithLoader";
import { insetSurfaceClasses, cx } from "@/components/ui";
import { Skeleton } from "@/components/ui";

export type StreamingProvider = {
  provider_id: number;
  provider_name: string;
  logo_path: string;
};

interface MovieProvidersListProps {
  isLoading: boolean;
  providers?: StreamingProvider[];
}

/** "Where to watch" block for the detail sidebar. */
export function MovieProvidersList({ isLoading, providers }: MovieProvidersListProps) {
  return (
    <section className={cx(insetSurfaceClasses, "px-4 py-4")}>
      <h3 className="mb-3 text-[13px] font-medium text-zinc-400">Where to watch</h3>
      {isLoading ? (
        <div className="flex gap-2.5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-10 rounded-xl" />
          ))}
        </div>
      ) : providers?.length ? (
        <ul className="flex flex-wrap gap-2.5">
          {providers.map((provider) => (
            <li key={provider.provider_id} title={provider.provider_name}>
              <ImageWithLoader
                src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
                alt={provider.provider_name}
                className="h-full w-full rounded-xl object-cover ring-1 ring-white/10"
                wrapperClassName="h-10 w-10 shrink-0 rounded-xl"
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-400">Not streaming in your region right now.</p>
      )}
    </section>
  );
}
