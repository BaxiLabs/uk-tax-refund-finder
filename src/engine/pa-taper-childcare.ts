import {
  CHILDCARE_2026_27,
  GOV_UK,
  PERSONAL_ALLOWANCE,
  RUK_INCOME_TAX_2026_27,
  SCOTLAND_INCOME_TAX_2026_27,
  TAX_YEAR_CURRENT,
  type Nation,
} from '../data/rates-2026-27';
import { personalAllowanceFromAni } from './income-tax';
import { formatGbp, gbp, nonNegative } from './money';
import type { ChildcareInput, ReliefBreakdown } from './types';

export function calculatePersonalAllowanceTaper(params: {
  adjustedNetIncomeGbp: number;
  nation: Nation;
}): ReliefBreakdown {
  const ani = nonNegative(params.adjustedNetIncomeGbp);
  const pa = personalAllowanceFromAni(ani);
  const paLost = gbp(PERSONAL_ALLOWANCE.amount - pa);
  const inTaper =
    ani > PERSONAL_ALLOWANCE.taperStartsAbove &&
    ani < PERSONAL_ALLOWANCE.fullyTaperedAt;
  const fullyTapered = ani >= PERSONAL_ALLOWANCE.fullyTaperedAt;
  const higherRateInBand =
    params.nation === 'scotland'
      ? SCOTLAND_INCOME_TAX_2026_27.advancedRate
      : RUK_INCOME_TAX_2026_27.higherRate;
  const extraTaxFromPaLoss = gbp(paLost * higherRateInBand);

  const result: ReliefBreakdown = {
    id: 'personal-allowance-taper',
    title: '£100,000 Personal Allowance taper (60% trap)',
    kind: 'trap',
    matched: paLost > 0,
    estimatedSavingGbp: 0,
    amountAtStakeGbp: extraTaxFromPaLoss,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment'],
    govUkUrl: GOV_UK.incomeTaxRates,
    additionalUrls: [GOV_UK.adjustedNetIncome],
    mathSteps: [
      {
        label: 'Adjusted Net Income',
        expression:
          'Total taxable income before Personal Allowance, minus trading losses, grossed-up Gift Aid, and gross pension contributions',
        valueGbp: ani,
      },
      {
        label: 'Personal Allowance remaining',
        expression: `£12,570 − £1 for every £2 of ANI over £100,000`,
        valueGbp: pa,
      },
      {
        label: 'Personal Allowance withdrawn',
        expression: `${formatGbp(PERSONAL_ALLOWANCE.amount)} − ${formatGbp(pa)}`,
        valueGbp: paLost,
      },
      {
        label: 'Extra income tax from Personal Allowance withdrawn',
        expression: `${formatGbp(paLost)} × ${higherRateInBand * 100}%`,
        valueGbp: extraTaxFromPaLoss,
      },
    ],
    caveats: [
      'The 60% effective marginal rate in the £100,000–£125,140 band is derived: each extra £2 of income is taxed at 40% and withdraws £1 of Personal Allowance that is then also taxed at 40%.',
      'Adjusted Net Income is reduced by trading losses, grossed-up Gift Aid donations, and gross pension contributions. This is the statutory definition, not product advice.',
      params.nation === 'scotland'
        ? 'Scottish Income Tax uses the same UK Personal Allowance taper. In the taper band the Scottish advanced rate of 45% produces a higher effective marginal rate than 60%.'
        : 'rUK higher-rate tax of 40% applies through this band until the Personal Allowance is fully withdrawn at £125,140.',
    ],
  };

  if (inTaper && params.nation === 'rUK') {
    result.mathSteps.push({
      label: 'Effective marginal rate in the taper band',
      expression: 'Derived 60% rUK rate while Personal Allowance is being withdrawn',
      value: RUK_INCOME_TAX_2026_27.paTaperEffectiveMarginalRate,
    });
  }

  if (fullyTapered) {
    result.mathSteps.push({
      label: 'Personal Allowance',
      expression: 'ANI is at least £125,140, so the Personal Allowance is £0',
      valueGbp: 0,
    });
  }

  if (paLost === 0) {
    result.matched = false;
    result.amountAtStakeGbp = 0;
  }

  return result;
}

