
"use client";

import { useEffect, useRef, useState } from "react";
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
  const [openUpward, setOpenUpward] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const fieldClass =
    "w-full rounded-md border border-zinc-300 px-3 py-2 font-normal outline-none focus:border-primary";

  const selected = value ?? defaultValue ?? "";

  useEffect(() => {
    if (!isOpen) return;

    function updatePosition() {
      if (!buttonRef.current) return;

      const rect = buttonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      setOpenUpward(spaceBelow < 240 && spaceAbove > spaceBelow);
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        !buttonRef.current?.contains(event.target as Node) &&
        !dropdownRef.current?.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    updatePosition();

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  function handleSelect(optionValue: string) {
    setIsOpen(false);
    onChange?.({ target: { value: optionValue } });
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
          onClick={() => setIsOpen((prev) => !prev)}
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

        {isOpen && (
          <div
            ref={dropdownRef}
            className={`absolute left-0 right-0 z-30 max-h-56 overflow-y-auto rounded-md border border-zinc-200 bg-inverse shadow-lg ${
              openUpward ? "bottom-full mb-1" : "top-full mt-1"
            }`}
            role="listbox"
          >
            {options.map((option) => {
              const isSelected = selected === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${
                    isSelected
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-zinc-50"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}

        <input
          type="hidden"
          name={name}
          value={selected}
          readOnly
        />
      </div>
    </label>
  );
}
