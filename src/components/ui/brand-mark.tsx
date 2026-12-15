import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

type BrandMarkTone = "brand" | "inverted";

interface BrandMarkProps {
  className?: string;
  /** `brand` = warna asli logo; `inverted` = tile putih dengan batang hijau (untuk latar gelap). */
  tone?: BrandMarkTone;
  style?: CSSProperties;
}

/**
 * Logo Bersama sebagai SVG inline (sumber: `public/logo-bersama.svg`).
 *
 * Sengaja di-inline supaya tidak bergantung pada `<use href="...file.svg#id">`
 * yang tidak didukung semua browser. File di `public/` tetap dipakai untuk favicon.
 */
export function BrandMark({ className, tone = "brand", style }: BrandMarkProps) {
  const tile = "var(--color-on-primary)";
  const bars = "var(--color-primary-container)";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 315 315"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn("block shrink-0", className)}
      style={style}
    >
      {tone === "brand" ? (
        <>
          <rect width="266.25" height="266.25" rx="67.5" fill="var(--color-brand-mint)" />
          <rect
            x="48.75"
            y="48.75"
            width="266.25"
            height="266.25"
            rx="67.5"
            fill="var(--color-primary-container)"
          />
          <g fill={tile}>
            <rect x="102" y="203.25" width="43.5" height="72.75" rx="12" />
            <rect x="159.75" y="150" width="43.5" height="126" rx="12" />
            <rect x="218.25" y="102" width="43.5" height="174" rx="12" />
          </g>
        </>
      ) : (
        <>
          <rect
            x="48.75"
            y="48.75"
            width="266.25"
            height="266.25"
            rx="67.5"
            fill={tile}
          />
          <g fill={bars}>
            <rect x="102" y="203.25" width="43.5" height="72.75" rx="12" />
            <rect x="159.75" y="150" width="43.5" height="126" rx="12" />
            <rect x="218.25" y="102" width="43.5" height="174" rx="12" />
          </g>
        </>
      )}
    </svg>
  );
}
