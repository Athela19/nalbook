import type { ChangeEvent } from "react";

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