export function calculateChildcareCliff(params: {
  adjustedNetIncomeGbp: number;
  childcare: ChildcareInput | undefined;
}): ReliefBreakdown {
  const ani = nonNegative(params.adjustedNetIncomeGbp);
  const children = Math.max(0, Math.floor(params.childcare?.children ?? 0));
  const disabled = Math.min(
    children,
    Math.max(0, Math.floor(params.childcare?.disabledChildren ?? 0)),
  );
  const nonDisabled = children - disabled;
  const tfcValue = gbp(
    nonDisabled * CHILDCARE_2026_27.taxFreeChildcare.maxPerYearPerChild +
      disabled * CHILDCARE_2026_27.taxFreeChildcare.maxPerYearDisabledChild,
  );
  const overCliff = ani > CHILDCARE_2026_27.aniCliff;
  const relevant =
    children > 0 &&
    (params.childcare?.usesTaxFreeChildcare !== false ||
      params.childcare?.usesThirtyHoursFundedChildcare === true ||
      overCliff);

  const result: ReliefBreakdown = {
    id: 'childcare-ani-cliff',
    title: '£100,000 childcare Adjusted Net Income cliff',
    kind: 'trap',
    matched: overCliff && children > 0,
    estimatedSavingGbp: 0,
    amountAtStakeGbp: overCliff && children > 0 ? tfcValue : 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['GOV.UK online'],
    govUkUrl: GOV_UK.taxFreeChildcareEligibility,
    additionalUrls: [
      GOV_UK.taxFreeChildcare,
      GOV_UK.taxFreeChildcareEligibilityBestStart,
      GOV_UK.freeChildcareEligibility,
      GOV_UK.freeChildcareEligibilityBestStart,
      GOV_UK.adjustedNetIncome,
    ],
    mathSteps: [
      {
        label: 'Adjusted Net Income',
        expression: 'Cliff test uses expected ANI for the current tax year',
        valueGbp: ani,
      },
      {
        label: 'Tax-Free Childcare annual maximum',
        expression: `${nonDisabled} × £2,000 + ${disabled} disabled × £4,000`,
        valueGbp: tfcValue,
      },
    ],
    caveats: [
      'Tax-Free Childcare is worth up to £2,000 a year per child (£500 a quarter), or £4,000 a year if the child is disabled.',
      'You are ineligible for Tax-Free Childcare if you or your partner have expected Adjusted Net Income over £100,000 for the current tax year.',
      'Free Childcare for Working Parents (30 hours a week, 38 weeks a year, England, ages 9 months to 4 years) is also lost if either partner’s expected ANI is over £100,000. Universal 15 hours for 3–4 year olds still applies regardless of income.',
      'This module reports the published eligibility cliff and maximum amounts. It does not estimate the market cost of replacement childcare.',
    ],
  };

  if (!params.childcare || children === 0) {
    result.matched = false;
    result.amountAtStakeGbp = 0;
    result.mathSteps.push({
      label: 'No children supplied',
      expression: 'Childcare cliff not assessed',
      valueGbp: 0,
    });
    return result;
  }

  if (overCliff) {
    result.mathSteps.push({
      label: 'Eligibility',
      expression: `ANI ${formatGbp(ani)} is over £100,000, so Tax-Free Childcare and 30-hour funded childcare are not available`,
      valueGbp: tfcValue,
    });
    result.caveats.push(
      `Maximum Tax-Free Childcare at stake on these inputs: ${formatGbp(tfcValue)} a year.`,
    );
  } else {
    result.matched = false;
    result.amountAtStakeGbp = 0;
    result.mathSteps.push({
      label: 'Eligibility',
      expression: `ANI ${formatGbp(ani)} is not over £100,000, so the published cliff is not triggered on this income`,
      valueGbp: 0,
    });
  }

  if (!relevant) {
    result.matched = overCliff && children > 0;
  }

  return result;
}
