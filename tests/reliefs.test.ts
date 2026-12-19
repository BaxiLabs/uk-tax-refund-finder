import { describe, expect, it } from 'vitest';
import { giftAidGrossGbp, pensionGrossGbp } from '../src/engine/ani';
import { calculateGiftAidRelief } from '../src/engine/gift-aid';
import { annualChildBenefitGbp, hicbcChargeRate } from '../src/engine/hicbc';
import { calculateIncomeTax, personalAllowanceFromAni } from '../src/engine/income-tax';
import { approvedMileageAmountGbp } from '../src/engine/mileage';
import { calculateMarriageAllowance } from '../src/engine/marriage-allowance';
import { calculatePensionRelief } from '../src/engine/pension';
import { runTaxCheckup } from '../src/engine/checkup';
import { calculatePayeWfhRelief } from '../src/engine/wfh';
import { soleTraderWfhMonthlyAmount } from '../src/engine/sole-trader';
import { GOV_UK } from '../src/data/rates-2026-27';

function taxFor(income: number, nation: 'rUK' | 'scotland' = 'rUK') {
  const pa = personalAllowanceFromAni(income);
  return calculateIncomeTax({
    totalIncomeGbp: income,
    personalAllowanceGbp: pa,
    nation,
  });
}

describe('pension tax relief', () => {
  it('matches the GOV.UK worked example: £60,270 earnings and £12,000 RAS gives extra 20% on £10,000', () => {
    const result = calculatePensionRelief({
      pension: { scheme: 'relief_at_source', grossContributionGbp: 12_000 },
      earningsGbp: 60_270,
      computation: taxFor(60_270),
    });
    expect(result.matched).toBe(true);
    expect(result.estimatedSavingGbp).toBe(2_000);
    expect(result.govUkUrl).toBe(GOV_UK.pensionTaxRelief);
  });

  it('returns £0 extra for a Net Pay scheme', () => {
    const result = calculatePensionRelief({
      pension: { scheme: 'net_pay', grossContributionGbp: 12_000 },
      earningsGbp: 60_270,
      computation: taxFor(60_270),
    });
    expect(result.estimatedSavingGbp).toBe(0);
    expect(result.matched).toBe(false);
  });

  it('gives rUK additional-rate extra relief of 25%', () => {
    const result = calculatePensionRelief({
      pension: { scheme: 'relief_at_source', grossContributionGbp: 4_000 },
      earningsGbp: 150_000,
      computation: taxFor(150_000),
    });
    expect(result.estimatedSavingGbp).toBe(1_000);
  });

  it('gives Scottish intermediate extra relief of 1%', () => {
    const result = calculatePensionRelief({
      pension: { scheme: 'relief_at_source', grossContributionGbp: 1_000 },
      earningsGbp: 35_000,
      computation: taxFor(35_000, 'scotland'),
    });
    expect(result.estimatedSavingGbp).toBe(10);
  });

  it('gives Scottish higher-rate extra relief of 22%', () => {
    const result = calculatePensionRelief({
      pension: { scheme: 'relief_at_source', grossContributionGbp: 1_000 },
      earningsGbp: 50_000,
      computation: taxFor(50_000, 'scotland'),
    });
    expect(result.estimatedSavingGbp).toBe(220);
  });

  it('gives Scottish advanced extra relief of 25% and top-rate extra relief of 28%', () => {
    const advanced = calculatePensionRelief({
      pension: { scheme: 'relief_at_source', grossContributionGbp: 1_000 },
      earningsGbp: 80_000,
      computation: taxFor(80_000, 'scotland'),
    });
    const top = calculatePensionRelief({
      pension: { scheme: 'relief_at_source', grossContributionGbp: 1_000 },
      earningsGbp: 150_000,
      computation: taxFor(150_000, 'scotland'),
    });
    expect(advanced.estimatedSavingGbp).toBe(250);
    expect(top.estimatedSavingGbp).toBe(280);
  });

  it('gives no extra claim for a Scottish starter-rate taxpayer', () => {
    const result = calculatePensionRelief({
      pension: { scheme: 'relief_at_source', grossContributionGbp: 1_000 },
      earningsGbp: 15_000,
      computation: taxFor(15_000, 'scotland'),
    });
    expect(result.estimatedSavingGbp).toBe(0);
  });

  it('grosses up a Relief at Source net contribution by 20%', () => {
    expect(
      pensionGrossGbp({ scheme: 'relief_at_source', netContributionGbp: 80 }),
    ).toBe(100);
  });
});

