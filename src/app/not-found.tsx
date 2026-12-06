import { ButtonLink, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center px-4 py-24 md:ml-64 md:w-[calc(100%-16rem)]">
      <EmptyState
        icon="explore_off"
        title="Page not found"
        body="This page doesn't exist, was removed, or moved somewhere else."
        action={
          <ButtonLink href="/" variant="primary" icon="home">
            Back to home
          </ButtonLink>
        }
        className="w-full max-w-md"
      />
    </main>
  );
}
