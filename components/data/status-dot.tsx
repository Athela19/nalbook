export type StatusTone = "active" | "inactive" | "warning" | "primary";

const tones: Record<StatusTone, string> = {
  active: "bg-emerald-600",
  inactive: "bg-zinc-400",
  warning: "bg-amber-500",
  primary: "bg-primary",
};

export function StatusDot({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-zinc-700">
      <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${tones[tone]}`} />
      {label}
    </span>
  );
}
