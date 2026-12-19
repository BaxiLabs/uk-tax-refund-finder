import {
  BACKDATE_TAX_YEARS,
  GOV_UK,
  PAYE_WFH,
  TAX_YEAR_CURRENT,
  type Nation,
} from '../data/rates-2026-27';
import { effectiveMarginalTaxRate } from './income-tax';
import { formatGbp, formatRate, gbp, nonNegative } from './money';
import type { PayeWfhInput, ReliefBreakdown, TaxYear } from './types';

function weeksForYear(input: PayeWfhInput, year: TaxYear): number {
  const supplied = input.weeksByTaxYear?.[year];
  if (supplied === undefined) {
    return 52;
  }
  return Math.max(0, supplied);
}

function marginalRateForIncome(incomeGbp: number, nation: Nation): number {
  const income = nonNegative(incomeGbp);
  return effectiveMarginalTaxRate({
    totalIncomeGbp: income,
    adjustedNetIncomeGbp: income,
    nation,
  });
}

export function calculatePayeWfhRelief(params: {
  wfh: PayeWfhInput | undefined;
  currentIncomeGbp: number;
  nation: Nation;
}): ReliefBreakdown {
  const result: ReliefBreakdown = {
    id: 'paye-wfh-backdate',
    title: 'PAYE working-from-home relief',
    kind: 'relief',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT, ...BACKDATE_TAX_YEARS],
    claimMethods: ['GOV.UK online', 'P87'],
    govUkUrl: GOV_UK.payeWfh,
    additionalUrls: [GOV_UK.p87, GOV_UK.employeeTaxReliefHub],
    mathSteps: [
      {
        label: '2026–27 current year',
        expression:
          'From 6 April 2026 you cannot claim tax relief for working from home. Current-year WFH relief = £0.',
        valueGbp: 0,
      },
    ],
    caveats: [
      'CONFIRMED on GOV.UK: from the tax year 6 April 2026 to 5 April 2027 you cannot claim tax relief for working from home. You can still claim for the 4 previous tax years.',
      'The £6 a week flat rate needs no receipts, but only if your job required you to work from home (for example no office, or you lived far away). It is not available if you chose to work from home or your contract allowed it.',
      'Evidence of the requirement is needed for £6 a week claims for 2022/23 onward.',
    ],
  };

  const wfh = params.wfh;
  if (!wfh) {
    result.mathSteps.push({
      label: 'No WFH details supplied',
      expression: 'Backdate not assessed; current year remains £0',
      valueGbp: 0,
    });
    return result;
  }

  if (!wfh.requiredToWorkFromHome) {
    result.mathSteps.push({
      label: 'Eligibility',
      expression:
        'Job did not require working from home, so the £6 a week flat rate is not available',
      valueGbp: 0,
    });
    return result;
  }

  if (!wfh.hasEvidenceOfRequirement) {
    result.mathSteps.push({
      label: 'Evidence',
      expression:
        'Required-to-WFH was indicated but evidence of the requirement was not confirmed, so the estimate is £0',
      valueGbp: 0,
    });
    return result;
  }

  let total = 0;
  let usedCurrentIncomeFallback = false;

  for (const year of BACKDATE_TAX_YEARS) {
    const weeks = weeksForYear(wfh, year);
    const expense = gbp(weeks * PAYE_WFH.weeklyFlatRate);
    const yearIncome = wfh.incomeByTaxYear?.[year];
    const income = yearIncome === undefined ? params.currentIncomeGbp : yearIncome;
    if (yearIncome === undefined) {
      usedCurrentIncomeFallback = true;
    }
    const rate = marginalRateForIncome(income, params.nation);
    const relief = gbp(expense * rate);
    total += relief;
    result.mathSteps.push({
      label: `${year} backdate`,
      expression: `${weeks} weeks × £6 = ${formatGbp(expense)} × ${formatRate(rate)} marginal rate`,
      valueGbp: relief,
    });
  }

  total = gbp(total);
  result.estimatedSavingGbp = total;
  result.matched = total > 0;
  result.applicableTaxYears = [...BACKDATE_TAX_YEARS];
  result.mathSteps.push({
    label: 'Estimated backdated WFH relief',
    expression: 'Sum of 2022/23–2025/26; 2026–27 remains £0',
    valueGbp: total,
  });

  if (usedCurrentIncomeFallback) {
    result.caveats.push(
      'Where a prior-year income was not supplied, the current-year income and 2026–27 marginal-rate method were used as an estimate. Historical band tables are not in the verified source file.',
    );
  }

  result.caveats.push(
    `GOV.UK illustration: £6 × 52 = £312 expense, giving £62.40 relief at 20% or £124.80 at 40%.`,
  );

  return result;
}
