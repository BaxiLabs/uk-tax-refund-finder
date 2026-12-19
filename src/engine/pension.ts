import {
  GOV_UK,
  PENSION_TAX_RELIEF_2026_27,
  TAX_YEAR_CURRENT,
} from '../data/rates-2026-27';
import { pensionGrossGbp } from './ani';
import { extraReliefOnGrossAmount } from './income-tax';
import { formatGbp, formatRate, gbp, nonNegative } from './money';
import type {
  IncomeTaxComputation,
  PensionInput,
  ReliefBreakdown,
} from './types';

export function calculatePensionRelief(params: {
  pension: PensionInput | undefined;
  earningsGbp: number;
  computation: IncomeTaxComputation;
}): ReliefBreakdown {
  const base: ReliefBreakdown = {
    id: 'pension-higher-rate-relief',
    title: 'Higher-rate pension tax relief',
    kind: 'relief',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment', 'HMRC'],
    govUkUrl: GOV_UK.pensionTaxRelief,
    additionalUrls: [],
    mathSteps: [],
    caveats: [
      'Relief at Source already adds 20% basic-rate relief in the pension. Extra relief is only the difference up to your marginal rate.',
      'Net Pay schemes give relief automatically at your marginal rate through payroll, so there is no extra claim.',
      'This is factual tax-rule math only and is not a recommendation to pay into any pension provider or fund.',
    ],
  };

  const pension = params.pension;
  if (!pension || pension.scheme === 'none') {
    base.mathSteps = [
      {
        label: 'No pension contribution supplied',
        expression: 'No Relief at Source contribution to reclaim against',
        valueGbp: 0,
      },
    ];
    return base;
  }

  const gross = pensionGrossGbp(pension);
  const earnings = nonNegative(params.earningsGbp);
  const earningsCap = gbp(earnings * PENSION_TAX_RELIEF_2026_27.earningsLimitFraction);
  const allowableGross = gbp(Math.min(gross, earningsCap || gross));

  base.mathSteps.push(
    {
      label: 'Scheme',
      expression: pension.scheme,
      value: pension.scheme,
    },
    {
      label: 'Gross contribution',
      expression:
        pension.scheme === 'relief_at_source'
          ? 'Net contribution grossed up by 20% Relief at Source, or supplied gross amount'
          : 'Net Pay contribution (already relieved at marginal rate)',
      valueGbp: gross,
    },
  );

  if (pension.scheme === 'net_pay') {
    base.matched = false;
    base.estimatedSavingGbp = 0;
    base.mathSteps.push({
      label: 'Extra claim',
      expression:
        'Net Pay: Income Tax relief is already given at the marginal rate, so extra reclaim = £0',
      valueGbp: 0,
    });
    base.caveats.push(
      'If payroll used the wrong tax code, query the employer or HMRC; that is a coding correction, not higher-rate relief.',
    );
    return base;
  }

  const { extraGbp, allocations } = extraReliefOnGrossAmount({
    grossAmountGbp: allowableGross,
    computation: params.computation,
  });

  for (const row of allocations) {
    base.mathSteps.push({
      label: `Extra relief at ${formatRate(row.rate)}`,
      expression: `${formatGbp(row.amountGbp)} × (${formatRate(row.rate)} − 20%)`,
      valueGbp: gbp(row.amountGbp * row.extraRate),
    });
  }

  if (allocations.length === 0) {
    base.mathSteps.push({
      label: 'No income taxed above 20%',
      expression:
        'Starter-rate Scottish income still receives 20% from the provider; there is no extra claim and no payback',
      valueGbp: 0,
    });
  }

  base.estimatedSavingGbp = extraGbp;
  base.matched = extraGbp > 0;
  base.mathSteps.push({
    label: 'Estimated extra reclaim',
    expression: 'Sum of extra relief on gross contributions allocated to bands above 20%',
    valueGbp: extraGbp,
  });
  base.caveats.push(
    'Claim through Self Assessment, or contact HMRC if you do not complete a Self Assessment return.',
    `GOV.UK worked example: earnings ${formatGbp(PENSION_TAX_RELIEF_2026_27.govUkWorkedExample.earnings)} with a ${formatGbp(PENSION_TAX_RELIEF_2026_27.govUkWorkedExample.rasContributionDiscussed)} Relief at Source contribution gives extra 20% on ${formatGbp(PENSION_TAX_RELIEF_2026_27.govUkWorkedExample.extraReliefOn)} only.`,
  );

  return base;
}
