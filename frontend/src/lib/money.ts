const indianNumber = new Intl.NumberFormat("en-IN");

export function parsePaise(value: string): number | null {
  const digits = value.trim();
  if (!/^\d+$/.test(digits)) return null;
  const paise = Number(digits);
  return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
}

export function formatPaise(paise: number) {
  return indianNumber.format(paise) + (paise === 1 ? " paisa" : " paise");
}
