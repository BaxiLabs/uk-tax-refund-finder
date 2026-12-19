import {
  GOV_UK,
  SOLE_TRADER_SIMPLIFIED_2026_27,
  TAX_YEAR_CURRENT,
} from '../data/rates-2026-27';
import { approvedMileageAmountGbp } from './mileage';
import { formatGbp, formatRate, gbp, nonNegative } from './money';
import type { ReliefBreakdown, SoleTraderInput } from './types';

export function soleTraderWfhMonthlyAmount(hoursPerMonth: number): number {
  const hours = nonNegative(hoursPerMonth);
  for (const band of SOLE_TRADER_SIMPLIFIED_2026_27.wfhMonthly) {
    if (hours >= band.minHours && (band.maxHours === null || hours <= band.maxHours)) {
      return band.amount;
    }
  }
  return 0;
}

export function calculateSoleTraderSimplifiedExpenses(params: {
  soleTrader: SoleTraderInput | undefined;
  marginalRate: number;
}): ReliefBreakdown {
  const result: ReliefBreakdown = {
    id: 'sole-trader-simplified-expenses',
    title: 'Sole-trader simplified expenses',
    kind: 'expense',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment'],
    govUkUrl: GOV_UK.simplifiedVehicles,
    additionalUrls: [GOV_UK.simplifiedWfh],
    mathSteps: [],
    caveats: [
      'From 6 April 2026, simplified vehicle expenses for cars and vans are 55p a mile for the first 10,000 business miles and 25p thereafter. Motorcycles are 24p.',
      'You cannot use simplified vehicle expenses if you have claimed capital allowances on the same vehicle.',
      'GOV.UK worked example: 11,000 miles = £5,750.',
      'Working-from-home flat rates: 25–50 hours a month £10; 51–100 hours £18; 101 hours or more £26.',
      'The Income Tax estimate applies the marginal rate to the expense deduction. Class 4 National Insurance is not included.',
    ],
  };

  const input = params.soleTrader;
  if (!input) {
    result.mathSteps = [
      {
        label: 'No sole-trader simplified expenses supplied',
        expression: 'Not assessed',
        valueGbp: 0,
      },
    ];
    return result;
  }

  let deduction = 0;

  if (input.mileage && nonNegative(input.mileage.businessMiles) > 0) {
    if (input.claimedCapitalAllowancesOnVehicle) {
      result.mathSteps.push({
        label: 'Vehicle mileage',
        expression:
          'Capital allowances were claimed on the vehicle, so simplified mileage is not available',
        valueGbp: 0,
      });
    } else if (input.mileage.vehicle === 'bicycle') {
      result.mathSteps.push({
        label: 'Vehicle mileage',
        expression:
          'The verified sole-trader simplified-expenses page lists cars, vans and motorcycles. Bicycle mileage is not applied here.',
        valueGbp: 0,
      });
    } else {
      const amount = approvedMileageAmountGbp({
        vehicle: input.mileage.vehicle,
        businessMiles: input.mileage.businessMiles,
        schedule: 'sole-trader-2026-27',
      });
      deduction += amount;
      result.mathSteps.push({
        label: 'Simplified mileage',
        expression:
          input.mileage.vehicle === 'motorcycle'
            ? `${input.mileage.businessMiles} miles × 24p`
            : `First ${Math.min(input.mileage.businessMiles, 10_000)} miles × 55p + remaining miles × 25p`,
        valueGbp: amount,
      });
    }
  }

  if (input.wfhHoursPerMonth !== undefined) {
    const monthly = soleTraderWfhMonthlyAmount(input.wfhHoursPerMonth);
    const months = Math.min(12, Math.max(0, input.wfhMonths ?? 12));
    const wfh = gbp(monthly * months);
    deduction += wfh;
    result.mathSteps.push({
      label: 'Simplified working from home',
      expression: `${input.wfhHoursPerMonth} hours/month → ${formatGbp(monthly)} × ${months} months`,
      valueGbp: wfh,
    });
  }

  deduction = gbp(deduction);
  const relief = gbp(deduction * params.marginalRate);
  result.estimatedSavingGbp = relief;
  result.matched = relief > 0;
  result.mathSteps.push(
    {
      label: 'Total simplified expenses',
      expression: 'Mileage plus working-from-home flat rates',
      valueGbp: deduction,
    },
    {
      label: 'Estimated Income Tax difference',
      expression: `${formatGbp(deduction)} × ${formatRate(params.marginalRate)}`,
      valueGbp: relief,
    },
  );

  return result;
}
