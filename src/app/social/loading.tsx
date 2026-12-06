import { Skeleton, Surface } from "@/components/ui";
import { PageContainer } from "@/components/ui/PageShell";

function FeedCardSkeleton() {
  return (
    <Surface className="flex gap-4 p-3 sm:p-4">
      <Skeleton className="aspect-[2/3] w-20 shrink-0 rounded-xl sm:w-24" />
      <div className="flex-1 space-y-3 pt-1">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-7 w-7 rounded-full" />
          <Skeleton className="h-3.5 w-32" />
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3.5 w-1/2" />
      </div>
    </Surface>
  );
}

export default function SocialLoading() {
  return (
    <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]" aria-busy>
      <PageContainer className="max-w-5xl">
        <div className="mb-10 flex flex-col gap-4 md:mb-12 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-11 w-36 rounded-xl" />
        </div>
        <div className="space-y-10">
          {[4, 2].map((n, g) => (
            <section key={g}>
              <Skeleton className="mb-4 h-5 w-24" />
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {Array.from({ length: n }).map((_, i) => (
                  <FeedCardSkeleton key={i} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </PageContainer>
    </main>
  );
}
