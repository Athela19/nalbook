"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { FOCUS } from "./styles";

export function CopyButton({
  value,
  label = "Salin",
  revealOnHover = false,
  className = "",
}: {
  value: string;
  label?: string;
  revealOnHover?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        void copy();
      }}
      aria-label={label}
      title={copied ? "Tersalin" : label}
      className={`inline-flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-200 hover:text-zinc-900 ${FOCUS} ${
        revealOnHover && !copied
          ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100"
          : ""
      } ${className}`.trim()}
    >
      {copied ? (
        <Check className="h-3 w-3 text-emerald-700" strokeWidth={2} />
      ) : (
        <Copy className="h-3 w-3" strokeWidth={1.75} />
      )}
    </button>
  );
}
