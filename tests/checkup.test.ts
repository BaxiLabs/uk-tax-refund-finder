import { describe, expect, it } from 'vitest';
import { COMPLIANCE, GOV_UK } from '../src/data/rates-2026-27';
import { runTaxCheckup } from '../src/engine/checkup';

const BOUNDARIES = [
  12_570, 43_662, 50_270, 60_000, 75_000, 80_000, 100_000, 125_140, 150_000,
];

describe('runTaxCheckup', () => {
  it.each(BOUNDARIES)('runs for rUK and Scotland at £%s', (income) => {
    for (const nation of ['rUK', 'scotland'] as const) {
      const result = runTaxCheckup({
        nation,
        employmentIncomeGbp: income,
      });
      expect(result.nation).toBe(nation);
      expect(result.taxYear).toBe('2026-27');
      expect(result.adjustedNetIncomeGbp).toBe(income);
      expect(result.breakdown.length).toBeGreaterThanOrEqual(10);
      expect(result.compliance.independentToolNotice).toBe(
        COMPLIANCE.independentToolNotice,
      );
    }
  });

  it('returns a zero-saving summary for empty optional inputs', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
    });
    expect(result.summary.totalEstimatedSavingGbp).toBe(0);
    expect(result.summary.totalAtStakeGbp).toBe(0);
    expect(result.compliance.diySelfClaimOnly).toBe(true);
    expect(result.compliance.notAffiliatedWithHmrcOrUkGovernment).toBe(true);
    expect(result.compliance.independentToolNotice).toContain(
      'Not affiliated with HMRC or the UK Government',
    );
  });

  it('reduces ANI by grossed-up Gift Aid and gross pension contributions', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 110_000,
      giftAid: { netDonationsGbp: 800 },
      pension: { scheme: 'relief_at_source', netContributionGbp: 8_000 },
    });
    // Gift Aid gross = 1,000; RAS gross = 10,000; ANI = 99,000
    expect(result.adjustedNetIncomeGbp).toBe(99_000);
    expect(result.personalAllowanceGbp).toBe(12_570);
  });

  it('flags the £100,000 taper and childcare cliff', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 110_000,
      childcare: {
        children: 1,
        usesTaxFreeChildcare: true,
        usesThirtyHoursFundedChildcare: true,
      },
    });
    const taper = result.breakdown.find((item) => item.id === 'personal-allowance-taper');
    const cliff = result.breakdown.find((item) => item.id === 'childcare-ani-cliff');
    expect(taper?.matched).toBe(true);
    expect(result.personalAllowanceGbp).toBe(7_570);
    expect(taper?.estimatedSavingGbp).toBe(0);
    expect(taper?.amountAtStakeGbp).toBe(2_000);
    expect(cliff?.matched).toBe(true);
    expect(cliff?.estimatedSavingGbp).toBe(0);
    expect(cliff?.amountAtStakeGbp).toBe(2_000);
    expect(result.summary.totalEstimatedSavingGbp).toBe(0);
    expect(result.summary.totalAtStakeGbp).toBe(4_000);
    expect(cliff?.govUkUrl).toBe(GOV_UK.taxFreeChildcareEligibility);
    expect(cliff?.additionalUrls).toContain(GOV_UK.freeChildcareEligibility);
  });

  it('does not flag the childcare cliff at £100,000 ANI', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 100_000,
      childcare: { children: 2, disabledChildren: 1 },
    });
    const cliff = result.breakdown.find((item) => item.id === 'childcare-ani-cliff');
    expect(cliff?.matched).toBe(false);
  });

  it('enforces Property Allowance and Rent-a-Room mutual exclusion', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
      property: { grossGbp: 4_000, expensesGbp: 200 },
      rentARoom: { grossGbp: 6_000 },
    });
    const property = result.breakdown.find((item) => item.id === 'property-allowance');
    const rent = result.breakdown.find((item) => item.id === 'rent-a-room');
    expect(rent?.matched).toBe(true);
    expect(property?.matched).toBe(false);
    expect(property?.estimatedSavingGbp).toBe(0);
    expect(property?.mathSteps[0]?.expression).toMatch(/Rent a Room/);
  });

  it('uses the £3,750 Rent a Room threshold when income is shared', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
      rentARoom: { grossGbp: 3_750, incomeShared: true },
    });
    const rent = result.breakdown.find((item) => item.id === 'rent-a-room');
    expect(rent?.matched).toBe(true);
    expect(
      rent?.mathSteps.find((step) => step.label === 'Tax-free threshold')?.valueGbp,
    ).toBe(3_750);
  });

  it('applies the £1,000 trading allowance', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
      trading: { grossGbp: 1_000 },
    });
    const trading = result.breakdown.find((item) => item.id === 'trading-allowance');
    expect(trading?.matched).toBe(true);
    expect(trading?.govUkUrl).toBe(GOV_UK.tradingPropertyAllowances);
  });

  it('claims PAYE mileage shortfall after employer reimbursement', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
      employeeExpenses: {
        mileage: {
          vehicle: 'car_van',
          businessMiles: 11_000,
          employerReimbursementGbp: 250,
        },
      },
    });
    const mileage = result.breakdown.find((item) => item.id === 'paye-mileage');
    expect(mileage?.matched).toBe(true);
    // £5,750 − £250 = £5,500 shortfall × 20% = £1,100
    expect(mileage?.estimatedSavingGbp).toBe(1_100);
  });

  it('uses the £60 default uniform flat rate and List 3 fees', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
      employeeExpenses: {
        claimsUniformFlatRate: true,
        professionalFeesGbp: 200,
      },
    });
    const uniform = result.breakdown.find((item) => item.id === 'uniform-flat-rate');
    const fees = result.breakdown.find((item) => item.id === 'professional-fees');
    expect(uniform?.estimatedSavingGbp).toBe(12);
    expect(fees?.estimatedSavingGbp).toBe(40);
    expect(fees?.govUkUrl).toBe(GOV_UK.professionalFeesList3);
  });

  it('computes sole-trader simplified expenses and blocks mileage after capital allowances', () => {
    const allowed = runTaxCheckup({
      nation: 'rUK',
      selfEmploymentProfitGbp: 30_000,
      soleTrader: {
        mileage: { vehicle: 'car_van', businessMiles: 11_000 },
        wfhHoursPerMonth: 101,
        wfhMonths: 12,
      },
    });
    const blocked = runTaxCheckup({
      nation: 'rUK',
      selfEmploymentProfitGbp: 30_000,
      soleTrader: {
        mileage: { vehicle: 'car_van', businessMiles: 11_000 },
        claimedCapitalAllowancesOnVehicle: true,
      },
    });
    const allowedItem = allowed.breakdown.find(
      (item) => item.id === 'sole-trader-simplified-expenses',
    );
    const blockedItem = blocked.breakdown.find(
      (item) => item.id === 'sole-trader-simplified-expenses',
    );
    // £5,750 + £26 × 12 = £6,062 × 20% = £1,212.40
    expect(allowedItem?.estimatedSavingGbp).toBe(1_212.4);
    expect(blockedItem?.estimatedSavingGbp).toBe(0);
  });

  it('cites a gov.uk URL on every breakdown item', () => {
    const result = runTaxCheckup({
      nation: 'scotland',
      employmentIncomeGbp: 60_000,
    });
    for (const item of result.breakdown) {
      expect(item.govUkUrl.startsWith('https://www.gov.uk/') || item.govUkUrl.startsWith('https://www.gov.uk')).toBe(true);
      expect(item.govUkUrl).toMatch(/^https:\/\/(www\.)?gov\.uk\//);
    }
  });

  it('includes Marriage Allowance and WFH backdates in a full eligible checkup', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
      marriageAllowance: {
        marriedOrCivilPartnership: true,
        userGrossIncomeGbp: 30_000,
        partnerGrossIncomeGbp: 8_000,
      },
      payeWfh: {
        requiredToWorkFromHome: true,
        hasEvidenceOfRequirement: true,
      },
    });
    expect(result.summary.titles).toContain('Marriage Allowance');
    expect(result.summary.titles).toContain('PAYE working-from-home relief');
    expect(result.summary.totalEstimatedSavingGbp).toBeGreaterThan(1_260);
  });
});
