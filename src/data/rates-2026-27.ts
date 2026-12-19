/**
 * Audited UK tax parameters for 2026–27 plus verified backdate windows.
 *
 * Single source of truth: docs/uk-tax-2026-27-verified-rates.md
 * (GOV.UK fetch, 19 Dec 2026). Do not add rates or URLs that are absent
 * from that file.
 */

export const TAX_YEAR_CURRENT = '2026-27' as const;

export const BACKDATE_TAX_YEARS = [
  '2022-23',
  '2023-24',
  '2024-25',
  '2025-26',
] as const;

export const ALL_SUPPORTED_TAX_YEARS = [
  ...BACKDATE_TAX_YEARS,
  TAX_YEAR_CURRENT,
] as const;

export type TaxYear = (typeof ALL_SUPPORTED_TAX_YEARS)[number];
export type BackdateTaxYear = (typeof BACKDATE_TAX_YEARS)[number];
export type Nation = 'rUK' | 'scotland';

export const GOV_UK = {
  incomeTaxRates: 'https://www.gov.uk/income-tax-rates',
  scottishIncomeTax: 'https://www.gov.uk/scottish-income-tax',
  pensionTaxRelief:
    'https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief',
  giftAid: 'https://www.gov.uk/donating-to-charity/gift-aid',
  taxFreeChildcare: 'https://www.gov.uk/tax-free-childcare',
  taxFreeChildcareEligibility:
    'https://www.gov.uk/tax-free-childcare/check-if-youre-eligible',
  taxFreeChildcareEligibilityBestStart:
    'https://beststartinlife.gov.uk/childcare-early-years-education/tax-free-childcare/eligibility/',
  freeChildcareEligibility:
    'https://www.gov.uk/free-childcare-if-working/check-youre-eligible',
  freeChildcareEligibilityBestStart:
    'https://beststartinlife.gov.uk/childcare-early-years-education/15-and-30-hours-support/working-families/eligibility/',
  adjustedNetIncome: 'https://www.gov.uk/guidance/adjusted-net-income',
  hicbc: 'https://www.gov.uk/child-benefit-tax-charge',
  childBenefitRates: 'https://www.gov.uk/child-benefit/what-youll-get',
  marriageAllowance: 'https://www.gov.uk/marriage-allowance',
  payeWfh: 'https://www.gov.uk/tax-relief-for-employees/working-at-home',
  uniformOverview:
    'https://www.gov.uk/tax-relief-for-employees/uniforms-work-clothing-and-tools',
  uniformJobList:
    'https://www.gov.uk/guidance/job-expenses-for-uniforms-work-clothing-and-tools',
  professionalFeesList3:
    'https://www.gov.uk/government/publications/professional-bodies-approved-for-tax-relief-list-3',
  payeMileage:
    'https://www.gov.uk/tax-relief-for-employees/vehicles-you-use-for-work',
  p87: 'https://www.gov.uk/guidance/claim-income-tax-relief-for-your-employment-expenses-p87',
  employeeTaxReliefHub: 'https://www.gov.uk/tax-relief-for-employees',
  tradingPropertyAllowances:
    'https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income',
  rentARoom: 'https://www.gov.uk/rent-room-in-your-home',
  simplifiedVehicles:
    'https://www.gov.uk/simpler-income-tax-simplified-expenses/vehicles',
  simplifiedWfh:
    'https://www.gov.uk/simpler-income-tax-simplified-expenses/working-from-home',
} as const;

export const PERSONAL_ALLOWANCE = {
  amount: 12_570,
  taperStartsAbove: 100_000,
  taperRate: { reduction: 1, income: 2 },
  fullyTaperedAt: 125_140,
} as const;

export const RUK_INCOME_TAX_2026_27 = {
  nation: 'rUK' as const,
  citation: GOV_UK.incomeTaxRates,
  personalAllowance: PERSONAL_ALLOWANCE.amount,
  bands: [
    { id: 'basic', from: 12_571, to: 50_270, rate: 0.2 },
    { id: 'higher', from: 50_271, to: 125_140, rate: 0.4 },
    { id: 'additional', from: 125_141, to: null, rate: 0.45 },
  ],
  basicRateBandWidth: 50_270 - 12_570,
  higherRateThreshold: 50_270,
  additionalRateThreshold: 125_140,
  basicRate: 0.2,
  higherRate: 0.4,
  additionalRate: 0.45,
  paTaperEffectiveMarginalRate: 0.6,
} as const;

