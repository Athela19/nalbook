export function isValidNpwp(value: string): boolean {
  if (!/^[\d.\-\/\s]+$/.test(value)) return false;

  const digits = value.replace(/\D/g, "");
  return digits.length === 15 || digits.length === 16;
}
