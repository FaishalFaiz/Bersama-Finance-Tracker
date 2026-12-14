import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface BrandProps {
  href?: string;
  className?: string;
  compact?: boolean;
  inverted?: boolean;
}

export function Brand({
  href = "/",
  className,
  compact = false,
  inverted = false,
}: BrandProps) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={42}
        height={42}
        viewBox="0 0 315 315"
        fill={inverted ? "currentColor" : "#10b981"}
        className="group-hover:scale-105 transition-transform duration-200"
      >
        <use href="/logo-bersama.svg#561ad5a4da" />
      </svg>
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