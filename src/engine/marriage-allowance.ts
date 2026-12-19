import {
  GOV_UK,
  MARRIAGE_ALLOWANCE,
  TAX_YEAR_CURRENT,
  type Nation,
} from '../data/rates-2026-27';
import { calculateIncomeTax, personalAllowanceFromAni } from './income-tax';
import { formatGbp, gbp, nonNegative } from './money';
import type { MarriageAllowanceInput, ReliefBreakdown, TaxYear } from './types';

function recipientMaxIncome(nation: Nation): number {
  return nation === 'scotland'
    ? MARRIAGE_ALLOWANCE.recipientScotlandMaxIncome
    : MARRIAGE_ALLOWANCE.recipientRukMaxIncome;
}

function recipientSaving(params: {
  recipientIncomeGbp: number;
  recipientNation: Nation;
}): number {
  const income = nonNegative(params.recipientIncomeGbp);
  if (
    income < MARRIAGE_ALLOWANCE.recipientMinIncome ||
    income > recipientMaxIncome(params.recipientNation)
  ) {
    return 0;
  }
  const pa = personalAllowanceFromAni(income);
  const taxWithout = calculateIncomeTax({
    totalIncomeGbp: income,
    personalAllowanceGbp: pa,
    nation: params.recipientNation,
  }).incomeTaxGbp;
  const taxWith = calculateIncomeTax({
    totalIncomeGbp: income,
    personalAllowanceGbp: pa + MARRIAGE_ALLOWANCE.transferAmount,
    nation: params.recipientNation,
  }).incomeTaxGbp;
  return gbp(
    Math.min(
      MARRIAGE_ALLOWANCE.maxSavingPerYear,
      Math.max(0, taxWithout - taxWith),
    ),
  );
}

export function calculateMarriageAllowance(params: {
  marriage: MarriageAllowanceInput | undefined;
  userNation: Nation;
}): ReliefBreakdown {
  const result: ReliefBreakdown = {
    id: 'marriage-allowance',
    title: 'Marriage Allowance',
    kind: 'relief',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['GOV.UK online'],
    govUkUrl: GOV_UK.marriageAllowance,
    additionalUrls: [],
    mathSteps: [],
    caveats: [
      'Marriage Allowance transfers £1,260 of Personal Allowance. The recipient’s saving is up to £252 a year.',
      'The lower earner must have income below the Personal Allowance (£12,570). The recipient must be a basic-rate taxpayer: up to £50,270 in England, Wales and Northern Ireland, or up to £43,662 in Scotland (starter, basic or intermediate rate).',
      'You can backdate to 6 April 2022. Each backdated year in the verified source uses a £12,570 Personal Allowance, a £1,260 transfer and up to £252.',
    ],
  };

  const marriage = params.marriage;
  if (!marriage || !marriage.marriedOrCivilPartnership) {
    result.mathSteps = [
      {
        label: 'Not assessed',
        expression: 'Marriage Allowance requires marriage or civil partnership details',
        valueGbp: 0,
      },
    ];
    return result;
  }

  const userIncome = nonNegative(marriage.userGrossIncomeGbp);
  const partnerIncome = nonNegative(marriage.partnerGrossIncomeGbp);
  const partnerNation = marriage.partnerNation ?? params.userNation;

  const userIsLower = userIncome < partnerIncome;
  const lowerIncome = userIsLower ? userIncome : partnerIncome;
  const recipientIncome = userIsLower ? partnerIncome : userIncome;
  const recipientNation = userIsLower ? partnerNation : params.userNation;

  result.mathSteps.push(
    {
      label: 'Lower earner income',
      expression: 'Must be below £12,570',
      valueGbp: lowerIncome,
    },
    {
      label: 'Recipient income',
      expression: `Must be between £12,571 and ${formatGbp(recipientMaxIncome(recipientNation))} (${recipientNation})`,
      valueGbp: recipientIncome,
    },
  );

  if (lowerIncome >= MARRIAGE_ALLOWANCE.lowerEarnerMustBeBelow) {
    result.mathSteps.push({
      label: 'Ineligible',
      expression: 'Lower earner is not below the Personal Allowance',
      valueGbp: 0,
    });
    return result;
  }

  const currentSaving = recipientSaving({
    recipientIncomeGbp: recipientIncome,
    recipientNation,
  });

  result.mathSteps.push({
    label: 'Current-year saving',
    expression: 'Tax with £1,260 extra Personal Allowance, capped at £252',
    valueGbp: currentSaving,
  });

  let backdateSaving = 0;
  const years: TaxYear[] = [TAX_YEAR_CURRENT];
  if (marriage.includeBackdate !== false && currentSaving > 0) {
    backdateSaving = gbp(currentSaving * MARRIAGE_ALLOWANCE.backdateYears.length);
    years.push(...MARRIAGE_ALLOWANCE.backdateYears);
    result.mathSteps.push({
      label: 'Four-year backdate',
      expression: `${formatGbp(currentSaving)} × 4 (2022/23–2025/26), assuming the same eligibility each year`,
      valueGbp: backdateSaving,
    });
    result.caveats.push(
      'Backdated years are estimated at the verified £252 maximum (or the current-year capped saving). Each year still depends on that year’s incomes.',
    );
  }

  const total = gbp(currentSaving + backdateSaving);
  result.estimatedSavingGbp = total;
  result.matched = total > 0;
  result.applicableTaxYears = years;
  result.mathSteps.push({
    label: 'Estimated Marriage Allowance',
    expression: marriage.includeBackdate === false
      ? 'Current tax year only'
      : 'Current year plus eligible backdate years',
    valueGbp: total,
  });

  return result;
}
