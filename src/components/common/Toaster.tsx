"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ToastDetail } from "@/lib/toast";

type Item = ToastDetail & { id: number };

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let nextId = 0;
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      const id = ++nextId;
      setItems((prev) => [...prev.slice(-2), { ...detail, id }]);
      window.setTimeout(
        () => setItems((prev) => prev.filter((t) => t.id !== id)),
        detail.action ? 6000 : 4500
      );
    };
    window.addEventListener("movix-toast", onToast);
    return () => window.removeEventListener("movix-toast", onToast);
  }, []);

  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[2000] flex flex-col items-center gap-2 px-4 md:bottom-8"
    >
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-medium shadow-[0_12px_32px_-8px_rgba(0,0,0,0.6)] backdrop-blur-xl ${
              t.tone === "error"
                ? "border-error/30 bg-error-container/80 text-on-error-container"
                : "border-white/10 bg-surface-container-high/90 text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden>
              {t.tone === "error" ? "error" : "check_circle"}
            </span>
            <span>{t.message}</span>
            {t.action ? (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  setItems((prev) => prev.filter((x) => x.id !== t.id));
                }}
                className="-my-1 -mr-2 ml-1 rounded-full px-3 py-1 font-semibold text-primary-container hover:bg-white/10"
              >
                {t.action.label}
              </button>
            ) : null}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
