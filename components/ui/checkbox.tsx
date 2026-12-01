import type { InputHTMLAttributes } from "react";
import { FOCUS } from "./styles";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function Checkbox({ className = "", ...props }: CheckboxProps) {
  return (
    <input
      type="checkbox"
      className={`h-3.5 w-3.5 shrink-0 rounded border-zinc-300 accent-primary ${FOCUS} ${className}`.trim()}
      {...props}
    />
  );
}
