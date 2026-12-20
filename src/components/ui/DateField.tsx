"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCalendar, FiChevronLeft, FiChevronRight } from "react-icons/fi";

interface DateFieldProps {
  label: string;
  hideLabel?: boolean;
  requiredMark?: boolean;
  name?: string;
  required?: boolean;
  value?: string;
  onChange?: (event: { target: { value: string } }) => void;
  placeholder?: string;
}

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const POPUP_WIDTH = 256;
const POPUP_HEIGHT = 300;

function parseValue(value: string | undefined): { y: number; m: number } {
  const parts = value?.split("-").map(Number) ?? [];
  const now = new Date();
  return {
    y: parts[0] || now.getFullYear(),
    m: parts[1] ? parts[1] - 1 : now.getMonth(),
  };
}

function formatDisplay(value: string | undefined): string {
  if (!value) {
    return "";
  }
  const [y, m, d] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

export function DateField({
  label,
  hideLabel = false,
  requiredMark = true,
  name,
  required = false,
  value,
  onChange,
  placeholder = "Pilih tanggal",
}: DateFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const initial = parseValue(value);
  const [cursor, setCursor] = useState(
    () => new Date(initial.y, initial.m, 1),
  );
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const computePosition = useCallback((): {
    top: number;
    left: number;
  } | null => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) {
      return null;
    }
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - POPUP_WIDTH - 8),
    );
    const below = rect.bottom + 4;
    const top =
      below + POPUP_HEIGHT <= window.innerHeight
        ? below
        : Math.max(8, rect.top - POPUP_HEIGHT - 4);
    return { top, left };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        popupRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    }
    function onScroll() {
      setIsOpen(false);
    }
    function onResize() {
      const next = computePosition();
      if (next) {
        setPosition(next);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [isOpen, computePosition]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(cursor);

  function pad(value: number): string {
    return String(value).padStart(2, "0");
  }

  function pick(day: number) {
    onChange?.({
      target: { value: `${year}-${pad(month + 1)}-${pad(day)}` },
    });
    setIsOpen(false);
  }

  function toggle() {
    if (!isOpen) {
      const parsed = parseValue(value);
      setCursor(new Date(parsed.y, parsed.m, 1));
      const next = computePosition();
      if (next) {
        setPosition(next);
      }
    }
    setIsOpen((prev) => !prev);
  }

  const fieldClass =
    "w-full rounded-md border border-zinc-300 px-3 py-2 font-normal outline-none focus:border-primary";

  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span className={hideLabel ? "sr-only" : undefined}>
        {label}
        {required && requiredMark ? <span className="text-tertiary"> *</span> : null}
      </span>
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          className={`${fieldClass} flex items-center justify-between gap-2 text-left`}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
        >
          <span className={value ? undefined : "text-zinc-400"}>
            {formatDisplay(value) || placeholder}
          </span>
          <FiCalendar size={16} className="shrink-0 text-zinc-500" />
        </button>
        {isOpen
          ? createPortal(
              <div
                ref={popupRef}
                style={{
                  position: "fixed",
                  top: position.top,
                  left: position.left,
                  width: POPUP_WIDTH,
                  zIndex: 60,
                }}
                className="overflow-hidden rounded-md border border-zinc-200 bg-inverse p-3 shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Bulan sebelumnya"
                    onClick={() => setCursor(new Date(year, month - 1, 1))}
                    className="cursor-pointer rounded-full p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-primary"
                  >
                    <FiChevronLeft size={16} />
                  </button>
                  <span className="text-sm font-medium">{monthLabel}</span>
                  <button
                    type="button"
                    aria-label="Bulan berikutnya"
                    onClick={() => setCursor(new Date(year, month + 1, 1))}
                    className="cursor-pointer rounded-full p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-primary"
                  >
                    <FiChevronRight size={16} />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-7 text-center text-xs text-zinc-500">
                  {WEEKDAYS.map((day) => (
                    <span key={day} className="py-1">
                      {day}
                    </span>
                  ))}
                  {Array.from({ length: firstWeekday }).map((_, index) => (
                    <span key={`blank-${index}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, index) => {
                    const day = index + 1;
                    const selected =
                      value === `${year}-${pad(month + 1)}-${pad(day)}`;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => pick(day)}
                        className={`h-8 w-8 cursor-pointer justify-self-center rounded-full text-sm hover:bg-primary/10 ${selected ? "bg-primary font-medium text-inverse hover:bg-primary" : ""}`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>,
              document.body,
            )
          : null}
        <input type="hidden" name={name} value={value ?? ""} readOnly />
      </div>
    </label>
  );
}
