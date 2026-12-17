import { forwardRef, useId } from "react";
import { cx } from "./cx";

// 16px on mobile: iOS Safari zooms the page into any focused field whose
// text is smaller, and stays zoomed after blur, cropping the layout.
export const controlClasses =
  "w-full rounded-xl border border-white/10 bg-surface-container-lowest/70 px-4 text-base text-on-surface md:text-[15px] " +
  "placeholder:text-zinc-500 transition-[border-color,box-shadow,background-color] duration-200 " +
  "hover:border-white/20 focus:border-tertiary-container/70 focus:bg-surface-container-lowest " +
  "focus:outline-none focus:ring-4 focus:ring-tertiary-container/15 " +
  "disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-error/60";

type FieldProps = {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  /** Element shown at the right of the label row (e.g. "Forgot password?"). */
  aside?: React.ReactNode;
  className?: string;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => React.ReactNode;
};

/** Label + control + hint/error, wired for assistive tech. */
export function Field({ label, hint, error, aside, className, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      {label || aside ? (
        <div className="flex items-baseline justify-between gap-3">
          {label ? (
            <label htmlFor={id} className="text-sm font-medium text-zinc-200">
              {label}
            </label>
          ) : <span />}
          {aside}
        </div>
      ) : null}
      {children({ id, describedBy, invalid: !!error })}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-zinc-400">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cx(controlClasses, "h-12", className)} {...props} />;
  }
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cx(controlClasses, "min-h-24 resize-none py-3 leading-relaxed", className)} {...props} />;
  }
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={cx(controlClasses, "h-11 cursor-pointer appearance-none pr-10", className)}
          {...props}
        >
          {children}
        </select>
        <span
          aria-hidden
          className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-zinc-400"
        >
          expand_more
        </span>
      </div>
    );
  }
);
