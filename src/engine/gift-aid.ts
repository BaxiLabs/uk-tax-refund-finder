import { GIFT_AID_2026_27, GOV_UK, TAX_YEAR_CURRENT } from '../data/rates-2026-27';
import { giftAidGrossGbp } from './ani';
import { extraReliefOnGrossAmount } from './income-tax';
import { formatGbp, formatRate, gbp, nonNegative } from './money';
import type { GiftAidInput, IncomeTaxComputation, ReliefBreakdown } from './types';

export function calculateGiftAidRelief(params: {
  giftAid: GiftAidInput | undefined;
  computation: IncomeTaxComputation;
}): ReliefBreakdown {
  const net = nonNegative(params.giftAid?.netDonationsGbp);
  const gross = giftAidGrossGbp(net);
  const taxPaid = params.computation.incomeTaxGbp;
  const maxDonation = gbp(taxPaid * GIFT_AID_2026_27.maxDonationMultipleOfTaxPaid);

  const result: ReliefBreakdown = {
    id: 'gift-aid-higher-rate-relief',
    title: 'Higher-rate Gift Aid relief',
    kind: 'relief',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment'],
    govUkUrl: GOV_UK.giftAid,
    additionalUrls: [],
    mathSteps: [
      {
        label: 'Net donation',
        expression: 'Cash given to charity',
        valueGbp: net,
      },
      {
        label: 'Grossed-up donation',
        expression: `${formatGbp(net)} × 1.25 (charity claims 25p per £1)`,
        valueGbp: gross,
      },
    ],
    caveats: [
      'The charity claims the basic-rate 25% gross-up. You reclaim the difference between your marginal rate and 20% on the grossed-up donation.',
      'Claim through Self Assessment. Donations can be carried back to the previous tax year if the return for that year is not yet filed.',
      'Gift Aid donations must not exceed 4 times the Income Tax and Capital Gains Tax you paid.',
      'Scottish taxpayers use Scottish rates on the grossed-up donation.',
    ],
  };

  if (net <= 0) {
    result.mathSteps.push({
      label: 'No Gift Aid donations supplied',
      expression: 'Nothing to reclaim',
      valueGbp: 0,
    });
    return result;
  }

  if (taxPaid <= 0) {
    result.caveats.push('No Income Tax paid, so higher-rate Gift Aid relief is not available.');
    return result;
  }

  if (net > maxDonation) {
    result.caveats.push(
      `Donations of ${formatGbp(net)} exceed 4 × tax paid (${formatGbp(maxDonation)}). The estimate uses the donations supplied; HMRC may restrict relief.`,
    );
  }

  const { extraGbp, allocations } = extraReliefOnGrossAmount({
    grossAmountGbp: gross,
    computation: params.computation,
  });

  for (const row of allocations) {
    result.mathSteps.push({
      label: `Reclaim at ${formatRate(row.rate)}`,
      expression: `${formatGbp(row.amountGbp)} × (${formatRate(row.rate)} − 20%)`,
      valueGbp: gbp(row.amountGbp * row.extraRate),
    });
  }

  if (allocations.length === 0) {
    result.mathSteps.push({
      label: 'Basic or starter rate only',
      expression:
        'No income taxed above 20%, so there is no personal Gift Aid reclaim (the charity still claims the 25% gross-up)',
      valueGbp: 0,
    });
  }

  result.estimatedSavingGbp = extraGbp;
  result.matched = extraGbp > 0;
  result.mathSteps.push({
    label: 'Estimated Gift Aid reclaim',
    expression: 'Marginal rate minus 20% on the grossed-up donation, allocated to bands above 20%',
    valueGbp: extraGbp,
  });

  return result;
}
