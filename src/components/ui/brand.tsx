import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { cn } from "@/lib/utils/cn";

interface BrandProps {
  href?: string;
  className?: string;
  compact?: boolean;
  inverted?: boolean;
  /** Ukuran logo dalam px (wordmark mengikuti). */
  size?: number;
}

export function Brand({
  href = "/",
  className,
  compact = false,
  inverted = false,
  size = 42,
}: BrandProps) {
  return (
    <Link
      href={href}
      aria-label={compact ? "Bersama" : undefined}
      className={cn("group flex items-center gap-2.5", className)}
    >
      <BrandMark
        tone={inverted ? "inverted" : "brand"}
        className="transition-transform duration-200 group-hover:scale-105"
        style={{ width: size, height: size }}
      />
      {!compact && (
        <span
          className={cn(
            "font-headline-sm text-headline-sm font-extrabold tracking-tight",
            inverted ? "text-on-primary" : "text-primary",
          )}
        >
          Bersama
        </span>
      )}
    </Link>
  );
}
