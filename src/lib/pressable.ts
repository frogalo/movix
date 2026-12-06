import type { KeyboardEvent } from "react";

/**
 * Props that make a non-button element (card, row, poster) behave like a button
 * for keyboard and assistive tech: focusable, announced as a button, activated
 * with Enter or Space. Prefer a real <button>/<Link> when the markup allows it.
 */
export function pressable(onActivate: () => void, label?: string) {
  return {
    role: "button" as const,
    tabIndex: 0,
    ...(label ? { "aria-label": label } : {}),
    onClick: onActivate,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onActivate();
      }
    },
  };
}
