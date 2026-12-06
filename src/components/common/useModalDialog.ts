"use client";

import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

let openCount = 0;

/**
 * Shared dialog behaviour for every full-screen modal:
 * Escape to close, focus moved into the dialog and trapped there,
 * focus restored on close, and background scroll locked.
 *
 * Attach the returned ref to the dialog panel and spread `dialogProps` on it.
 */
export function useModalDialog<T extends HTMLElement = HTMLDivElement>(
  isOpen: boolean,
  onClose: () => void,
  options: { labelledBy?: string } = {}
) {
  const ref = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    openCount += 1;
    document.body.style.overflow = "hidden";

    // Focus the panel once it has mounted (after the enter animation starts).
    const focusTimer = window.setTimeout(() => {
      const node = ref.current;
      if (!node || node.contains(document.activeElement)) return;
      node.focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      const node = ref.current;
      if (!node) return;
      // Only the top-most dialog reacts (nested modals stack later in the DOM).
      const dialogs = document.querySelectorAll('[aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== node) return;

      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      if (focusable.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === node)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      openCount = Math.max(0, openCount - 1);
      if (openCount === 0) document.body.style.overflow = "";
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  return {
    ref,
    dialogProps: {
      role: "dialog" as const,
      "aria-modal": true as const,
      tabIndex: -1,
      ...(options.labelledBy ? { "aria-labelledby": options.labelledBy } : {}),
    },
  };
}
