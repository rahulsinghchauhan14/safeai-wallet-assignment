export const MAX_BALANCE_PAISE = Number.MAX_SAFE_INTEGER;

export function balanceToPaise(balance: bigint): number {
  if (balance < 0n || balance > BigInt(MAX_BALANCE_PAISE)) {
    throw new RangeError("Balance is outside the supported paise range.");
  }

  return Number(balance);
}
