import { describe, expect, it } from 'vitest';
import {
  calculateIncomeTax,
  effectiveMarginalTaxRate,
  personalAllowanceFromAni,
} from '../src/engine/income-tax';

const BOUNDARIES = [
  12_570, 43_662, 50_270, 60_000, 75_000, 80_000, 100_000, 125_140, 150_000,
];

describe('Personal Allowance taper', () => {
  it('keeps the full allowance at and below £100,000 ANI', () => {
    expect(personalAllowanceFromAni(0)).toBe(12_570);
    expect(personalAllowanceFromAni(12_570)).toBe(12_570);
    expect(personalAllowanceFromAni(100_000)).toBe(12_570);
  });

  it('withdraws £1 for every £2 over £100,000 and reaches zero at £125,140', () => {
    expect(personalAllowanceFromAni(100_002)).toBe(12_569);
    expect(personalAllowanceFromAni(110_000)).toBe(7_570);
    expect(personalAllowanceFromAni(125_140)).toBe(0);
    expect(personalAllowanceFromAni(150_000)).toBe(0);
  });
});

describe('rUK 2026-27 income tax boundaries', () => {
  it.each(BOUNDARIES)('computes a finite tax figure at £%s', (income) => {
    const pa = personalAllowanceFromAni(income);
    const tax = calculateIncomeTax({
      totalIncomeGbp: income,
      personalAllowanceGbp: pa,
      nation: 'rUK',
    });
    expect(tax.incomeTaxGbp).toBeGreaterThanOrEqual(0);
    expect(tax.taxableIncomeGbp).toBe(Math.max(0, income - pa));
  });

  it('charges no tax at the Personal Allowance', () => {
    const tax = calculateIncomeTax({
      totalIncomeGbp: 12_570,
      personalAllowanceGbp: 12_570,
      nation: 'rUK',
    });
    expect(tax.incomeTaxGbp).toBe(0);
  });

  it('taxes the basic-rate band at 20% up to £50,270', () => {
    const tax = calculateIncomeTax({
      totalIncomeGbp: 50_270,
      personalAllowanceGbp: 12_570,
      nation: 'rUK',
    });
    expect(tax.incomeTaxGbp).toBe(7_540);
    expect(tax.slices.find((slice) => slice.id === 'higher')?.amountGbp).toBe(0);
  });

  it('starts higher-rate tax at £50,271', () => {
    const tax = calculateIncomeTax({
      totalIncomeGbp: 50_271,
      personalAllowanceGbp: 12_570,
      nation: 'rUK',
    });
    expect(tax.slices.find((slice) => slice.id === 'higher')?.amountGbp).toBe(1);
    expect(tax.incomeTaxGbp).toBe(7_540.4);
  });

  it('uses a 60% effective marginal rate inside the rUK taper band', () => {
    const rate = effectiveMarginalTaxRate({
      totalIncomeGbp: 110_000,
      adjustedNetIncomeGbp: 110_000,
      nation: 'rUK',
    });
    expect(rate).toBe(0.6);
  });

  it('uses 45% above £125,140', () => {
    const rate = effectiveMarginalTaxRate({
      totalIncomeGbp: 150_000,
      adjustedNetIncomeGbp: 150_000,
      nation: 'rUK',
    });
    expect(rate).toBe(0.45);
  });
});

describe('Scotland 2026-27 income tax boundaries', () => {
  it.each(BOUNDARIES)('computes a finite tax figure at £%s', (income) => {
    const pa = personalAllowanceFromAni(income);
    const tax = calculateIncomeTax({
      totalIncomeGbp: income,
      personalAllowanceGbp: pa,
      nation: 'scotland',
    });
    expect(tax.incomeTaxGbp).toBeGreaterThanOrEqual(0);
  });

  it('applies the starter rate between £12,571 and £16,537', () => {
    const tax = calculateIncomeTax({
      totalIncomeGbp: 16_537,
      personalAllowanceGbp: 12_570,
      nation: 'scotland',
    });
    expect(tax.slices.find((slice) => slice.id === 'starter')?.amountGbp).toBe(3_967);
    expect(tax.incomeTaxGbp).toBe(753.73);
  });

  it('starts the Scottish higher rate above £43,662', () => {
    const atThreshold = calculateIncomeTax({
      totalIncomeGbp: 43_662,
      personalAllowanceGbp: 12_570,
      nation: 'scotland',
    });
    const above = calculateIncomeTax({
      totalIncomeGbp: 43_663,
      personalAllowanceGbp: 12_570,
      nation: 'scotland',
    });
    expect(atThreshold.slices.find((slice) => slice.id === 'higher')?.amountGbp).toBe(0);
    expect(above.slices.find((slice) => slice.id === 'higher')?.amountGbp).toBe(1);
  });

  it('starts the advanced rate above £75,000', () => {
    const atThreshold = calculateIncomeTax({
      totalIncomeGbp: 75_000,
      personalAllowanceGbp: 12_570,
      nation: 'scotland',
    });
    const above = calculateIncomeTax({
      totalIncomeGbp: 75_001,
      personalAllowanceGbp: 12_570,
      nation: 'scotland',
    });
    expect(atThreshold.slices.find((slice) => slice.id === 'advanced')?.amountGbp).toBe(0);
    expect(above.slices.find((slice) => slice.id === 'advanced')?.amountGbp).toBe(1);
  });

  it('uses the 48% top rate above £125,140', () => {
    const rate = effectiveMarginalTaxRate({
      totalIncomeGbp: 150_000,
      adjustedNetIncomeGbp: 150_000,
      nation: 'scotland',
    });
    expect(rate).toBe(0.48);
  });

  it('differs from rUK at £50,270 because Scotland is already in the higher-rate band', () => {
    const ruk = calculateIncomeTax({
      totalIncomeGbp: 50_270,
      personalAllowanceGbp: 12_570,
      nation: 'rUK',
    });
    const scotland = calculateIncomeTax({
      totalIncomeGbp: 50_270,
      personalAllowanceGbp: 12_570,
      nation: 'scotland',
    });
    expect(scotland.incomeTaxGbp).toBeGreaterThan(ruk.incomeTaxGbp);
  });
});
