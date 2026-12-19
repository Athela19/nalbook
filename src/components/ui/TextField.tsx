import type { ChangeEvent, ReactNode } from "react";
import { FiChevronDown } from "react-icons/fi";

function RequiredMark() {
  return <span className="text-tertiary"> *</span>;
}

const fieldClass =
  "w-full rounded-md border border-zinc-300 px-3 py-2 font-normal outline-none focus:border-primary";

interface TextFieldProps {
  label: string;
  hideLabel?: boolean;
  requiredMark?: boolean;
  name?: string;
  type?: string;
  value?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  maxLength?: number;
}

export function TextField({
  label,
  hideLabel = false,
  requiredMark = true,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  autoComplete,
  maxLength,
}: TextFieldProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span className={hideLabel ? "sr-only" : undefined}>
        {label}
        {required && requiredMark ? <RequiredMark /> : null}
      </span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        maxLength={maxLength}
        className={fieldClass}
      />
    </label>
  );
}

interface SelectFieldProps {
  label: string;
  hideLabel?: boolean;
  requiredMark?: boolean;
  name?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  children: ReactNode;
}

export function SelectField({
  label,
  hideLabel = false,
  requiredMark = true,
  name,
  required = false,
  value,
  defaultValue,
  onChange,
  className,
  children,
}: SelectFieldProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span className={hideLabel ? "sr-only" : undefined}>
        {label}
        {required && requiredMark ? <RequiredMark /> : null}
      </span>
      <span className="relative block">
        <select
          name={name}
          required={required}
          value={value}
          defaultValue={defaultValue}
          onChange={onChange}
          className={`${fieldClass} appearance-none pr-10 ${className ?? ""}`}
        >
          {children}
        </select>
        <FiChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500"
        />
      </span>
    </label>
  );
}

interface TextAreaFieldProps {
  label: string;
  name?: string;
  value?: string;
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  required?: boolean;
  requiredMark?: boolean;
  rows?: number;
  maxLength?: number;
}

export function TextAreaField({
  label,
  name,
  value,
  onChange,
  required = false,
  requiredMark = true,
  rows = 2,
  maxLength,
}: TextAreaFieldProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span>
        {label}
        {required && requiredMark ? <RequiredMark /> : null}
      </span>
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        rows={rows}
        maxLength={maxLength}
        className={fieldClass}
      />
    </label>
  );
}
