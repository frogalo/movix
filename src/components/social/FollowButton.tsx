"use client";

import { useState } from "react";
import { Button, type ButtonSize } from "@/components/ui";

interface FollowButtonProps {
  targetUserId: string;
  initialIsFollowing?: boolean;
  className?: string;
  size?: ButtonSize;
}

export function FollowButton({
  targetUserId,
  initialIsFollowing = false,
  className = "",
  size = "md",
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);

  const handleToggleFollow = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setLoading(true);
    try {
      const res = await fetch("/api/social/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.isFollowing);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      size={size}
      variant={isFollowing ? "secondary" : "primary"}
      icon={isFollowing ? "how_to_reg" : "person_add"}
      loading={loading}
      onClick={handleToggleFollow}
      aria-pressed={isFollowing}
      className={className}
    >
      {isFollowing ? "Following" : "Follow"}
    </Button>
  );
}
