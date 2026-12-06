import { cx } from "./cx";
import { SectionHeading } from "./SectionHeading";

/** Standard page container: clears the side rail on desktop and the top bar on mobile. */
export function PageContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("mx-auto w-full max-w-[1600px] px-4 pb-28 pt-24 md:px-10 md:pb-16 md:pt-12", className)}>
      {children}
    </div>
  );
}

/** The one page header: h1 + optional supporting line + right-side actions. */
export function PageHeader({
  title,
  description,
  actions,
  icon,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  icon?: string;
  className?: string;
}) {
  return (
    <div className={cx("mb-10 flex flex-col gap-4 md:mb-12 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        <SectionHeading as="h1" size="lg" title={title} icon={icon} />
        {description ? <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-zinc-400">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}
