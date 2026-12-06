import { Skeleton } from "@/components/ui";
import { PageContainer } from "@/components/ui/PageShell";
import { PosterGridSkeleton } from "@/components/ui/PosterCard";
import { StatGridSkeleton } from "@/components/ui/StatGrid";
import { MediaRowSkeleton } from "@/components/ui/MediaRow";

export default function UserProfileLoading() {
  return (
    <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]" aria-busy>
      <PageContainer>
        <div className="mb-12 flex flex-col items-center gap-6 md:flex-row md:items-center">
          <Skeleton className="h-28 w-28 rounded-full md:h-32 md:w-32" />
          <div className="flex flex-1 flex-col items-center gap-3 md:items-start">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-11 w-32 rounded-xl" />
        </div>
        <div className="space-y-16">
          <section className="space-y-6">
            <Skeleton className="h-7 w-44" />
            <StatGridSkeleton />
          </section>
          <section className="space-y-6">
            <Skeleton className="h-7 w-36" />
            <PosterGridSkeleton count={6} />
          </section>
          <section className="space-y-3">
            <Skeleton className="h-7 w-44" />
            {Array.from({ length: 3 }).map((_, i) => (
              <MediaRowSkeleton key={i} />
            ))}
          </section>
        </div>
      </PageContainer>
    </main>
  );
}