export const SCOTLAND_INCOME_TAX_2026_27 = {
  nation: 'scotland' as const,
  citation: GOV_UK.scottishIncomeTax,
  personalAllowance: PERSONAL_ALLOWANCE.amount,
  bands: [
    { id: 'starter', from: 12_571, to: 16_537, rate: 0.19 },
    { id: 'basic', from: 16_538, to: 29_526, rate: 0.2 },
    { id: 'intermediate', from: 29_527, to: 43_662, rate: 0.21 },
    { id: 'higher', from: 43_663, to: 75_000, rate: 0.42 },
    { id: 'advanced', from: 75_001, to: 125_140, rate: 0.45 },
    { id: 'top', from: 125_141, to: null, rate: 0.48 },
  ],
  starterBandWidth: 16_537 - 12_570,
  basicBandWidth: 29_526 - 16_537,
  intermediateBandWidth: 43_662 - 29_526,
  higherBandWidth: 75_000 - 43_662,
  intermediateRateThreshold: 43_662,
  higherRateThreshold: 43_662,
  advancedRateThreshold: 75_000,
  topRateThreshold: 125_140,
  starterRate: 0.19,
  basicRate: 0.2,
  intermediateRate: 0.21,
  higherRate: 0.42,
  advancedRate: 0.45,
  topRate: 0.48,
} as const;

export const PENSION_TAX_RELIEF_2026_27 = {
  citation: GOV_UK.pensionTaxRelief,
  reliefAtSourceBasicRate: 0.2,
  earningsLimitFraction: 1,
  rasNetLimitOfEarnings: 0.8,
  rasNetIfNoEarnings: 2_880,
  extraClaimRuk: {
    higher: 0.2,
    additional: 0.25,
  },
  extraClaimScotland: {
    starter: 0,
    basic: 0,
    intermediate: 0.01,
    higher: 0.22,
    advanced: 0.25,
    top: 0.28,
  },
  govUkWorkedExample: {
    earnings: 60_270,
    rasContributionDiscussed: 12_000,
    extraReliefOn: 10_000,
    extraRate: 0.2,
  },
} as const;

export const GIFT_AID_2026_27 = {
  citation: GOV_UK.giftAid,
  charityGrossUpRate: 0.25,
  basicRate: 0.2,
  maxDonationMultipleOfTaxPaid: 4,
} as const;

export const CHILDCARE_2026_27 = {
  aniCliff: 100_000,
  taxFreeChildcare: {
    citation: GOV_UK.taxFreeChildcare,
    eligibilityCitation: GOV_UK.taxFreeChildcareEligibility,
    topUpPerEightPounds: 2,
    maxPerQuarterPerChild: 500,
    maxPerYearPerChild: 2_000,
    maxPerYearDisabledChild: 4_000,
  },
  fundedHoursWorkingParents: {
    citation: GOV_UK.freeChildcareEligibility,
    hoursPerWeek: 30,
    weeksPerYear: 38,
    nation: 'England',
    ages: '9 months to 4 years',
    universalHoursStillApply: 15,
  },
} as const;

export const HICBC_2026_27 = {
  citation: GOV_UK.hicbc,
  threshold: 60_000,
  fullChargeAt: 80_000,
  incomePerPercent: 200,
} as const;

export const CHILD_BENEFIT_WEEKLY_CURRENT = {
  citation: GOV_UK.childBenefitRates,
  eldestOrOnly: 27.05,
  additionalChild: 17.9,
  weeksPerYear: 52,
} as const;

export const MARRIAGE_ALLOWANCE = {
  citation: GOV_UK.marriageAllowance,
  transferAmount: 1_260,
  maxSavingPerYear: 252,
  lowerEarnerMustBeBelow: PERSONAL_ALLOWANCE.amount,
  recipientRukMaxIncome: 50_270,
  recipientScotlandMaxIncome: 43_662,
  recipientMinIncome: 12_571,
  backdateFrom: '2022-23' as const,
  backdateYears: BACKDATE_TAX_YEARS,
} as const;

export const PAYE_WFH = {
  citation: GOV_UK.payeWfh,
  weeklyFlatRate: 6,
  annualExpenseIf52Weeks: 312,
  currentYearClaimable: false,
  abolishedFrom: '2026-04-06',
  backdateYears: BACKDATE_TAX_YEARS,
} as const;

export const EMPLOYEE_EXPENSES_2026_27 = {
  defaultUniformFlatRate: 60,
  uniformCitation: GOV_UK.uniformOverview,
  uniformJobListCitation: GOV_UK.uniformJobList,
  professionalFeesCitation: GOV_UK.professionalFeesList3,
  mileageCitation: GOV_UK.payeMileage,
  p87Citation: GOV_UK.p87,
  hubCitation: GOV_UK.employeeTaxReliefHub,
  mileage: {
    carVanFirstBandMiles: 10_000,
    carVanFirstRate: 0.55,
    carVanThereafterRate: 0.25,
    motorcycleRate: 0.24,
    bicycleRate: 0.2,
  },
} as const;

