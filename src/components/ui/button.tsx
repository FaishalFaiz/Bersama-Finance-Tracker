import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  pending?: boolean;
  variant?: "primary" | "secondary" | "ghost";
  size?: "md" | "lg";
  icon?: string;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-label-lg text-label-lg font-semibold transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<string, string> = {
  primary:
    "bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary ambient-shadow",
  secondary:
    "bg-surface-container-lowest border border-outline-variant/60 text-on-surface hover:bg-surface-container-low shadow-sm",
  ghost: "text-on-surface-variant hover:bg-surface-container-low hover:text-primary",
};

const sizes: Record<string, string> = {
  md: "px-5 py-2.5",
  lg: "px-7 py-3.5",
};

export function Button({
  children,
  pending = false,
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], className);

  return (
    <button type="button" disabled={pending} className={classes} {...props}>
      {pending ? (
        <>
          <span className="border-on-primary/40 border-t-on-primary h-4 w-4 animate-spin rounded-full border-2" />
          <span>Memproses…</span>
        </>
      ) : (
        <>
          <span>{children}</span>
        </>
      )}
    </button>
  );
}