import {
  EMPLOYEE_EXPENSES_2026_27,
  GOV_UK,
  TAX_YEAR_CURRENT,
} from '../data/rates-2026-27';
import { approvedMileageAmountGbp } from './mileage';
import { formatGbp, formatRate, gbp, nonNegative } from './money';
import type { EmployeeExpensesInput, ReliefBreakdown } from './types';

export function calculateProfessionalFeesRelief(params: {
  expenses: EmployeeExpensesInput | undefined;
  marginalRate: number;
}): ReliefBreakdown {
  const fees = nonNegative(params.expenses?.professionalFeesGbp);
  const relief = gbp(fees * params.marginalRate);

  return {
    id: 'professional-fees',
    title: 'HMRC List 3 professional fees and subscriptions',
    kind: 'expense',
    matched: relief > 0,
    estimatedSavingGbp: relief,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['GOV.UK online', 'P87'],
    govUkUrl: GOV_UK.professionalFeesList3,
    additionalUrls: [GOV_UK.p87, GOV_UK.employeeTaxReliefHub],
    mathSteps: [
      {
        label: 'Allowable fees',
        expression: 'Amount paid to a professional body on HMRC List 3',
        valueGbp: fees,
      },
      {
        label: 'Tax relief',
        expression: `${formatGbp(fees)} × ${formatRate(params.marginalRate)} marginal rate`,
        valueGbp: relief,
      },
    ],
    caveats: [
      'Only fees and subscriptions paid to bodies on HMRC List 3 qualify.',
      'You cannot claim if your employer paid or reimbursed the fee.',
    ],
  };
}

export function calculateUniformRelief(params: {
  expenses: EmployeeExpensesInput | undefined;
  marginalRate: number;
}): ReliefBreakdown {
  const claimed = params.expenses?.claimsUniformFlatRate === true;
  const amount = claimed
    ? nonNegative(
        params.expenses?.uniformFlatRateGbp ??
          EMPLOYEE_EXPENSES_2026_27.defaultUniformFlatRate,
      )
    : 0;
  const usedDefault =
    claimed && params.expenses?.uniformFlatRateGbp === undefined;
  const relief = gbp(amount * params.marginalRate);

  return {
    id: 'uniform-flat-rate',
    title: 'Uniform and tools flat-rate expenses',
    kind: 'expense',
    matched: relief > 0,
    estimatedSavingGbp: relief,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['GOV.UK online', 'P87'],
    govUkUrl: GOV_UK.uniformOverview,
    additionalUrls: [GOV_UK.uniformJobList, GOV_UK.p87],
    mathSteps: [
      {
        label: 'Flat-rate amount',
        expression: usedDefault
          ? 'Default £60 where the job is not on the occupation list'
          : claimed
            ? 'Custom occupation amount supplied from the GOV.UK job list'
            : 'Uniform flat rate not claimed',
        valueGbp: amount,
      },
      {
        label: 'Tax relief',
        expression: `${formatGbp(amount)} × ${formatRate(params.marginalRate)} marginal rate`,
        valueGbp: relief,
      },
    ],
    caveats: [
      'The default flat rate is £60 if the job is not listed. Some occupations have a different published amount.',
      'You must maintain, repair or replace the uniform or tools yourself, and your employer must not have reimbursed you.',
    ],
  };
}

export function calculatePayeMileageRelief(params: {
  expenses: EmployeeExpensesInput | undefined;
  marginalRate: number;
}): ReliefBreakdown {
  const mileage = params.expenses?.mileage;
  const miles = nonNegative(mileage?.businessMiles);
  const reimbursed = nonNegative(mileage?.employerReimbursementGbp);
  const approved = mileage
    ? approvedMileageAmountGbp({
        vehicle: mileage.vehicle,
        businessMiles: miles,
        schedule: 'paye-2026-27',
      })
    : 0;
  const shortfall = gbp(Math.max(0, approved - reimbursed));
  const relief = gbp(shortfall * params.marginalRate);

  const result: ReliefBreakdown = {
    id: 'paye-mileage',
    title: 'PAYE Approved Mileage Allowance Payments',
    kind: 'expense',
    matched: relief > 0,
    estimatedSavingGbp: relief,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['GOV.UK online', 'P87'],
    govUkUrl: GOV_UK.payeMileage,
    additionalUrls: [GOV_UK.p87, GOV_UK.employeeTaxReliefHub],
    mathSteps: [],
    caveats: [
      '2026–27 cars and vans: 55p a mile for the first 10,000 business miles, then 25p. Motorcycles 24p. Bicycles 20p.',
      'Claim = approved mileage amount minus mileage payments from your employer. Keep mileage logs.',
      'Ordinary commuting is not business mileage.',
    ],
  };

  if (!mileage || miles <= 0) {
    result.mathSteps = [
      {
        label: 'No business miles supplied',
        expression: 'Mileage relief not assessed',
        valueGbp: 0,
      },
    ];
    return result;
  }

  result.mathSteps = [
    {
      label: 'Approved mileage amount',
      expression:
        mileage.vehicle === 'car_van'
          ? `First ${Math.min(miles, 10_000)} miles × 55p + remaining miles × 25p`
          : `${miles} miles × ${mileage.vehicle === 'motorcycle' ? '24p' : '20p'}`,
      valueGbp: approved,
    },
    {
      label: 'Employer reimbursement',
      expression: 'Mileage allowance already paid by the employer',
      valueGbp: reimbursed,
    },
    {
      label: 'Shortfall deductible',
      expression: `${formatGbp(approved)} − ${formatGbp(reimbursed)}`,
      valueGbp: shortfall,
    },
    {
      label: 'Tax relief',
      expression: `${formatGbp(shortfall)} × ${formatRate(params.marginalRate)} marginal rate`,
      valueGbp: relief,
    },
  ];

  return result;
}
