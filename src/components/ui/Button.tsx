"use client";

import Link from "next/link";
import { forwardRef } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold " +
  "transition-[background-color,border-color,color,filter,transform] duration-200 ease-out " +
  "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 touch-manipulation select-none";

const variants: Record<ButtonVariant, string> = {
  // Popcorn Yellow: the one primary action per view.
  primary:
    // Hover brightens only on real pointers, so a tap never leaves a stuck pale state.
    "bg-primary-container text-on-primary-fixed [@media(hover:hover)]:hover:brightness-110 active:brightness-95",
  // Glass: every secondary action.
  secondary:
    "border border-white/10 bg-white/[0.06] text-on-surface hover:border-white/20 hover:bg-white/[0.1]",
  ghost: "text-zinc-300 hover:bg-white/[0.06] hover:text-white",
  danger:
    "border border-error/25 bg-error/10 text-error hover:border-error/40 hover:bg-error/15",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 rounded-lg px-3.5 text-[13px]",
  md: "h-11 rounded-xl px-5 text-sm",
  lg: "h-12 rounded-xl px-6 text-[15px]",
};

const iconSizes: Record<ButtonSize, number> = { sm: 16, md: 18, lg: 20 };

export function buttonClasses({
  variant = "secondary",
  size = "md",
  block = false,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; block?: boolean; className?: string } = {}) {
  return cx(base, variants[variant], sizes[size], block && "w-full", className);
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  /** Material Symbols name shown before the label. */
  icon?: string;
  /** Fill the icon (active / selected state). */
  iconFilled?: boolean;
  loading?: boolean;
};

export type ButtonProps = CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size = "md", block, icon, iconFilled, loading, className, children, disabled, type, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, block, className })}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80"
        />
      ) : icon ? (
        <Icon name={icon} size={iconSizes[size]} filled={iconFilled} />
      ) : null}
      {children}
    </button>
  );
});

export type ButtonLinkProps = CommonProps & React.ComponentProps<typeof Link>;

export function ButtonLink({ variant, size = "md", block, icon, iconFilled, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={buttonClasses({ variant, size, block, className })} {...props}>
      {icon ? <Icon name={icon} size={iconSizes[size]} filled={iconFilled} /> : null}
      {children}
    </Link>
  );
}
