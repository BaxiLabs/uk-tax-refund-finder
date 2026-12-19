import { describe, expect, it } from 'vitest';
import { annualChildBenefitGbp } from '../src/engine/hicbc';
import { gbp } from '../src/engine/money';
import { personalAllowanceFromAni } from '../src/engine/income-tax';
import { mapQuizAnswersToInput } from '../src/quiz/mapToInput';
import type { QuizAnswers } from '../src/quiz/types';
import {
  applyAnswerPatch,
  checkupFromAnswers,
} from '../src/state/quizSession';
import { parseGbpInput } from '../src/ui/format';
import { resultsHeroCopy, typicalRebateFirmFeeGbp } from '../src/ui/resultsHero';

function runPersona(answers: QuizAnswers) {
  return checkupFromAnswers(answers);
}

describe('realistic UK checkup personas', () => {
  it('persona 1: £110k PAYE + 2 kids + Child Benefit + TFC stakes PA taper, childcare cliff and HICBC', () => {
    const answers: QuizAnswers = {
      employmentType: 'paye',
      nation: 'rUK',
      employmentIncomeGbp: 110_000,
      hasChildren: true,
      childrenCount: 2,
      claimingChildBenefit: true,
      usesTaxFreeChildcare: true,
      usesThirtyHoursFundedChildcare: true,
      marriedOrCivilPartnership: false,
      wfhRequired: false,
      wfhEvidence: false,
    };
    const input = mapQuizAnswersToInput(answers);
    const result = runPersona(answers);
    const paLost = gbp(12_570 - personalAllowanceFromAni(110_000));
    const hicbc = annualChildBenefitGbp(2);
    const taper = result.breakdown.find((item) => item.id === 'personal-allowance-taper');
    const cliff = result.breakdown.find((item) => item.id === 'childcare-ani-cliff');
    const charge = result.breakdown.find((item) => item.id === 'hicbc');

    expect(input.employmentIncomeGbp).toBe(110_000);
    expect(paLost).toBe(5_000);
    expect(taper?.matched).toBe(true);
    expect(taper?.estimatedSavingGbp).toBe(0);
    expect(taper?.amountAtStakeGbp).toBe(gbp(paLost * 0.4));
    expect(taper?.mathSteps.some((step) => step.expression.includes('× 40%'))).toBe(
      true,
    );
    expect(cliff?.matched).toBe(true);
    expect(cliff?.amountAtStakeGbp).toBe(4_000);
    expect(charge?.matched).toBe(true);
    expect(charge?.amountAtStakeGbp).toBe(hicbc);
    expect(result.summary.totalEstimatedSavingGbp).toBe(0);
    expect(result.summary.totalAtStakeGbp).toBe(gbp(2_000 + 4_000 + hicbc));
    expect(result.summary.totalAtStakeGbp).toBeGreaterThan(0);

    const hero = resultsHeroCopy(result.summary);
    expect(hero.showAmount).toBe(true);
    expect(hero.amountGbp).toBe(result.summary.totalAtStakeGbp);
    expect(hero.amountGbp).not.toBe(0);
    expect(hero.title).toBe('Tax trap or benefit at stake');
  });

  it('persona 2: £70k PAYE + 2 kids + Child Benefit matches HICBC with an exact amount at stake', () => {
    const answers: QuizAnswers = {
      employmentType: 'paye',
      nation: 'rUK',
      employmentIncomeGbp: 70_000,
      hasChildren: true,
      childrenCount: 2,
      claimingChildBenefit: true,
      marriedOrCivilPartnership: false,
      wfhRequired: false,
      wfhEvidence: false,
    };
    const result = runPersona(answers);
    const hicbc = result.breakdown.find((item) => item.id === 'hicbc');
    const expectedCharge = gbp(annualChildBenefitGbp(2) * 0.5);

    expect(hicbc?.matched).toBe(true);
    expect(hicbc?.estimatedSavingGbp).toBe(0);
    expect(hicbc?.amountAtStakeGbp).toBe(expectedCharge);
    expect(hicbc?.amountAtStakeGbp).toBeGreaterThan(0);
    expect(result.summary.totalAtStakeGbp).toBe(expectedCharge);
    expect(resultsHeroCopy(result.summary).amountGbp).toBe(expectedCharge);
    expect(resultsHeroCopy(result.summary).title).toBe(
      'Tax trap or benefit at stake',
    );
  });

  it('persona 3: £65k PAYE + £4,000 Relief-at-Source pension + £500 Gift Aid has a cash-saving estimate', () => {
    const answers: QuizAnswers = {
      employmentType: 'paye',
      nation: 'rUK',
      employmentIncomeGbp: 65_000,
      pensionScheme: 'relief_at_source',
      pensionContributionGbp: 4_000,
      giftAidGbp: 500,
      hasChildren: false,
      marriedOrCivilPartnership: false,
      wfhRequired: false,
      wfhEvidence: false,
    };
    const result = runPersona(answers);
    const pension = result.breakdown.find(
      (item) => item.id === 'pension-higher-rate-relief',
    );
    const giftAid = result.breakdown.find(
      (item) => item.id === 'gift-aid-higher-rate-relief',
    );

    expect(pension?.matched).toBe(true);
    expect(giftAid?.matched).toBe(true);
    expect(result.summary.totalEstimatedSavingGbp).toBeGreaterThan(0);
    expect(result.summary.totalEstimatedSavingGbp).toBe(
      gbp((pension?.estimatedSavingGbp ?? 0) + (giftAid?.estimatedSavingGbp ?? 0)),
    );
    expect(resultsHeroCopy(result.summary).title).toBe(
      'Estimated unclaimed refund / tax saving',
    );
    expect(typicalRebateFirmFeeGbp(result.summary.totalEstimatedSavingGbp)).toBe(
      Math.round(result.summary.totalEstimatedSavingGbp * 0.36),
    );
  });

  it('persona 4: £35k PAYE with List 3 fees, uniform, mileage and mandatory WFH has a cash-saving estimate', () => {
    const answers: QuizAnswers = {
      employmentType: 'paye',
      nation: 'rUK',
      employmentIncomeGbp: 35_000,
      hasChildren: false,
      marriedOrCivilPartnership: false,
      wfhRequired: true,
      wfhEvidence: true,
      wfhWorkPattern: 'mandatory',
      professionalFeesGbp: 100,
      claimsUniformFlatRate: true,
      payeVehicle: 'car_van',
      payeBusinessMiles: 2_000,
    };
    const result = runPersona(answers);

    expect(result.breakdown.find((item) => item.id === 'professional-fees')?.matched).toBe(
      true,
    );
    expect(result.breakdown.find((item) => item.id === 'uniform-flat-rate')?.matched).toBe(
      true,
    );
    expect(result.breakdown.find((item) => item.id === 'paye-mileage')?.matched).toBe(
      true,
    );
    expect(result.breakdown.find((item) => item.id === 'paye-wfh-backdate')?.matched).toBe(
      true,
    );
    expect(result.summary.totalEstimatedSavingGbp).toBeGreaterThan(0);
  });

  it('persona 5: £40k PAYE married to an £8k partner with the 4-year backdate has a cash-saving estimate', () => {
    const answers: QuizAnswers = {
      employmentType: 'paye',
      nation: 'rUK',
      employmentIncomeGbp: 40_000,
      hasChildren: false,
      marriedOrCivilPartnership: true,
      partnerGrossIncomeGbp: 8_000,
      includeMarriageBackdate: true,
      wfhRequired: false,
      wfhEvidence: false,
    };
    const result = runPersona(answers);
    const marriage = result.breakdown.find((item) => item.id === 'marriage-allowance');

    expect(marriage?.matched).toBe(true);
    expect(marriage?.estimatedSavingGbp).toBe(1_260);
    expect(result.summary.totalEstimatedSavingGbp).toBeGreaterThan(0);
    expect(result.summary.totalEstimatedSavingGbp).toBe(1_260);
  });
});

