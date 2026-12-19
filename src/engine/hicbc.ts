import {
  CHILD_BENEFIT_WEEKLY_CURRENT,
  GOV_UK,
  HICBC_2026_27,
  TAX_YEAR_CURRENT,
} from '../data/rates-2026-27';
import { formatGbp, gbp, nonNegative } from './money';
import type { ChildBenefitInput, ReliefBreakdown } from './types';

export function annualChildBenefitGbp(children: number): number {
  const count = Math.max(0, Math.floor(children));
  if (count === 0) {
    return 0;
  }
  const weekly =
    CHILD_BENEFIT_WEEKLY_CURRENT.eldestOrOnly +
    Math.max(0, count - 1) * CHILD_BENEFIT_WEEKLY_CURRENT.additionalChild;
  return gbp(weekly * CHILD_BENEFIT_WEEKLY_CURRENT.weeksPerYear);
}

export function hicbcChargeRate(adjustedNetIncomeGbp: number): number {
  const ani = nonNegative(adjustedNetIncomeGbp);
  if (ani <= HICBC_2026_27.threshold) {
    return 0;
  }
  if (ani >= HICBC_2026_27.fullChargeAt) {
    return 1;
  }
  const steps = Math.floor(
    (ani - HICBC_2026_27.threshold) / HICBC_2026_27.incomePerPercent,
  );
  return Math.min(1, steps / 100);
}

export function calculateHicbc(params: {
  adjustedNetIncomeGbp: number;
  childBenefit: ChildBenefitInput | undefined;
}): ReliefBreakdown {
  const ani = nonNegative(params.adjustedNetIncomeGbp);
  const claiming = params.childBenefit?.claiming === true;
  const children = Math.max(0, Math.floor(params.childBenefit?.children ?? 0));
  const annualCb =
    params.childBenefit?.annualAmountGbp !== undefined
      ? gbp(nonNegative(params.childBenefit.annualAmountGbp))
      : annualChildBenefitGbp(children);
  const rate = hicbcChargeRate(ani);
  const charge = gbp(annualCb * rate);

  const result: ReliefBreakdown = {
    id: 'hicbc',
    title: 'High Income Child Benefit Charge',
    kind: 'trap',
    matched: claiming && charge > 0,
    estimatedSavingGbp: 0,
    amountAtStakeGbp: claiming && charge > 0 ? charge : 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment'],
    govUkUrl: GOV_UK.hicbc,
    additionalUrls: [GOV_UK.childBenefitRates, GOV_UK.adjustedNetIncome],
    mathSteps: [
      {
        label: 'Adjusted Net Income',
        expression: 'HICBC uses the higher earner’s ANI',
        valueGbp: ani,
      },
      {
        label: 'Annual Child Benefit',
        expression:
          params.childBenefit?.annualAmountGbp !== undefined
            ? 'Supplied annual Child Benefit'
            : `${children} child(ren) × verified 2026–27 weekly rates × 52`,
        valueGbp: annualCb,
      },
      {
        label: 'Charge rate',
        expression:
          ani <= HICBC_2026_27.threshold
            ? 'ANI is not over £60,000, so the charge is 0%'
            : ani >= HICBC_2026_27.fullChargeAt
              ? 'ANI is at least £80,000, so the charge is 100%'
              : `1% of Child Benefit for every complete £200 of ANI over £60,000`,
        value: rate,
      },
      {
        label: 'Estimated charge',
        expression: `${formatGbp(annualCb)} × ${rate * 100}%`,
        valueGbp: charge,
      },
    ],
    caveats: [
      'From 2024–25 the charge starts when ANI is over £60,000, at 1% of Child Benefit per £200, and reaches 100% at £80,000.',
      'Verified 2026–27 weekly rates used unless an annual amount is supplied: £27.05 for the eldest or only child and £17.90 for each additional child.',
      'The charge is reported by the higher-earning partner through Self Assessment. Opting out of Child Benefit payments is a household decision; this tool only shows the published charge math.',
    ],
  };

  if (!claiming || children === 0 && params.childBenefit?.annualAmountGbp === undefined) {
    result.matched = false;
    result.amountAtStakeGbp = 0;
    result.caveats.push('Child Benefit is not being claimed on these inputs, so HICBC is £0.');
  }

  return result;
}
