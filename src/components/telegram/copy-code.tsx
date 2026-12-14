"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";

export function CopyCode({ code }: { code: string }) {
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
      className="text-on-surface-variant hover:bg-surface-container-low flex h-9 items-center gap-1.5 rounded-lg border border-outline-variant/40 px-2.5 transition-colors"
      title="Salin kode"
      aria-label="Salin kode tautan"
    >
      <Icon name={copied ? "check" : "content_copy"} className="text-[18px]" />
      <span className="font-caption text-caption">
        {copied ? "Tersalin" : "Salin"}
      </span>
    </button>
  );
}
