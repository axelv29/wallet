export function computeSplitRemainder(
  totalMinor: number,
  otherAmountsMinor: number[]
): number {
  const assigned = otherAmountsMinor.reduce((sum, amount) => sum + amount, 0);
  return totalMinor - assigned;
}

export function distributeSplitAmounts(
  totalMinor: number,
  totalRows: number
): number[] {
  if (totalRows <= 0) return [];
  if (totalRows === 1) return [totalMinor];
  const editableCount = totalRows - 1;
  const per = Math.floor(totalMinor / totalRows);
  const amounts = Array.from({ length: editableCount }, () => per);
  amounts.push(totalMinor - per * editableCount);
  return amounts;
}

export function splitRemainderError(remainderMinor: number): string | null {
  if (remainderMinor < 0) return "El monto del resto no puede ser negativo.";
  return null;
}

export function formatSplitInput(amountMinor: number): string {
  return (amountMinor / 100).toString().replace(".", ",");
}
