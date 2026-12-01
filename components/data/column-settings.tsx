"use client";

import { useEffect, useRef, useState } from "react";
import { Columns3 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { IconButton } from "@/components/ui/icon-button";
import { MENU } from "@/components/ui/styles";

export type ColumnSetting = {
  key: string;
  label: string;
};

export function ColumnSettings({
  columns,
  hidden,
  onChange,
}: {
  columns: ColumnSetting[];
  hidden: string[];
  onChange: (hidden: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle(key: string) {
    onChange(hidden.includes(key) ? hidden.filter((item) => item !== key) : [...hidden, key]);
  }

  return (
    <div ref={containerRef} className="relative">
      <IconButton
        icon={Columns3}
        label="Atur kolom yang tampil"
        title="Atur kolom"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      />

      {open ? (
        <div
          role="group"
          aria-label="Kolom yang tampil"
          className={`absolute right-0 z-40 mt-1 w-56 p-1 ${MENU}`}
        >
          <p className="px-2 py-1 text-xs font-medium text-zinc-500">Kolom tampil</p>
          {columns.map((column) => (
            <label
              key={column.key}
              className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-[13px] text-zinc-700 hover:bg-zinc-50"
            >
              <Checkbox
                checked={!hidden.includes(column.key)}
                onChange={() => toggle(column.key)}
              />
              {column.label}
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
