import { Icon } from "./Icon";
import { cx } from "./cx";

/** Inline status message: success, error or neutral info. */
export function Notice({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "success" | "error";
  children: React.ReactNode;
  className?: string;
}) {
  const icon = tone === "success" ? "check_circle" : tone === "error" ? "error" : "info";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        tone === "success" && "border-success/20 bg-success/[0.08] text-success",
        tone === "error" && "border-error/25 bg-error/[0.08] text-on-error-container",
        tone === "info" && "border-white/10 bg-white/[0.03] text-zinc-300"
      )}
    >
      <Icon name={icon} size={18} filled className="mt-0.5" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
