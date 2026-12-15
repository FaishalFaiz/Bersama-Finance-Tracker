"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils/cn";

interface CopyCodeProps {
  code: string;
  /** Button label when idle. */
  label?: string;
  className?: string;
}

export function CopyCode({ code, label = "Salin", className }: CopyCodeProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "text-on-surface-variant hover:bg-surface-container-low inline-flex h-9 items-center gap-1.5 rounded-lg border border-outline-variant/40 px-2.5 transition-colors",
        className,
      )}
      title="Salin kode"
      aria-label="Salin kode tautan"
    >
      <Icon name={copied ? "check" : "content_copy"} className="text-[18px]" />
      <span className="font-label-md text-label-md">
        {copied ? "Tersalin" : label}
      </span>
    </button>
  );
}