describe('Gift Aid', () => {
  it('lets a 40% rUK taxpayer reclaim £25 on a £100 donation', () => {
    expect(giftAidGrossGbp(100)).toBe(125);
    const result = calculateGiftAidRelief({
      giftAid: { netDonationsGbp: 100 },
      computation: taxFor(60_000),
    });
    expect(result.estimatedSavingGbp).toBe(25);
    expect(result.claimMethods).toContain('Self Assessment');
  });

  it('uses Scottish rates on the grossed-up donation', () => {
    const intermediate = calculateGiftAidRelief({
      giftAid: { netDonationsGbp: 100 },
      computation: taxFor(35_000, 'scotland'),
    });
    const higher = calculateGiftAidRelief({
      giftAid: { netDonationsGbp: 100 },
      computation: taxFor(50_000, 'scotland'),
    });
    expect(intermediate.estimatedSavingGbp).toBe(1.25);
    expect(higher.estimatedSavingGbp).toBe(27.5);
  });

  it('returns £0 for a basic-rate taxpayer', () => {
    const result = calculateGiftAidRelief({
      giftAid: { netDonationsGbp: 100 },
      computation: taxFor(30_000),
    });
    expect(result.estimatedSavingGbp).toBe(0);
  });
});

describe('HICBC', () => {
  it('uses verified weekly Child Benefit rates', () => {
    expect(annualChildBenefitGbp(1)).toBe(1_406.6);
    expect(annualChildBenefitGbp(2)).toBe(2_337.4);
  });

  it('charges nothing at £60,000 and 1% at £60,200', () => {
    expect(hicbcChargeRate(60_000)).toBe(0);
    expect(hicbcChargeRate(60_200)).toBe(0.01);
  });

  it('applies a partial clawback at £75,000 and a full clawback at £80,000', () => {
    expect(hicbcChargeRate(75_000)).toBe(0.75);
    expect(hicbcChargeRate(80_000)).toBe(1);
    expect(hicbcChargeRate(150_000)).toBe(1);

    const partial = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 75_000,
      childBenefit: { claiming: true, children: 1 },
    });
    const full = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 80_000,
      childBenefit: { claiming: true, children: 1 },
    });
    const partialItem = partial.breakdown.find((item) => item.id === 'hicbc');
    const fullItem = full.breakdown.find((item) => item.id === 'hicbc');
    expect(partialItem?.matched).toBe(true);
    expect(partialItem?.mathSteps.find((step) => step.label === 'Estimated charge')?.valueGbp).toBe(1_054.95);
    expect(fullItem?.mathSteps.find((step) => step.label === 'Estimated charge')?.valueGbp).toBe(1_406.6);
  });
});

