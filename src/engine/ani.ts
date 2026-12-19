import { PENSION_TAX_RELIEF_2026_27 } from '../data/rates-2026-27';
import { gbp, nonNegative } from './money';
import type { PensionInput, TaxCheckupInput } from './types';

export function giftAidGrossGbp(netDonationsGbp: number): number {
  return gbp(nonNegative(netDonationsGbp) * (1 + 0.25));
}

export function pensionGrossGbp(pension: PensionInput | undefined): number {
  if (!pension || pension.scheme === 'none') {
    return 0;
  }
  if (pension.grossContributionGbp !== undefined) {
    return gbp(nonNegative(pension.grossContributionGbp));
  }
  const net = nonNegative(pension.netContributionGbp);
  if (pension.scheme === 'relief_at_source') {
    return gbp(net / (1 - PENSION_TAX_RELIEF_2026_27.reliefAtSourceBasicRate));
  }
  return gbp(net);
}

export function totalTaxableIncomeGbp(input: TaxCheckupInput): number {
  const employment = nonNegative(input.employmentIncomeGbp);
  const selfEmployment = nonNegative(input.selfEmploymentProfitGbp);
  const property = nonNegative(input.propertyIncomeGbp);
  const other = nonNegative(input.otherTaxableIncomeGbp);
  const trading = nonNegative(input.trading?.grossGbp);
  const rentARoom = nonNegative(input.rentARoom?.grossGbp);

  let income = employment + selfEmployment + property + other;

  if (input.trading && input.selfEmploymentProfitGbp === undefined) {
    income += trading;
  }
  if (input.rentARoom && input.propertyIncomeGbp === undefined) {
    income += rentARoom;
  }

  const pensionGross = pensionGrossGbp(input.pension);
  if (input.pension?.scheme === 'net_pay') {
    income = Math.max(0, income - pensionGross);
  }

  return gbp(income);
}

export function adjustedNetIncomeGbp(input: TaxCheckupInput): number {
  const grossIncomeBeforeNetPay =
    nonNegative(input.employmentIncomeGbp) +
    nonNegative(input.selfEmploymentProfitGbp) +
    nonNegative(input.propertyIncomeGbp) +
    nonNegative(input.otherTaxableIncomeGbp) +
    (input.trading && input.selfEmploymentProfitGbp === undefined
      ? nonNegative(input.trading.grossGbp)
      : 0) +
    (input.rentARoom && input.propertyIncomeGbp === undefined
      ? nonNegative(input.rentARoom.grossGbp)
      : 0);

  const losses = nonNegative(input.tradingLossesGbp);
  const giftAidGross = giftAidGrossGbp(input.giftAid?.netDonationsGbp ?? 0);
  const pensionGross = pensionGrossGbp(input.pension);

  return gbp(
    Math.max(0, grossIncomeBeforeNetPay - losses - giftAidGross - pensionGross),
  );
}

export function aniMathSteps(input: TaxCheckupInput): {
  totalIncomeBeforeReliefsGbp: number;
  giftAidGrossGbp: number;
  pensionGrossGbp: number;
  tradingLossesGbp: number;
  adjustedNetIncomeGbp: number;
} {
  const giftAidGross = giftAidGrossGbp(input.giftAid?.netDonationsGbp ?? 0);
  const pensionGross = pensionGrossGbp(input.pension);
  const tradingLossesGbp = nonNegative(input.tradingLossesGbp);
  const ani = adjustedNetIncomeGbp(input);
  const totalIncomeBeforeReliefsGbp = gbp(
    ani + tradingLossesGbp + giftAidGross + pensionGross,
  );
  return {
    totalIncomeBeforeReliefsGbp,
    giftAidGrossGbp: giftAidGross,
    pensionGrossGbp: pensionGross,
    tradingLossesGbp,
    adjustedNetIncomeGbp: ani,
  };
}
