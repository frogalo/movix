"use client";

import { forwardRef } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

type IconButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: string;
  /** Required accessible name. */
  label: string;
  size?: "sm" | "md";
  /** glass: on page surfaces. overlay: floating on imagery. ghost: inside toolbars. */
  variant?: "glass" | "overlay" | "ghost";
  filled?: boolean;
  active?: boolean;
};

const sizes = { sm: "h-9 w-9", md: "h-10 w-10" };
const variants = {
  glass: "border border-white/10 bg-white/[0.06] text-zinc-200 hover:border-white/20 hover:bg-white/[0.1] hover:text-white",
  overlay: "border border-white/15 bg-black/55 text-white backdrop-blur-md hover:bg-black/75",
  ghost: "text-zinc-400 hover:bg-white/[0.06] hover:text-white",
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, label, size = "md", variant = "glass", filled, active, className, type, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full transition-[background-color,border-color,color,transform] duration-200 active:scale-95 disabled:pointer-events-none disabled:opacity-50 touch-manipulation",
        sizes[size],
        variants[variant],
        active && "text-primary-container",
        className
      )}
      {...props}
    >
      <Icon name={icon} size={size === "sm" ? 18 : 20} filled={filled ?? active} />
    </button>
  );
});
