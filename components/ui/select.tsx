import type { SelectHTMLAttributes } from "react";
import { FOCUS } from "./styles";

type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
};

export function Select({
  id,
  label,
  options,
  placeholder,
  hint,
  className = "",
  ...props
}: SelectProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-zinc-800">
        {label}
      </label>
      <select
        id={id}
        className={`w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 transition focus:outline-none ${FOCUS} ${className}`.trim()}
        {...props}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
    </div>
  );
}
