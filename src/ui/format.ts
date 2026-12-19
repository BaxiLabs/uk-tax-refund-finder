import type { ReliefBreakdown } from '../engine/types';

export function displayGbp(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value);
}

export function kindLabel(kind: ReliefBreakdown['kind']): string {
  switch (kind) {
    case 'relief':
      return 'Relief';
    case 'trap':
      return 'Tax trap';
    case 'allowance':
      return 'Allowance';
    case 'expense':
      return 'Work expense';
  }
}

export function parseGbpInput(raw: string): number | undefined {
  const cleaned = raw.replace(/[£,\s]/g, '');
  if (cleaned === '') {
    return undefined;
  }
  if (!/^\d+(\.\d+)?$/.test(cleaned) && !/^\.\d+$/.test(cleaned)) {
    return undefined;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return Math.round(value * 100) / 100;
}

export function isGovUkUrl(url: string): boolean {
  return /^https:\/\/([a-z0-9-]+\.)*gov\.uk\//i.test(url);
}
