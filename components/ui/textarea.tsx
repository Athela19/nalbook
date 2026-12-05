import type { TextareaHTMLAttributes } from "react";
import { FOCUS } from "./styles";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  hint?: string;
};

export function Textarea({ id, label, hint, className = "", ...props }: TextareaProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-zinc-800">
        {label}
      </label>
      <textarea
        id={id}
        className={`w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 transition focus:outline-none ${FOCUS} ${className}`.trim()}
        {...props}
      />
      {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
    </div>
  );
}
