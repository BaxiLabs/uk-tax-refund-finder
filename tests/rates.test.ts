import { describe, expect, it } from 'vitest';
import {
  BACKDATE_PARAMETERS,
  CHILD_BENEFIT_WEEKLY_CURRENT,
  EMPLOYEE_EXPENSES_2026_27,
  GOV_UK,
  HICBC_2026_27,
  MARRIAGE_ALLOWANCE,
  PAYE_WFH,
  PERSONAL_ALLOWANCE,
  RATES_BY_TAX_YEAR,
  RENT_A_ROOM,
  RUK_INCOME_TAX_2026_27,
  SCOTLAND_INCOME_TAX_2026_27,
  SOLE_TRADER_SIMPLIFIED_2026_27,
  TRADING_PROPERTY_ALLOWANCES,
} from '../src/data/rates-2026-27';

describe('verified 2026-27 rates data', () => {
  it('encodes rUK and Scottish bands from the verified source', () => {
    expect(PERSONAL_ALLOWANCE.amount).toBe(12_570);
    expect(RUK_INCOME_TAX_2026_27.higherRateThreshold).toBe(50_270);
    expect(RUK_INCOME_TAX_2026_27.additionalRateThreshold).toBe(125_140);
    expect(SCOTLAND_INCOME_TAX_2026_27.intermediateRateThreshold).toBe(43_662);
    expect(SCOTLAND_INCOME_TAX_2026_27.advancedRateThreshold).toBe(75_000);
    expect(SCOTLAND_INCOME_TAX_2026_27.topRate).toBe(0.48);
  });

  it('encodes HICBC, Child Benefit, Marriage Allowance and WFH rules', () => {
    expect(HICBC_2026_27.threshold).toBe(60_000);
    expect(HICBC_2026_27.fullChargeAt).toBe(80_000);
    expect(CHILD_BENEFIT_WEEKLY_CURRENT.eldestOrOnly).toBe(27.05);
    expect(CHILD_BENEFIT_WEEKLY_CURRENT.additionalChild).toBe(17.9);
    expect(MARRIAGE_ALLOWANCE.transferAmount).toBe(1_260);
    expect(MARRIAGE_ALLOWANCE.maxSavingPerYear).toBe(252);
    expect(PAYE_WFH.currentYearClaimable).toBe(false);
    expect(PAYE_WFH.weeklyFlatRate).toBe(6);
  });

  it('encodes 2026-27 mileage, allowances and Rent a Room', () => {
    expect(EMPLOYEE_EXPENSES_2026_27.mileage.carVanFirstRate).toBe(0.55);
    expect(EMPLOYEE_EXPENSES_2026_27.mileage.carVanThereafterRate).toBe(0.25);
    expect(SOLE_TRADER_SIMPLIFIED_2026_27.mileage.workedExampleAmount).toBe(5_750);
    expect(TRADING_PROPERTY_ALLOWANCES.tradingAllowance).toBe(1_000);
    expect(RENT_A_ROOM.threshold).toBe(7_500);
    expect(RENT_A_ROOM.sharedThreshold).toBe(3_750);
  });

  it('versions backdate years and keeps official gov.uk citations', () => {
    expect(BACKDATE_PARAMETERS['2022-23'].hicbc.threshold).toBe(50_000);
    expect(BACKDATE_PARAMETERS['2024-25'].hicbc.threshold).toBe(60_000);
    expect(BACKDATE_PARAMETERS['2025-26'].carVanMileageFirstRate).toBe(0.45);
    expect(RATES_BY_TAX_YEAR['2026-27'].taxYear).toBe('2026-27');
    for (const url of Object.values(GOV_UK)) {
      expect(url.startsWith('https://')).toBe(true);
      expect(url.includes('gov.uk')).toBe(true);
    }
  });
});
