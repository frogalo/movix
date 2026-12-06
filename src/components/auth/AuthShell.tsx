import { Surface, pageTitleClasses } from "@/components/ui";

/**
 * Shared frame for every account screen (sign in, reset, verify):
 * centred single column, quiet backdrop, one surface.
 */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center px-4 pb-28 pt-24 md:ml-64 md:w-[calc(100%-16rem)] md:px-10 md:pb-16 md:pt-16">
      <div className="relative w-full max-w-[440px]">
        <div className="mb-8 text-center">
          <h1 className={pageTitleClasses}>
            {title}
          </h1>
          {description ? <p className="mx-auto mt-2 max-w-[38ch] text-[15px] leading-relaxed text-zinc-400">{description}</p> : null}
        </div>
        <Surface className="p-6 md:p-8">{children}</Surface>
        {footer ? <div className="mt-6 text-center text-sm text-zinc-400">{footer}</div> : null}
      </div>
    </main>
  );
}

export function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} width="18" height="18">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/>
      <path fill="#34A853" d="M3.5 7.5l3.2 2.4C7.6 8 9.6 6.5 12 6.5c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.5z" opacity="0"/>
      <path fill="#4285F4" d="M21.2 10.6H12v3.5h5.5c-.3 1.3-1.1 2.4-2.3 3.1l3.6 2.8c2.1-1.9 3.4-4.8 3.4-8.2 0-.4 0-.8-.1-1.2z"/>
      <path fill="#FBBC05" d="M6.3 14.3a5.8 5.8 0 010-4.6L2.9 7.1a9.6 9.6 0 000 9.8l3.4-2.6z"/>
      <path fill="#34A853" d="M12 21.6c2.6 0 4.8-.9 6.4-2.4l-3.6-2.8c-.8.6-1.9 1-2.8 1-2.4 0-4.4-1.6-5.2-3.8l-3.4 2.6c1.6 3.2 4.9 5.4 8.6 5.4z"/>
      <path fill="#EA4335" d="M12 6.4c1.6 0 3 .6 4.1 1.6l3-3C17.2 3.3 14.8 2.4 12 2.4 8.3 2.4 5 4.6 3.4 7.8l3.4 2.6C7.6 8.1 9.6 6.4 12 6.4z"/>
    </svg>
  );
}
