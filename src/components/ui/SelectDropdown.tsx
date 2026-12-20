"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiChevronDown } from "react-icons/fi";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectDropdownProps {
  label: string;
  hideLabel?: boolean;
  requiredMark?: boolean;
  name?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (event: { target: { value: string } }) => void;
  options: SelectOption[];
  placeholder?: string;
}

export function SelectDropdown({
  label,
  hideLabel = false,
  requiredMark = true,
  name,
  required = false,
  value,
  defaultValue,
  onChange,
  options,
  placeholder,
}: SelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const typeBufferRef = useRef("");
  const typeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fieldClass =
    "w-full rounded-md border border-zinc-300 px-3 py-2 font-normal outline-none focus:border-primary";

  const selected = value ?? defaultValue ?? "";
  const selectedIndex = options.findIndex((option) => option.value === selected);

  const computePosition = useCallback((): {
    top: number;
    left: number;
    width: number;
  } | null => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) {
      return null;
    }
    const width = rect.width;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8),
    );
    const estimatedHeight = Math.min(options.length * 37 + 2, 226);
    const below = rect.bottom + 4;
    const top =
      below + estimatedHeight <= window.innerHeight
        ? below
        : Math.max(8, rect.top - estimatedHeight - 4);
    return { top, left, width };
  }, [options.length]);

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
    function onScroll(event: Event) {
      const target = event.target as Node | null;
      if (target && popupRef.current?.contains(target)) {
        return;
      }
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) {
        setIsOpen(false);
        return;
      }
      const next = computePosition();
      if (next) {
        setPosition(next);
      }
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

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const popup = popupRef.current;
    const button = buttonRef.current;
    if (!popup || !button) {
      return;
    }
    const popupRect = popup.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    if (popupRect.bottom > window.innerHeight - 8) {
      setPosition((prev) => ({
        ...prev,
        top: Math.max(8, buttonRect.top - popupRect.height - 4),
      }));
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) {
      return;
    }    popupRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [isOpen, activeIndex]);

  useEffect(() => {
    return () => {
      if (typeTimerRef.current) {
        clearTimeout(typeTimerRef.current);
      }
    };
  }, []);

  function openPopup() {
    const next = computePosition();
    if (next) {
      setPosition(next);
    }
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsOpen(true);
  }

  function handleSelect(optionValue: string) {
    setIsOpen(false);
    onChange?.({ target: { value: optionValue } });
  }

  function findTypeaheadMatch(buffer: string): number {
    const needle = buffer.toLowerCase();
    const start = buffer.length > 1 ? 0 : selectedIndex + 1;
    for (let offset = 0; offset < options.length; offset += 1) {
      const index = (start + offset) % options.length;
      if (options[index].label.toLowerCase().startsWith(needle)) {
        return index;
      }
    }
    return -1;
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) {
        const base = selectedIndex >= 0 ? selectedIndex : 0;
        const nextIndex =
          (base + direction + options.length) % options.length;
        if (options[nextIndex]) {
          onChange?.({ target: { value: options[nextIndex].value } });
        }
      } else {
        const base = activeIndex >= 0 ? activeIndex : selectedIndex;
        setActiveIndex(
          (base + direction + options.length) % options.length,
        );
      }
      return;
    }

    if (event.key === "Enter" && isOpen) {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) {
        handleSelect(option.value);
      }
      return;
    }

    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      return;
    }

    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      typeBufferRef.current += event.key;
      if (typeTimerRef.current) {
        clearTimeout(typeTimerRef.current);
      }
      typeTimerRef.current = setTimeout(() => {
        typeBufferRef.current = "";
      }, 700);
      const match = findTypeaheadMatch(typeBufferRef.current);
      if (match >= 0) {
        if (isOpen) {
          setActiveIndex(match);
        } else {
          onChange?.({ target: { value: options[match].value } });
        }
      }
    }
  }

  return (
    <label className="flex flex-col gap-2 text-sm font-medium">
      <span className={hideLabel ? "sr-only" : undefined}>
        {label}
        {required && requiredMark && (
          <span className="text-tertiary"> *</span>
        )}
      </span>

      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => (isOpen ? setIsOpen(false) : openPopup())}
          onKeyDown={handleKeyDown}
          className={`${fieldClass} flex items-center justify-between gap-2`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <span className="truncate">
            {options.find((option) => option.value === selected)?.label ??
              placeholder ??
              "Pilih…"}
          </span>

          <FiChevronDown
            size={16}
            className={`shrink-0 text-zinc-500 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isOpen
          ? createPortal(
              <div
                ref={popupRef}
                style={{
                  position: "fixed",
                  top: position.top,
                  left: position.left,
                  width: position.width,
                  zIndex: 60,
                }}
                className="overflow-hidden rounded-md border border-zinc-200 bg-inverse shadow-lg"
              >
                <div className="max-h-56 overflow-y-auto" role="listbox">
                  {options.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-zinc-500">
                      Tidak ada hasil
                    </p>
                  ) : (
                    options.map((option, index) => {
                      const isSelected = selected === option.value;
                      const isActive = index === activeIndex;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          data-index={index}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => handleSelect(option.value)}
                          className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${
                            isActive
                              ? "bg-primary/10 text-primary"
                              : "hover:bg-zinc-50"
                          } ${isSelected ? "font-medium" : ""}`}
                        >
                          {option.label}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>,
              document.body,
            )
          : null}

        <input type="hidden" name={name} value={selected} readOnly />
      </div>
    </label>
  );
}
