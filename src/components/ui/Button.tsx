import type { ReactNode } from "react";

type Variant = "primary" | "secondary";
type Size = "md" | "icon";

interface ButtonProps {
  type?: "button" | "submit";
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
  children?: ReactNode;
}

const variantClass: Record<Variant, string> = {
  primary: "bg-primary text-inverse",
  secondary: "bg-primary/10 text-primary hover:bg-primary/20",
};

export default function Button({
  type = "button",
  variant = "primary",
  size = "md",
  loading = false,
  block = false,
  disabled = false,
  onClick,
  className = "",
  ariaLabel,
  children,
}: ButtonProps) {
  const spinnerClass =
    variant === "primary"
      ? "border-inverse/30 border-t-inverse"
      : "border-primary/30 border-t-primary";

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      aria-label={ariaLabel ?? (loading ? "Memproses" : undefined)}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-300 ${variantClass[variant]} ${loading ? "h-10 w-10 shrink-0 cursor-wait self-center rounded-full px-0" : `${size === "icon" ? "h-8 w-8 px-0 text-sm" : "h-10 px-4"} rounded-md ${block ? "w-full" : ""}`} ${!loading && (disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer")} ${className}`}
    >
      {loading ? (
        <span
          className={`h-5 w-5 animate-spin rounded-full border-2 ${spinnerClass}`}
        />
      ) : (
        children
      )}
    </button>
  );
}
