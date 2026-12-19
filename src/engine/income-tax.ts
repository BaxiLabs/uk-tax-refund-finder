import {
  PERSONAL_ALLOWANCE,
  RUK_INCOME_TAX_2026_27,
  SCOTLAND_INCOME_TAX_2026_27,
  type Nation,
} from '../data/rates-2026-27';
import { gbp, clampMin } from './money';
import type { IncomeTaxComputation } from './types';

export function personalAllowanceFromAni(adjustedNetIncome: number): number {
  const ani = clampMin(adjustedNetIncome);
  if (ani <= PERSONAL_ALLOWANCE.taperStartsAbove) {
    return PERSONAL_ALLOWANCE.amount;
  }
  const excess = ani - PERSONAL_ALLOWANCE.taperStartsAbove;
  const reduction = Math.floor(excess / PERSONAL_ALLOWANCE.taperRate.income);
  return gbp(clampMin(PERSONAL_ALLOWANCE.amount - reduction));
}

function takeSlice(
  remaining: number,
  width: number,
): { used: number; remaining: number } {
  const used = Math.min(remaining, width);
  return { used, remaining: remaining - used };
}

export function calculateIncomeTax(params: {
  totalIncomeGbp: number;
  personalAllowanceGbp: number;
  nation: Nation;
}): IncomeTaxComputation {
  const totalIncomeGbp = clampMin(params.totalIncomeGbp);
  const personalAllowanceGbp = clampMin(params.personalAllowanceGbp);
  const taxableIncomeGbp = gbp(clampMin(totalIncomeGbp - personalAllowanceGbp));

  if (params.nation === 'scotland') {
    return scotlandTax(totalIncomeGbp, personalAllowanceGbp, taxableIncomeGbp);
  }
  return rukTax(totalIncomeGbp, personalAllowanceGbp, taxableIncomeGbp);
}

function rukTax(
  totalIncomeGbp: number,
  personalAllowanceGbp: number,
  taxableIncomeGbp: number,
): IncomeTaxComputation {
  const additionalSlice = clampMin(
    totalIncomeGbp - RUK_INCOME_TAX_2026_27.additionalRateThreshold,
  );
  const taxableBelowAdditional = gbp(
    clampMin(
      Math.min(totalIncomeGbp, RUK_INCOME_TAX_2026_27.additionalRateThreshold) -
        personalAllowanceGbp,
    ),
  );

  const basic = takeSlice(
    taxableBelowAdditional,
    RUK_INCOME_TAX_2026_27.basicRateBandWidth,
  );
  const higherAmount = basic.remaining;

  const slices = [
    { id: 'basic', rate: RUK_INCOME_TAX_2026_27.basicRate, amountGbp: gbp(basic.used) },
    { id: 'higher', rate: RUK_INCOME_TAX_2026_27.higherRate, amountGbp: gbp(higherAmount) },
    {
      id: 'additional',
      rate: RUK_INCOME_TAX_2026_27.additionalRate,
      amountGbp: gbp(additionalSlice),
    },
  ];

  const incomeTaxGbp = gbp(
    basic.used * RUK_INCOME_TAX_2026_27.basicRate +
      higherAmount * RUK_INCOME_TAX_2026_27.higherRate +
      additionalSlice * RUK_INCOME_TAX_2026_27.additionalRate,
  );

  return {
    nation: 'rUK',
    totalIncomeGbp,
    personalAllowanceGbp,
    taxableIncomeGbp,
    incomeTaxGbp,
    slices,
  };
}

