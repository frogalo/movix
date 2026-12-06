"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { cx } from "@/components/ui";

const LETTERS = ["m", "o", "v", "i", "x"];
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/**
 * The movix wordmark, identical in every nav surface. The "m" is slanted to match the
 * app icon. Letters rise in once on mount; with `loop`, the "m" gives a small lean
 * every few seconds (skipped for reduced motion).
 */
export function Wordmark({ href, className, loop = false }: { href: string; className?: string; loop?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <Link
      href={href}
      aria-label="movix home"
      className={cx(
        "inline-flex items-baseline font-display font-bold tracking-[-0.05em] text-primary-container transition-opacity hover:opacity-80",
        className
      )}
    >
      {LETTERS.map((letter, i) => (
        <motion.span
          key={letter}
          aria-hidden
          className="inline-block"
          initial={reduce ? false : { opacity: 0, y: "0.35em" }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08 + i * 0.06, ease: EASE_OUT_EXPO }}
        >
          {i === 0 ? (
            <motion.span
              className="inline-block origin-bottom pr-[0.04em]"
              initial={{ skewX: -14 }}
              animate={loop && !reduce ? { skewX: [-14, -24, -10, -14] } : { skewX: -14 }}
              transition={
                loop && !reduce
                  ? { duration: 1.1, times: [0, 0.35, 0.7, 1], ease: "easeInOut", repeat: Infinity, repeatDelay: 6, delay: 1.4 }
                  : { duration: 0 }
              }
            >
              {letter}
            </motion.span>
          ) : (
            letter
          )}
        </motion.span>
      ))}
    </Link>
  );
}
