"use client";

import { FOCUS } from "@/components/ui/styles";
import type { TableDensity } from "./types";

const OPTIONS: { value: TableDensity; label: string }[] = [
  { value: "compact", label: "Rapat" },
  { value: "comfortable", label: "Lega" },
];

export function DensityToggle({
  value,
  onChange,
}: {
  value: TableDensity;
  onChange: (value: TableDensity) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Kepadatan baris"
      className="inline-flex items-center rounded-md border border-zinc-200 p-0.5"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-7 rounded px-2 text-xs transition-colors ${FOCUS} ${
            value === option.value
              ? "bg-primary-soft font-medium text-primary"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
