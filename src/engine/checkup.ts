import {
  COMPLIANCE,
  TAX_YEAR_CURRENT,
} from '../data/rates-2026-27';
import {
  adjustedNetIncomeGbp,
  totalTaxableIncomeGbp,
} from './ani';
import { calculatePropertyAllowanceAndRentARoom, calculateTradingAllowance } from './allowances';
import {
  calculatePayeMileageRelief,
  calculateProfessionalFeesRelief,
  calculateUniformRelief,
} from './employee-expenses';
import { calculateGiftAidRelief } from './gift-aid';
import { calculateHicbc } from './hicbc';
import {
  calculateIncomeTax,
  effectiveMarginalTaxRate,
  personalAllowanceFromAni,
} from './income-tax';
import { calculateMarriageAllowance } from './marriage-allowance';
import { gbp } from './money';
import {
  calculateChildcareCliff,
  calculatePersonalAllowanceTaper,
} from './pa-taper-childcare';
import { calculatePensionRelief } from './pension';
import { calculateSoleTraderSimplifiedExpenses } from './sole-trader';
import type {
  ReliefBreakdown,
  TaxCheckupInput,
  TaxCheckupResult,
} from './types';
import { calculatePayeWfhRelief } from './wfh';

function isClaimableSaving(item: ReliefBreakdown): boolean {
  return (
    item.matched &&
    item.estimatedSavingGbp > 0 &&
    (item.kind === 'relief' || item.kind === 'allowance' || item.kind === 'expense')
  );
}

export function runTaxCheckup(input: TaxCheckupInput): TaxCheckupResult {
  const taxYear = input.taxYear ?? TAX_YEAR_CURRENT;
  const nation = input.nation;
  const totalIncome = totalTaxableIncomeGbp(input);
  const ani = adjustedNetIncomeGbp(input);
  const personalAllowance = personalAllowanceFromAni(ani);
  const tax = calculateIncomeTax({
    totalIncomeGbp: totalIncome,
    personalAllowanceGbp: personalAllowance,
    nation,
  });
  const marginalRate = effectiveMarginalTaxRate({
    totalIncomeGbp: totalIncome,
    adjustedNetIncomeGbp: ani,
    nation,
  });

  const earningsForPension =
    (input.employmentIncomeGbp ?? 0) + (input.selfEmploymentProfitGbp ?? 0);

  const propertyAndRent = calculatePropertyAllowanceAndRentARoom({
    property: input.property,
    rentARoom: input.rentARoom,
    marginalRate,
  });

  const breakdown: ReliefBreakdown[] = [
    calculatePensionRelief({
      pension: input.pension,
      earningsGbp: earningsForPension || totalIncome,
      computation: tax,
    }),
    calculateGiftAidRelief({
      giftAid: input.giftAid,
      computation: tax,
    }),
    calculatePersonalAllowanceTaper({
      adjustedNetIncomeGbp: ani,
      nation,
    }),
    calculateChildcareCliff({
      adjustedNetIncomeGbp: ani,
      childcare: input.childcare,
    }),
    calculateHicbc({
      adjustedNetIncomeGbp: ani,
      childBenefit: input.childBenefit,
    }),
    calculateMarriageAllowance({
      marriage: input.marriageAllowance,
      userNation: nation,
    }),
    calculatePayeWfhRelief({
      wfh: input.payeWfh,
      currentIncomeGbp: totalIncome,
      nation,
    }),
    calculateProfessionalFeesRelief({
      expenses: input.employeeExpenses,
      marginalRate,
    }),
    calculateUniformRelief({
      expenses: input.employeeExpenses,
      marginalRate,
    }),
    calculatePayeMileageRelief({
      expenses: input.employeeExpenses,
      marginalRate,
    }),
    calculateTradingAllowance({
      trading: input.trading,
      marginalRate,
    }),
    propertyAndRent.property,
    propertyAndRent.rentARoom,
    calculateSoleTraderSimplifiedExpenses({
      soleTrader: input.soleTrader,
      marginalRate,
    }),
  ];

  const claimable = breakdown.filter(isClaimableSaving);
  const matched = breakdown.filter((item) => item.matched);
  const matchedTraps = matched.filter((item) => item.kind === 'trap');

  return {
    taxYear,
    nation,
    totalTaxableIncomeGbp: totalIncome,
    adjustedNetIncomeGbp: ani,
    personalAllowanceGbp: personalAllowance,
    taxableIncomeGbp: tax.taxableIncomeGbp,
    incomeTaxGbp: tax.incomeTaxGbp,
    effectiveMarginalTaxRate: marginalRate,
    summary: {
      totalEstimatedSavingGbp: gbp(
        claimable.reduce((sum, item) => sum + item.estimatedSavingGbp, 0),
      ),
      totalAtStakeGbp: gbp(
        matchedTraps.reduce(
          (sum, item) => sum + (item.amountAtStakeGbp ?? 0),
          0,
        ),
      ),
      matchedReliefCount: matched.length,
      titles: matched.map((item) => item.title),
    },
    breakdown,
    compliance: {
      independentToolNotice: COMPLIANCE.independentToolNotice,
      diySelfClaimNotice: COMPLIANCE.diySelfClaimNotice,
      factualMathOnlyNotice: COMPLIANCE.factualMathOnlyNotice,
      notAffiliatedWithHmrcOrUkGovernment:
        COMPLIANCE.notAffiliatedWithHmrcOrUkGovernment,
      diySelfClaimOnly: COMPLIANCE.diySelfClaimOnly,
      noFcaRegulatedAdvice: COMPLIANCE.noFcaRegulatedAdvice,
    },
  };
}
