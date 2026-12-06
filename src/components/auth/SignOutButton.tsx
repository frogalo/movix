"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui";

type SignOutButtonProps = {
  className?: string;
  label?: string;
};

export function SignOutButton({ className, label = "Sign out" }: SignOutButtonProps) {
  return (
    <Button icon="logout" className={className} onClick={() => signOut({ callbackUrl: "/" })}>
      {label}
    </Button>
  );
}
