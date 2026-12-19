import { COMPLIANCE, GOV_UK } from '../data/rates-2026-27';
import { STORE_PRODUCTS } from '../purchases/products';

export const LEGAL_PRIVACY = {
  title: 'Privacy',
  localProcessing:
    '100% local on-device processing. Your salary, tax answers, checklist ticks, and unlock state stay on this phone.',
  neverLeaves:
    'Salary and tax answers never leave your phone. This app does not require an account.',
  noSale:
    'No personal data is sold or transmitted to our servers. We do not run analytics that collect your tax figures.',
} as const;

export const LEGAL_TERMS = {
  title: 'Terms',
  diy: COMPLIANCE.diySelfClaimNotice,
  unlockOnly:
    'A purchase unlocks the calculation breakdown, GOV.UK figures, and claim checklist. It does not submit a claim or take a percentage of any refund.',
} as const;

export const LEGAL_DISCLAIMER = {
  title: 'Compliance',
  independent: COMPLIANCE.independentToolNotice,
  diy: COMPLIANCE.diySelfClaimNotice,
  mathOnly: COMPLIANCE.factualMathOnlyNotice,
  notAdvice:
    'This is factual tax-rule math only. It is not FCA-regulated financial advice or tax advice.',
} as const;

export const LEGAL_PURCHASES = {
  title: 'Purchases and restore',
  billing:
    'The 2026/27 Tax Pack and Annual Tax Pass are billed by Apple or Google through your App Store or Google Play account.',
  taxPack: `${STORE_PRODUCTS[0]?.title ?? '2026/27 Tax Pack'}: ${STORE_PRODUCTS[0]?.priceLabel ?? '£14.99'} one-time.`,
  annualPass: `${STORE_PRODUCTS[1]?.title ?? 'Annual Tax Pass'}: ${STORE_PRODUCTS[1]?.priceLabel ?? '£19.99'} per year.`,
  restore:
    'If you already paid, use Restore Purchases to unlock the claim pack on this device.',
} as const;

export const OFFICIAL_GOV_UK_LINKS = [
  { label: 'Income Tax rates and allowances', url: GOV_UK.incomeTaxRates },
  { label: 'Marriage Allowance', url: GOV_UK.marriageAllowance },
  { label: 'Tax relief for employees', url: GOV_UK.employeeTaxReliefHub },
  { label: 'Claim employment expenses (P87)', url: GOV_UK.p87 },
] as const;
