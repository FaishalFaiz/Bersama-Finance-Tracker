import type { InputHTMLAttributes, ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils/cn";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string[] | string;
  icon?: string;
  hint?: ReactNode;
}

export function Field({ label, error, icon, hint, id, className, ...props }: FieldProps) {
  const errorMessage = Array.isArray(error) ? error[0] : error;
  const inputId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="font-label-lg text-label-lg text-on-surface">
        {label}
      </label>
      <div className="relative">
        {icon && (
          <Icon
            name={icon}
            className="text-on-surface-variant pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[20px]"
          />
        )}
        <input
          id={inputId}
          className={cn(
            "border-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-primary-container/10 w-full rounded-xl border px-4 py-3 shadow-sm transition-colors focus:ring-4 focus:outline-none disabled:opacity-60",
            icon && "pl-11",
            errorMessage && "border-error/60 focus:border-error focus:ring-error/10",
            className,
          )}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? `${inputId}-error` : undefined}
          {...props}
        />
      </div>
      {errorMessage ? (
        <p id={`${inputId}-error`} className="font-caption text-caption text-error">
          {errorMessage}
        </p>
      ) : (
        hint && (
          <p className="font-caption text-caption text-on-surface-variant">{hint}</p>
        )
      )}
    </div>
  );
}
