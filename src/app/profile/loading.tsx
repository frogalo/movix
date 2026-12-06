import { PageContainer } from "@/components/ui/PageShell";
import { Skeleton } from "@/components/ui";
import { ProfileStatsSkeleton } from "@/components/profile/ProfileStatsSection";

export default function ProfileLoading() {
  return (
    <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]" aria-busy>
      <PageContainer>
        <div className="mb-12 flex flex-col items-center gap-6 md:flex-row md:gap-8">
          <Skeleton className="h-28 w-28 rounded-full md:h-32 md:w-32" />
          <div className="flex flex-1 flex-col items-center gap-3 md:items-start">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-4 w-72" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <Skeleton className="h-11 w-32 rounded-xl" />
        </div>
        <div className="space-y-16">
          <ProfileStatsSkeleton />
          <div className="space-y-4">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        </div>
      </PageContainer>
    </main>
  );
}
