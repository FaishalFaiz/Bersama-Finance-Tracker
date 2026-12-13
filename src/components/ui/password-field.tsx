"use client";

import { useState } from "react";
import type { InputHTMLAttributes } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils/cn";

interface PasswordFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string[] | string;
  hint?: string;
}

export function PasswordField({
  label,
  error,
  hint,
  id,
  name,
  className,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const errorMessage = Array.isArray(error) ? error[0] : error;
  const inputId = id ?? name;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="font-label-lg text-label-lg text-on-surface">
        {label}
      </label>
      <div className="relative">
        <Icon
          name="lock"
          className="text-on-surface-variant pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[20px]"
        />
        <input
          id={inputId}
          name={name}
          type={visible ? "text" : "password"}
          className={cn(
            "border-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-primary-container/10 w-full rounded-xl border py-3 pr-12 pl-11 shadow-sm transition-colors focus:ring-4 focus:outline-none disabled:opacity-60",
            errorMessage && "border-error/60 focus:border-error focus:ring-error/10",
            className,
          )}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? `${inputId}-error` : undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          className="text-on-surface-variant hover:bg-surface-container-low hover:text-primary absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 transition-colors"
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
        >
          <Icon
            name={visible ? "visibility_off" : "visibility"}
            className="text-[20px]"
          />
        </button>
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
