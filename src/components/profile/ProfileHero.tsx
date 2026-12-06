import { UserAvatar } from "@/components/common/UserAvatar";
import { pageTitleClasses } from "@/components/ui";

/** Shared header for your profile and other members' profiles. */
export function ProfileHero({
  name,
  image,
  email,
  meta,
  badges,
  actions,
}: {
  name: string;
  image?: string | null;
  email?: string | null;
  meta?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-12 flex flex-col items-center gap-6 text-center md:flex-row md:items-center md:gap-8 md:text-left">
      <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full bg-surface-container-high ring-1 ring-white/10 md:h-32 md:w-32">
        <UserAvatar
          image={image}
          name={name}
          email={email ?? undefined}
          sizeClassName="w-full h-full"
          textClassName="text-3xl md:text-4xl"
          className="h-full w-full"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h1 className={pageTitleClasses}>
          {name}
        </h1>
        {meta ? <div className="mt-1.5 text-[15px] text-zinc-400">{meta}</div> : null}
        {badges ? <div className="mt-3 flex flex-wrap justify-center gap-2 md:justify-start">{badges}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center justify-center gap-2.5">{actions}</div> : null}
    </header>
  );
}