describe('Marriage Allowance', () => {
  it('gives up to £252 in the current year and £1,008 for the four-year backdate', () => {
    const result = calculateMarriageAllowance({
      userNation: 'rUK',
      marriage: {
        marriedOrCivilPartnership: true,
        userGrossIncomeGbp: 8_000,
        partnerGrossIncomeGbp: 30_000,
      },
    });
    expect(result.matched).toBe(true);
    expect(result.estimatedSavingGbp).toBe(1_260);
    expect(result.applicableTaxYears).toEqual([
      '2026-27',
      '2022-23',
      '2023-24',
      '2024-25',
      '2025-26',
    ]);
  });

  it('rejects a Scottish recipient above £43,662 and a rUK recipient above £50,270', () => {
    const scotland = calculateMarriageAllowance({
      userNation: 'scotland',
      marriage: {
        marriedOrCivilPartnership: true,
        userGrossIncomeGbp: 8_000,
        partnerGrossIncomeGbp: 43_663,
        partnerNation: 'scotland',
      },
    });
    const ruk = calculateMarriageAllowance({
      userNation: 'rUK',
      marriage: {
        marriedOrCivilPartnership: true,
        userGrossIncomeGbp: 8_000,
        partnerGrossIncomeGbp: 50_271,
      },
    });
    expect(scotland.estimatedSavingGbp).toBe(0);
    expect(ruk.estimatedSavingGbp).toBe(0);
  });

  it('allows a Scottish recipient at the £43,662 intermediate-rate boundary', () => {
    const result = calculateMarriageAllowance({
      userNation: 'scotland',
      marriage: {
        marriedOrCivilPartnership: true,
        userGrossIncomeGbp: 8_000,
        partnerGrossIncomeGbp: 43_662,
        partnerNation: 'scotland',
      },
    });
    expect(result.estimatedSavingGbp).toBeGreaterThan(0);
  });
});

describe('PAYE working from home', () => {
  it('returns £0 for 2026-27 and backdates four eligible years at 20%', () => {
    const result = calculatePayeWfhRelief({
      nation: 'rUK',
      currentIncomeGbp: 30_000,
      wfh: {
        requiredToWorkFromHome: true,
        hasEvidenceOfRequirement: true,
      },
    });
    expect(result.mathSteps[0]?.valueGbp).toBe(0);
    expect(result.estimatedSavingGbp).toBe(249.6);
    expect(result.applicableTaxYears).toEqual([
      '2022-23',
      '2023-24',
      '2024-25',
      '2025-26',
    ]);
  });

  it('returns £0 when the job did not require WFH or evidence is missing', () => {
    const chosen = calculatePayeWfhRelief({
      nation: 'rUK',
      currentIncomeGbp: 30_000,
      wfh: {
        requiredToWorkFromHome: false,
        hasEvidenceOfRequirement: true,
      },
    });
    const noEvidence = calculatePayeWfhRelief({
      nation: 'rUK',
      currentIncomeGbp: 30_000,
      wfh: {
        requiredToWorkFromHome: true,
        hasEvidenceOfRequirement: false,
      },
    });
    expect(chosen.estimatedSavingGbp).toBe(0);
    expect(noEvidence.estimatedSavingGbp).toBe(0);
  });
});

describe('mileage', () => {
  it('splits PAYE car mileage at 10,000 miles using 55p then 25p', () => {
    expect(
      approvedMileageAmountGbp({
        vehicle: 'car_van',
        businessMiles: 10_000,
        schedule: 'paye-2026-27',
      }),
    ).toBe(5_500);
    expect(
      approvedMileageAmountGbp({
        vehicle: 'car_van',
        businessMiles: 11_000,
        schedule: 'paye-2026-27',
      }),
    ).toBe(5_750);
  });

  it('matches the GOV.UK sole-trader 11,000 mile example of £5,750', () => {
    expect(
      approvedMileageAmountGbp({
        vehicle: 'car_van',
        businessMiles: 11_000,
        schedule: 'sole-trader-2026-27',
      }),
    ).toBe(5_750);
  });

  it('uses 24p for motorcycles and 20p for PAYE bicycles', () => {
    expect(
      approvedMileageAmountGbp({
        vehicle: 'motorcycle',
        businessMiles: 100,
        schedule: 'paye-2026-27',
      }),
    ).toBe(24);
    expect(
      approvedMileageAmountGbp({
        vehicle: 'bicycle',
        businessMiles: 100,
        schedule: 'paye-2026-27',
      }),
    ).toBe(20);
  });
});

describe('sole-trader WFH flat rates', () => {
  it('uses the verified monthly bands', () => {
    expect(soleTraderWfhMonthlyAmount(24)).toBe(0);
    expect(soleTraderWfhMonthlyAmount(25)).toBe(10);
    expect(soleTraderWfhMonthlyAmount(51)).toBe(18);
    expect(soleTraderWfhMonthlyAmount(101)).toBe(26);
  });
});
