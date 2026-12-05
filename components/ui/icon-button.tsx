import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { FOCUS } from "./styles";

const variants = {
  outline:
    "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
  ghost: "text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900",
  danger: "text-red-600 hover:bg-red-50",
  success: "text-emerald-700 hover:bg-emerald-50",
} as const;

const sizes = {
  md: "h-8 w-8",
  sm: "h-6 w-6",
} as const;

const iconSizes = {
  md: "h-4 w-4",
  sm: "h-3.5 w-3.5",
} as const;

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  title?: string;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  iconClassName?: string;
};

export function IconButton({
  icon: Icon,
  label,
  title,
  variant = "outline",
  size = "md",
  iconClassName = "",
  className = "",
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={title ?? label}
      className={`inline-flex shrink-0 items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${sizes[size]} ${FOCUS} ${className}`.trim()}
      {...props}
    >
      <Icon aria-hidden className={`${iconSizes[size]} ${iconClassName}`.trim()} strokeWidth={1.75} />
    </button>
  );
}