export const TRADING_PROPERTY_ALLOWANCES = {
  citation: GOV_UK.tradingPropertyAllowances,
  tradingAllowance: 1_000,
  propertyAllowance: 1_000,
} as const;

export const RENT_A_ROOM = {
  citation: GOV_UK.rentARoom,
  threshold: 7_500,
  sharedThreshold: 3_750,
} as const;

export const SOLE_TRADER_SIMPLIFIED_2026_27 = {
  vehiclesCitation: GOV_UK.simplifiedVehicles,
  wfhCitation: GOV_UK.simplifiedWfh,
  mileage: {
    carVanFirstBandMiles: 10_000,
    carVanFirstRate: 0.55,
    carVanThereafterRate: 0.25,
    motorcycleRate: 0.24,
    workedExampleMiles: 11_000,
    workedExampleAmount: 5_750,
  },
  wfhMonthly: [
    { minHours: 25, maxHours: 50, amount: 10 },
    { minHours: 51, maxHours: 100, amount: 18 },
    { minHours: 101, maxHours: null, amount: 26 },
  ],
} as const;

/**
 * Backdate parameters that the verified source actually states.
 * Historical income-tax band tables are not in the source file, so they
 * are omitted rather than guessed.
 */
export const BACKDATE_PARAMETERS = {
  '2022-23': {
    personalAllowance: 12_570,
    marriageAllowanceTransfer: 1_260,
    marriageAllowanceMaxSaving: 252,
    hicbc: { threshold: 50_000, incomePerPercent: 100, fullChargeAt: 60_000 },
    payeWfhWeekly: 6,
    carVanMileageFirstRate: 0.45,
    carVanMileageThereafterRate: 0.25,
    carVanFirstBandMiles: 10_000,
  },
  '2023-24': {
    personalAllowance: 12_570,
    marriageAllowanceTransfer: 1_260,
    marriageAllowanceMaxSaving: 252,
    hicbc: { threshold: 50_000, incomePerPercent: 100, fullChargeAt: 60_000 },
    payeWfhWeekly: 6,
    carVanMileageFirstRate: 0.45,
    carVanMileageThereafterRate: 0.25,
    carVanFirstBandMiles: 10_000,
  },
  '2024-25': {
    personalAllowance: 12_570,
    marriageAllowanceTransfer: 1_260,
    marriageAllowanceMaxSaving: 252,
    hicbc: { threshold: 60_000, incomePerPercent: 200, fullChargeAt: 80_000 },
    payeWfhWeekly: 6,
    carVanMileageFirstRate: 0.45,
    carVanMileageThereafterRate: 0.25,
    carVanFirstBandMiles: 10_000,
  },
  '2025-26': {
    personalAllowance: 12_570,
    marriageAllowanceTransfer: 1_260,
    marriageAllowanceMaxSaving: 252,
    hicbc: { threshold: 60_000, incomePerPercent: 200, fullChargeAt: 80_000 },
    payeWfhWeekly: 6,
    carVanMileageFirstRate: 0.45,
    carVanMileageThereafterRate: 0.25,
    carVanFirstBandMiles: 10_000,
  },
} as const;

export const RATES_BY_TAX_YEAR = {
  '2026-27': {
    taxYear: TAX_YEAR_CURRENT,
    personalAllowance: PERSONAL_ALLOWANCE,
    ruk: RUK_INCOME_TAX_2026_27,
    scotland: SCOTLAND_INCOME_TAX_2026_27,
    pension: PENSION_TAX_RELIEF_2026_27,
    giftAid: GIFT_AID_2026_27,
    childcare: CHILDCARE_2026_27,
    hicbc: HICBC_2026_27,
    childBenefit: CHILD_BENEFIT_WEEKLY_CURRENT,
    marriageAllowance: MARRIAGE_ALLOWANCE,
    payeWfh: PAYE_WFH,
    employeeExpenses: EMPLOYEE_EXPENSES_2026_27,
    tradingProperty: TRADING_PROPERTY_ALLOWANCES,
    rentARoom: RENT_A_ROOM,
    soleTrader: SOLE_TRADER_SIMPLIFIED_2026_27,
  },
  ...BACKDATE_PARAMETERS,
} as const;

export const COMPLIANCE = {
  independentToolNotice:
    'Independent tool — Not affiliated with HMRC or the UK Government',
  diySelfClaimNotice:
    'This is a DIY self-claim helper. You claim any refund yourself on GOV.UK. No repayment agent is involved.',
  factualMathOnlyNotice:
    'Figures are factual tax-rule estimates only. This tool does not recommend pension providers, funds, or other regulated products.',
  notAffiliatedWithHmrcOrUkGovernment: true as const,
  diySelfClaimOnly: true as const,
  noFcaRegulatedAdvice: true as const,
} as const;
