import type { Nation } from '../data/rates-2026-27';
import type { PensionScheme, VehicleKind } from '../engine/types';

export type EmploymentType = 'paye' | 'sole_trader' | 'both';

export type QuizStepId =
  | 'employment'
  | 'nation'
  | 'income'
  | 'pension-gift-aid'
  | 'children'
  | 'marriage'
  | 'paye-wfh'
  | 'paye-expenses'
  | 'side-income'
  | 'sole-trader';

export interface QuizAnswers {
  employmentType?: EmploymentType;
  nation?: Nation;
  employmentIncomeGbp?: number;
  selfEmploymentProfitGbp?: number;
  pensionScheme?: PensionScheme;
  pensionContributionGbp?: number;
  giftAidGbp?: number;
  hasChildren?: boolean;
  childrenCount?: number;
  disabledChildren?: number;
  claimingChildBenefit?: boolean;
  usesTaxFreeChildcare?: boolean;
  usesThirtyHoursFundedChildcare?: boolean;
  marriedOrCivilPartnership?: boolean;
  partnerGrossIncomeGbp?: number;
  includeMarriageBackdate?: boolean;
  wfhRequired?: boolean;
  wfhEvidence?: boolean;
  /** UI-only distinction between optional/hybrid and on-site answers. */
  wfhWorkPattern?: 'mandatory' | 'optional_hybrid' | 'on_site';
  professionalFeesGbp?: number;
  claimsUniformFlatRate?: boolean;
  payeVehicle?: VehicleKind;
  payeBusinessMiles?: number;
  payeMileageReimbursedGbp?: number;
  tradingGrossGbp?: number;
  tradingExpensesGbp?: number;
  propertyGrossGbp?: number;
  propertyExpensesGbp?: number;
  rentARoomGrossGbp?: number;
  rentARoomShared?: boolean;
  soleTraderVehicle?: VehicleKind;
  soleTraderMiles?: number;
  claimedCapitalAllowancesOnVehicle?: boolean;
  soleTraderWfhHoursPerMonth?: number;
  soleTraderWfhMonths?: number;
}

export interface QuizProgress {
  answers: QuizAnswers;
  currentStep: QuizStepId;
  completed: boolean;
}

export const EMPTY_ANSWERS: QuizAnswers = {};

export const FIRST_STEP: QuizStepId = 'employment';
