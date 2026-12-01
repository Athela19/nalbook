import "server-only";

export type DiffChange = {
  old: unknown;
  new: unknown;
};

export function diffChanges(
  old: Record<string, unknown>,
  baru: Record<string, unknown>,
  maskFields: string[] = [],
): Record<string, DiffChange> {
  const keys = new Set([...Object.keys(old), ...Object.keys(baru)]);
  const changes: Record<string, DiffChange> = {};

  for (const key of keys) {
    const oldVal = old[key];
    const newVal = baru[key];

    if (oldVal !== newVal) {
      const isMasked = maskFields.includes(key);
      changes[key] = {
        old: isMasked ? "***MASKED***" : JSON.stringify(oldVal ?? null),
        new: isMasked ? "***MASKED***" : JSON.stringify(newVal ?? null),
      };
    }
  }

  return changes;
}

export function maskTaxId(value?: string | null): string {
  if (!value) return "";
  const cleaned = value.replace(/[^0-9]/g, "");
  if (cleaned.length <= 4) return "***";
  return `***.***.*** - ${cleaned.slice(-4)}`;
}
