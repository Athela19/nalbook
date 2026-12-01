"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { MENU, MENU_ITEM } from "@/components/ui/styles";

export type RowAction = {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  hidden?: boolean;
};

export function RowActions({ label, actions }: { label: string; actions: RowAction[] }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const visible = actions.filter((action) => !action.hidden);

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

  if (visible.length === 0) return null;

  return (
    <div ref={containerRef} className="relative">
      <IconButton
        icon={MoreHorizontal}
        label={label}
        variant="ghost"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      />

      {open ? (
        <div role="menu" className={`absolute right-0 z-40 mt-1 w-36 ${MENU}`}>
          {visible.map((action) => (
            <button
              key={action.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                action.onSelect();
              }}
              className={`${MENU_ITEM} ${action.danger ? "text-red-700 hover:bg-red-50" : ""}`}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
