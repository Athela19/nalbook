import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary";
type ButtonSize = "md" | "sm";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-blue-700 font-semibold text-white hover:bg-blue-800",
  secondary:
    "border border-zinc-300 bg-white font-medium text-zinc-700 hover:bg-zinc-100",
};

const sizes: Record<ButtonSize, string> = {
  md: "px-4 py-2.5",
  sm: "px-3 py-2",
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
      className={`rounded-lg text-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`.trim()}
      {...props}
    />
  );
}
