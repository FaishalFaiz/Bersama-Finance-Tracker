import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({
  className,
  label,
  error,
  ...props
}: InputProps) {
  return (
    <div className="space-y-1">
      {label && (
        <label
          className="font-label-md text-label-md text-on-surface-variant block mb-1"
        >
          {label}
        </label>
      )}
      <input
        {...props}
        className={cn(
          "bg-surface-container-lowest border border-outline-variant/60 text-on-surface rounded-lg px-4 py-2.5 text-label-md text-label-md font-label-md placeholder:text-on-surface-variant/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors disabled:bg-surface-container-low disabled:cursor-not-allowed",
          error && "border-error text-on-error-container",
          className,
        )}
      />
      {error && (
        <p className="font-caption text-caption text-error">
          {error}
        </p>
      )}
    </div>
  );
}