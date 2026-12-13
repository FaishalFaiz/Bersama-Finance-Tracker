import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

interface IconProps {
  name: string;
  className?: string;
  filled?: boolean;
  style?: CSSProperties;
}

/**
 * Material Symbols Outlined icon (the icon set used by the design references).
 * The font is loaded in the root layout.
 */
export function Icon({ name, className, filled = false, style }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("material-symbols-outlined select-none", className)}
      style={
        filled
          ? {
              fontVariationSettings: '"FILL" 1, "wght" 400, "GRAD" 0, "opsz" 24',
              ...style,
            }
          : style
      }
    >
      {name}
    </span>
  );
}