describe('final-step completeCheckup uses the latest answers', () => {
  it('evaluates nextAnswers from the last quiz patch rather than a stale snapshot', () => {
    const staleSnapshot: QuizAnswers = {
      employmentType: 'paye',
      nation: 'rUK',
      employmentIncomeGbp: 32_000,
      hasChildren: false,
      marriedOrCivilPartnership: false,
    };
    const nextAnswers = applyAnswerPatch(staleSnapshot, {
      employmentIncomeGbp: 65_000,
      pensionScheme: 'relief_at_source',
      pensionContributionGbp: 4_000,
      giftAidGbp: 500,
    });

    const stale = checkupFromAnswers(staleSnapshot);
    const latest = checkupFromAnswers(nextAnswers);

    expect(stale.summary.totalEstimatedSavingGbp).toBe(0);
    expect(latest.totalTaxableIncomeGbp).toBe(65_000);
    expect(latest.summary.totalEstimatedSavingGbp).toBeGreaterThan(0);
  });
});

describe('CurrencyField parser', () => {
  it.each([
    ['55,000', 55_000],
    ['£55000', 55_000],
    [' 1250.50 ', 1_250.5],
    ['', undefined],
  ] as const)('parses %j as %s', (raw, expected) => {
    expect(parseGbpInput(raw)).toBe(expected);
  });

  it('does not coerce invalid text to 0', () => {
    expect(parseGbpInput('abc')).toBeUndefined();
    expect(parseGbpInput('£')).toBeUndefined();
  });
});
