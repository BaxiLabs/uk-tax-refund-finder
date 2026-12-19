/** Round to the nearest penny. */
export function gbp(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampMin(value: number, min = 0): number {
  return value < min ? min : value;
}

export function nonNegative(value: number | undefined): number {
  if (value === undefined || Number.isNaN(value)) {
    return 0;
  }
  return value < 0 ? 0 : value;
}

export function formatGbp(value: number): string {
  return `£${gbp(value).toFixed(2)}`;
}

export function formatRate(rate: number): string {
  return `${gbp(rate * 100).toFixed(rate * 100 % 1 === 0 ? 0 : 1)}%`;
}
