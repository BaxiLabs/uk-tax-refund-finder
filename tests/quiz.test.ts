import { describe, expect, it } from 'vitest';
import { runTaxCheckup } from '../src/engine/checkup';
import { mapQuizAnswersToInput } from '../src/quiz/mapToInput';
import {
  applicableSteps,
  canContinue,
  nextStep,
  previousStep,
  progressForStep,
  shouldAskPensionAndGiftAid,
} from '../src/quiz/steps';
import type { QuizAnswers } from '../src/quiz/types';
import {
  clearQuizProgress,
  loadAppState,
  saveClaimedReliefIds,
  saveQuizProgress,
  saveUnlockState,
} from '../src/storage/appState';
import { createMemoryStore } from '../src/storage/kv';

const payeBasic: QuizAnswers = {
  employmentType: 'paye',
  nation: 'rUK',
  employmentIncomeGbp: 32_000,
};

describe('quiz branching', () => {
  it('skips sole-trader screens for PAYE-only users', () => {
    const steps = applicableSteps(payeBasic);
    expect(steps).toContain('paye-wfh');
    expect(steps).toContain('paye-expenses');
    expect(steps).not.toContain('sole-trader');
  });

  it('keeps both work-expense branches until employment type is known', () => {
    const steps = applicableSteps({});
    expect(steps).toContain('paye-wfh');
    expect(steps).toContain('sole-trader');
    expect(progressForStep('employment', {}).label).toBe('Step 1 of 9');
  });

  it('skips PAYE expense screens for sole traders', () => {
    const steps = applicableSteps({
      employmentType: 'sole_trader',
      nation: 'rUK',
      selfEmploymentProfitGbp: 28_000,
    });
    expect(steps).toContain('sole-trader');
    expect(steps).not.toContain('paye-wfh');
    expect(steps).not.toContain('paye-expenses');
  });

  it('skips pension and Gift Aid for basic-rate rUK income', () => {
    expect(shouldAskPensionAndGiftAid(payeBasic)).toBe(false);
    expect(applicableSteps(payeBasic)).not.toContain('pension-gift-aid');
  });

  it('asks pension and Gift Aid for higher-rate and £100k incomes', () => {
    expect(
      shouldAskPensionAndGiftAid({
        ...payeBasic,
        employmentIncomeGbp: 62_000,
      }),
    ).toBe(true);
    expect(
      shouldAskPensionAndGiftAid({
        ...payeBasic,
        employmentIncomeGbp: 110_000,
      }),
    ).toBe(true);
  });

  it('asks pension and Gift Aid for Scottish intermediate-rate income', () => {
    expect(
      shouldAskPensionAndGiftAid({
        employmentType: 'paye',
        nation: 'scotland',
        employmentIncomeGbp: 32_000,
      }),
    ).toBe(true);
  });

  it('walks forward and back through applicable steps only', () => {
    expect(nextStep('income', payeBasic)).toBe('children');
    expect(previousStep('children', payeBasic)).toBe('income');
    expect(nextStep('marriage', payeBasic)).toBe('paye-wfh');
    expect(progressForStep('nation', payeBasic).label).toMatch(/^Step \d+ of \d+$/);
  });

  it('requires a Child Benefit answer before leaving the children step', () => {
    expect(
      canContinue('children', {
        ...payeBasic,
        hasChildren: true,
        childrenCount: 2,
      }),
    ).toBe(false);
    expect(
      canContinue('children', {
        ...payeBasic,
        hasChildren: true,
        childrenCount: 2,
        claimingChildBenefit: true,
      }),
    ).toBe(true);
  });

  it('requires a partner income before leaving the marriage step', () => {
    expect(
      canContinue('marriage', {
        ...payeBasic,
        marriedOrCivilPartnership: true,
      }),
    ).toBe(false);
    expect(
      canContinue('marriage', {
        ...payeBasic,
        marriedOrCivilPartnership: true,
        partnerGrossIncomeGbp: 8_000,
      }),
    ).toBe(true);
  });
});

describe('quiz mapping into the tax engine', () => {
  it('maps a PAYE Marriage Allowance checkup onto runTaxCheckup', () => {
    const answers: QuizAnswers = {
      ...payeBasic,
      marriedOrCivilPartnership: true,
      partnerGrossIncomeGbp: 8_000,
      includeMarriageBackdate: true,
      wfhRequired: true,
      wfhEvidence: true,
    };
    const result = runTaxCheckup(mapQuizAnswersToInput(answers));
    expect(result.summary.titles).toContain('Marriage Allowance');
    expect(result.summary.titles).toContain('PAYE working-from-home relief');
    expect(result.summary.totalEstimatedSavingGbp).toBeGreaterThan(0);
  });

  it('does not send PAYE WFH answers for sole traders', () => {
    const input = mapQuizAnswersToInput({
      employmentType: 'sole_trader',
      nation: 'scotland',
      selfEmploymentProfitGbp: 40_000,
      wfhRequired: true,
      wfhEvidence: true,
      soleTraderMiles: 11_000,
      soleTraderWfhHoursPerMonth: 101,
    });
    expect(input.payeWfh).toBeUndefined();
    expect(input.soleTrader?.mileage?.businessMiles).toBe(11_000);
    const result = runTaxCheckup(input);
    expect(
      result.breakdown.find((item) => item.id === 'sole-trader-simplified-expenses')
        ?.matched,
    ).toBe(true);
  });
});

describe('local persistence', () => {
  it('saves quiz progress, unlock state, and checklist ticks', async () => {
    const store = createMemoryStore();
    await saveQuizProgress(store, {
      answers: payeBasic,
      currentStep: 'income',
      completed: false,
    });
    await saveUnlockState(store, {
      unlocked: true,
      productId: 'tax_pack_2026_27',
      source: 'mock',
    });
    await saveClaimedReliefIds(store, ['marriage-allowance']);

    const loaded = await loadAppState(store);
    expect(loaded.quiz.answers.employmentIncomeGbp).toBe(32_000);
    expect(loaded.quiz.currentStep).toBe('income');
    expect(loaded.unlock.unlocked).toBe(true);
    expect(loaded.claimedReliefIds).toEqual(['marriage-allowance']);

    await clearQuizProgress(store);
    const cleared = await loadAppState(store);
    expect(cleared.quiz.answers).toEqual({});
    expect(cleared.claimedReliefIds).toEqual([]);
    expect(cleared.unlock.unlocked).toBe(true);
  });
});
