import type { ButtonHTMLAttributes } from "react";
import { FOCUS } from "./styles";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "md" | "sm" | "xs";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary font-medium text-white hover:bg-primary-hover",
  secondary:
    "border border-zinc-200 bg-white font-medium text-zinc-700 hover:bg-zinc-50",
  ghost: "font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900",
};

const sizes: Record<ButtonSize, string> = {
  md: "px-4 py-2.5",
  sm: "px-3 py-2",
  xs: "h-8 px-2 text-[13px]",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md text-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${FOCUS} ${className}`.trim()}
      {...props}
    />
  );
}
