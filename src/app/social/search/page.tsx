"use client";

import { useState } from "react";
import Link from "next/link";
import { ButtonLink, EmptyState, Icon, Input, Surface } from "@/components/ui";
import { PageContainer, PageHeader } from "@/components/ui/PageShell";
import { UserAvatar } from "@/components/common/UserAvatar";
import { FollowButton } from "@/components/social/FollowButton";

interface User {
  id: string;
  name: string | null;
  image: string | null;
  createdAt: string;
  isFollowing: boolean;
  _count: {
    ratings: number;
    tvShows: number;
  };
}

export default function SocialSearchPage() {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setUsers([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/social/search?q=${encodeURIComponent(value)}`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
        setSearched(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full md:ml-64 md:w-[calc(100%-16rem)]">
      <PageContainer className="max-w-3xl">
        <PageHeader
          title="Find friends"
          description="Search for other movix members and follow what they watch."
          actions={
            <ButtonLink href="/social" variant="ghost" icon="arrow_back">
              Social
            </ButtonLink>
          }
        />

        <div className="relative mb-8">
          <Icon
            name="search"
            size={20}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name"
            aria-label="Search members by name"
            autoFocus
            className="pl-12 pr-12"
          />
          {loading && (
            <span
              aria-hidden
              className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-white/20 border-t-primary-container"
            />
          )}
        </div>

        {searched && users.length === 0 && !loading && (
          <EmptyState
            icon="person_search"
            title="No members found"
            body={`Nobody public matches “${query}”. Check the spelling or try a shorter name.`}
          />
        )}

        {!searched && !loading && (
          <EmptyState
            icon="group"
            title="Search for members"
            body="Type at least two letters of a name to start."
          />
        )}

        <ul className="space-y-2">
          {users.map((user) => (
            <li key={user.id}>
              <Surface className="group flex items-center gap-4 p-3 pr-4 transition-colors hover:border-white/15 hover:bg-surface-container/70">
                <Link
                  href={`/users/${user.id}`}
                  className="flex min-w-0 flex-1 items-center gap-4 rounded-xl"
                >
                  <UserAvatar
                    image={user.image}
                    name={user.name}
                    sizeClassName="w-12 h-12"
                    textClassName="text-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-white transition-colors group-hover:text-primary-fixed">
                      {user.name ?? "movix member"}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {user._count.ratings} movies · {user._count.tvShows} series
                    </p>
                  </div>
                </Link>

                <FollowButton
                  size="sm"
                  targetUserId={user.id}
                  initialIsFollowing={user.isFollowing}
                />
              </Surface>
            </li>
          ))}
        </ul>
      </PageContainer>
    </main>
  );
}
