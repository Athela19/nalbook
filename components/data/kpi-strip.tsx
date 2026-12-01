"use client";

import { formatNumber } from "@/lib/format";
import { FOCUS } from "@/components/ui/styles";

export type KpiItem<Id extends string> = {
  id: Id;
  label: string;
  value: number;
};

export function KpiStrip<Id extends string>({
  items,
  activeId,
  onSelect,
  ariaLabel,
}: {
  items: KpiItem<Id>[];
  activeId: Id | null;
  onSelect: (id: Id) => void;
  ariaLabel: string;
}) {
  return (
    <section
      aria-label={ariaLabel}
      className="grid grid-cols-2 gap-px border-b border-zinc-200 bg-zinc-200 md:grid-cols-4"
    >
      {items.map((item) => {
        const isActive = activeId === item.id;

        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(item.id)}
            className={`relative flex h-16 flex-col justify-center bg-white px-6 text-left transition-colors hover:bg-zinc-50 ${
              isActive
                ? "bg-primary-soft after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                : ""
            } ${FOCUS}`}
          >
            <span className="text-xs leading-4 text-zinc-500">{item.label}</span>
            <span className="mt-1 text-2xl font-semibold leading-none tracking-tight text-zinc-900 tabular-nums">
              {formatNumber(item.value)}
            </span>
          </button>
        );
      })}
    </section>
  );
}
