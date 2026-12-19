import type { Nation, TaxYear } from '../data/rates-2026-27';

export type { Nation, TaxYear };

export type PensionScheme = 'relief_at_source' | 'net_pay' | 'none';
export type VehicleKind = 'car_van' | 'motorcycle' | 'bicycle';
export type ClaimMethod =
  | 'GOV.UK online'
  | 'P87'
  | 'Self Assessment'
  | 'HMRC';

export type ReliefKind = 'relief' | 'trap' | 'allowance' | 'expense';

export interface MathStep {
  label: string;
  expression: string;
  valueGbp?: number;
  value?: number | string;
}

export interface ReliefBreakdown {
  id: string;
  title: string;
  kind: ReliefKind;
  matched: boolean;
  estimatedSavingGbp: number;
  /** Annual tax charge or benefit at risk for matched traps. Never a cash refund. */
  amountAtStakeGbp?: number;
  applicableTaxYears: TaxYear[];
  claimMethods: ClaimMethod[];
  govUkUrl: string;
  additionalUrls: string[];
  mathSteps: MathStep[];
  caveats: string[];
}

export interface MileageInput {
  vehicle: VehicleKind;
  businessMiles: number;
  employerReimbursementGbp?: number;
}

export interface PensionInput {
  scheme: PensionScheme;
  /** Amount the member paid. For RAS this is the net contribution. */
  netContributionGbp?: number;
  /** Gross contribution (RAS: net / 0.8). Prefer this when known. */
  grossContributionGbp?: number;
}

export interface GiftAidInput {
  /** Cash donated to charity (the amount Gift Aid is claimed on). */
  netDonationsGbp: number;
}

export interface ChildcareInput {
  children: number;
  disabledChildren?: number;
  usesTaxFreeChildcare?: boolean;
  usesThirtyHoursFundedChildcare?: boolean;
}

export interface ChildBenefitInput {
  claiming: boolean;
  children: number;
  /** Override if the household knows the annual amount received. */
  annualAmountGbp?: number;
}

export interface MarriageAllowanceInput {
  marriedOrCivilPartnership: boolean;
  userGrossIncomeGbp: number;
  partnerGrossIncomeGbp: number;
  partnerNation?: Nation;
  includeBackdate?: boolean;
}

export interface PayeWfhInput {
  requiredToWorkFromHome: boolean;
  hasEvidenceOfRequirement: boolean;
  weeksByTaxYear?: Partial<Record<TaxYear, number>>;
  /** Optional year-specific gross income; otherwise current income is used with a caveat. */
  incomeByTaxYear?: Partial<Record<TaxYear, number>>;
}

export interface EmployeeExpensesInput {
  professionalFeesGbp?: number;
  claimsUniformFlatRate?: boolean;
  uniformFlatRateGbp?: number;
  mileage?: MileageInput;
}

export interface TradingIncomeInput {
  grossGbp: number;
  expensesGbp?: number;
  useAllowance?: boolean;
}

export interface PropertyIncomeInput {
  grossGbp: number;
  expensesGbp?: number;
  useAllowance?: boolean;
}

export interface RentARoomInput {
  grossGbp: number;
  incomeShared?: boolean;
  expensesGbp?: number;
}

export interface SoleTraderInput {
  mileage?: MileageInput;
  claimedCapitalAllowancesOnVehicle?: boolean;
  wfhHoursPerMonth?: number;
  wfhMonths?: number;
}

export interface TaxCheckupInput {
  nation: Nation;
  taxYear?: TaxYear;
  employmentIncomeGbp?: number;
  selfEmploymentProfitGbp?: number;
  propertyIncomeGbp?: number;
  otherTaxableIncomeGbp?: number;
  tradingLossesGbp?: number;
  pension?: PensionInput;
  giftAid?: GiftAidInput;
  childcare?: ChildcareInput;
  childBenefit?: ChildBenefitInput;
  marriageAllowance?: MarriageAllowanceInput;
  payeWfh?: PayeWfhInput;
  employeeExpenses?: EmployeeExpensesInput;
  trading?: TradingIncomeInput;
  property?: PropertyIncomeInput;
  rentARoom?: RentARoomInput;
  soleTrader?: SoleTraderInput;
}

export interface TaxCheckupSummary {
  totalEstimatedSavingGbp: number;
  /** Sum of amountAtStakeGbp across matched tax-trap items. Not a refund. */
  totalAtStakeGbp: number;
  matchedReliefCount: number;
  titles: string[];
}

export interface TaxCheckupResult {
  taxYear: TaxYear;
  nation: Nation;
  totalTaxableIncomeGbp: number;
  adjustedNetIncomeGbp: number;
  personalAllowanceGbp: number;
  taxableIncomeGbp: number;
  incomeTaxGbp: number;
  effectiveMarginalTaxRate: number;
  summary: TaxCheckupSummary;
  breakdown: ReliefBreakdown[];
  compliance: {
    independentToolNotice: string;
    diySelfClaimNotice: string;
    factualMathOnlyNotice: string;
    notAffiliatedWithHmrcOrUkGovernment: true;
    diySelfClaimOnly: true;
    noFcaRegulatedAdvice: true;
  };
}

export interface IncomeTaxComputation {
  nation: Nation;
  totalIncomeGbp: number;
  personalAllowanceGbp: number;
  taxableIncomeGbp: number;
  incomeTaxGbp: number;
  slices: Array<{ id: string; rate: number; amountGbp: number }>;
}
