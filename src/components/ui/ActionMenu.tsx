"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiMoreVertical } from "react-icons/fi";

interface ActionMenuItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export default function ActionMenu({ items }: { items: ActionMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-label="Aksi"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="cursor-pointer rounded-full p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-primary"
      >
        <FiMoreVertical size={18} />
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 min-w-40 rounded-md border border-zinc-200 bg-inverse shadow-lg">
          {items.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block px-3 py-2 text-sm hover:bg-zinc-50"
              >
                {item.label}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className="block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-zinc-50"
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}