function scotlandTax(
  totalIncomeGbp: number,
  personalAllowanceGbp: number,
  taxableIncomeGbp: number,
): IncomeTaxComputation {
  const topSlice = clampMin(
    totalIncomeGbp - SCOTLAND_INCOME_TAX_2026_27.topRateThreshold,
  );
  let remaining = gbp(
    clampMin(
      Math.min(totalIncomeGbp, SCOTLAND_INCOME_TAX_2026_27.topRateThreshold) -
        personalAllowanceGbp,
    ),
  );

  const starter = takeSlice(remaining, SCOTLAND_INCOME_TAX_2026_27.starterBandWidth);
  remaining = starter.remaining;
  const basic = takeSlice(remaining, SCOTLAND_INCOME_TAX_2026_27.basicBandWidth);
  remaining = basic.remaining;
  const intermediate = takeSlice(
    remaining,
    SCOTLAND_INCOME_TAX_2026_27.intermediateBandWidth,
  );
  remaining = intermediate.remaining;
  const higher = takeSlice(remaining, SCOTLAND_INCOME_TAX_2026_27.higherBandWidth);
  remaining = higher.remaining;
  const advancedAmount = remaining;

  const slices = [
    {
      id: 'starter',
      rate: SCOTLAND_INCOME_TAX_2026_27.starterRate,
      amountGbp: gbp(starter.used),
    },
    {
      id: 'basic',
      rate: SCOTLAND_INCOME_TAX_2026_27.basicRate,
      amountGbp: gbp(basic.used),
    },
    {
      id: 'intermediate',
      rate: SCOTLAND_INCOME_TAX_2026_27.intermediateRate,
      amountGbp: gbp(intermediate.used),
    },
    {
      id: 'higher',
      rate: SCOTLAND_INCOME_TAX_2026_27.higherRate,
      amountGbp: gbp(higher.used),
    },
    {
      id: 'advanced',
      rate: SCOTLAND_INCOME_TAX_2026_27.advancedRate,
      amountGbp: gbp(advancedAmount),
    },
    {
      id: 'top',
      rate: SCOTLAND_INCOME_TAX_2026_27.topRate,
      amountGbp: gbp(topSlice),
    },
  ];

  const incomeTaxGbp = gbp(
    starter.used * SCOTLAND_INCOME_TAX_2026_27.starterRate +
      basic.used * SCOTLAND_INCOME_TAX_2026_27.basicRate +
      intermediate.used * SCOTLAND_INCOME_TAX_2026_27.intermediateRate +
      higher.used * SCOTLAND_INCOME_TAX_2026_27.higherRate +
      advancedAmount * SCOTLAND_INCOME_TAX_2026_27.advancedRate +
      topSlice * SCOTLAND_INCOME_TAX_2026_27.topRate,
  );

  return {
    nation: 'scotland',
    totalIncomeGbp,
    personalAllowanceGbp,
    taxableIncomeGbp,
    incomeTaxGbp,
    slices,
  };
}

/**
 * Effective marginal rate on the next £2 of income (smooths the £1-per-£2 PA taper).
 */
export function effectiveMarginalTaxRate(params: {
  totalIncomeGbp: number;
  adjustedNetIncomeGbp: number;
  nation: Nation;
}): number {
  const step = 2;
  const taxAt = (income: number, ani: number) => {
    const pa = personalAllowanceFromAni(ani);
    return calculateIncomeTax({
      totalIncomeGbp: income,
      personalAllowanceGbp: pa,
      nation: params.nation,
    }).incomeTaxGbp;
  };

  const base = taxAt(params.totalIncomeGbp, params.adjustedNetIncomeGbp);
  const next = taxAt(
    params.totalIncomeGbp + step,
    params.adjustedNetIncomeGbp + step,
  );
  return gbp((next - base) / step);
}

export function incomeTaxedAboveBasicRate(
  computation: IncomeTaxComputation,
): number {
  return gbp(
    computation.slices
      .filter((slice) => slice.rate > 0.2)
      .reduce((sum, slice) => sum + slice.amountGbp, 0),
  );
}

export function extraReliefOnGrossAmount(params: {
  grossAmountGbp: number;
  computation: IncomeTaxComputation;
  basicRate?: number;
}): { extraGbp: number; allocations: Array<{ rate: number; amountGbp: number; extraRate: number }> } {
  const basicRate = params.basicRate ?? 0.2;
  let remaining = clampMin(params.grossAmountGbp);
  const allocations: Array<{ rate: number; amountGbp: number; extraRate: number }> =
    [];

  const slicesHighToLow = [...params.computation.slices]
    .filter((slice) => slice.amountGbp > 0)
    .sort((a, b) => b.rate - a.rate);

  for (const slice of slicesHighToLow) {
    if (remaining <= 0) {
      break;
    }
    const extraRate = slice.rate - basicRate;
    if (extraRate <= 0) {
      continue;
    }
    const used = Math.min(remaining, slice.amountGbp);
    allocations.push({
      rate: slice.rate,
      amountGbp: gbp(used),
      extraRate,
    });
    remaining -= used;
  }

  const extraGbp = gbp(
    allocations.reduce((sum, row) => sum + row.amountGbp * row.extraRate, 0),
  );
  return { extraGbp, allocations };
}
