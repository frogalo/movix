import { cx } from "./cx";

/** Material Symbols Outlined glyph. Decorative by default (aria-hidden). */
export function Icon({
  name,
  size = 20,
  filled = false,
  className,
  style,
}: {
  name: string;
  size?: number;
  filled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className={cx("material-symbols-outlined shrink-0 leading-none", className)}
      style={{
        fontSize: size,
        width: size,
        height: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'opsz' ${Math.min(48, Math.max(20, size))}`,
        ...style,
      }}
    >
      {name}
    </span>
  );
}
