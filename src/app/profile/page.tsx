import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { prisma } from "@/lib/prisma";
import { ProfileActions } from "@/components/profile/ProfileActions";
import { ProfileHero } from "@/components/profile/ProfileHero";
import { Chip } from "@/components/ui";
import { PageContainer } from "@/components/ui/PageShell";
import { ProfileStatsSection, ProfileStatsSkeleton } from "@/components/profile/ProfileStatsSection";

export const dynamic = 'force-dynamic';

export default async function Profile() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  const userId = session.user.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      emailVerified: true,
      isPrivate: true,
      createdAt: true,
    },
  });

  if (!user) return null;

  const joinedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(user.createdAt);

  const isVerified = !!user.emailVerified || (user.email ? user.email.toLowerCase().endsWith("@gmail.com") : false);

  return (
    <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]">
      <PageContainer>
        <ProfileHero
          name={user.name ?? "movix member"}
          image={user.image}
          email={user.email}
          meta={
            <>
              {user.email} · Member since {joinedDate}
            </>
          }
          badges={
            isVerified ? (
              <Chip tone="success" icon="verified">Verified</Chip>
            ) : (
              <Chip tone="accent" icon="gpp_maybe">Verification pending</Chip>
            )
          }
          actions={<SignOutButton />}
        />

        <div className="space-y-16">
          <Suspense fallback={<ProfileStatsSkeleton />}>
            <ProfileStatsSection userId={userId} />
          </Suspense>
          <ProfileActions initialIsPrivate={user.isPrivate} />
        </div>
      </PageContainer>
    </main>
  );
}
