import Link from "next/link";
import { Icon } from "@/components/ui/icon";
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
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105",
          inverted
            ? "bg-surface-container-lowest/15 text-on-primary"
            : "bg-primary-container text-on-primary",
        )}
      >
        <Icon name="chat_bubble" filled className="text-[20px]" />
      </span>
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
