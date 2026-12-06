"use client";

import { useEffect } from "react";
import { Button, ButtonLink, EmptyState } from "@/components/ui";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // NEXT_REDIRECT is an internal Next.js mechanism for redirect(), not a real error
    if (error?.message !== "NEXT_REDIRECT" && error?.digest !== "NEXT_REDIRECT") {
      console.error(error);
    }
  }, [error]);

  return (
    <main className="flex min-h-screen w-full items-center justify-center px-4 py-24 md:ml-64 md:w-[calc(100%-16rem)]">
      <EmptyState
        icon="error"
        title="Something went wrong"
        body="This page failed to load. Try again, or head back home if it keeps happening."
        action={
          <div className="flex flex-wrap justify-center gap-2.5">
            <Button variant="primary" icon="refresh" onClick={() => reset()}>
              Try again
            </Button>
            <ButtonLink href="/" icon="home">
              Back to home
            </ButtonLink>
          </div>
        }
        className="w-full max-w-md"
      />
    </main>
  );
}
