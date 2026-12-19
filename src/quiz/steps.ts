import {
  PERSONAL_ALLOWANCE,
  RUK_INCOME_TAX_2026_27,
} from '../data/rates-2026-27';
import { hasPayeEmployment, hasSoleTraderWork, quizTotalIncomeGbp } from './income';
import type { QuizAnswers, QuizStepId } from './types';
import { FIRST_STEP } from './types';

export const ALL_QUIZ_STEPS: QuizStepId[] = [
  'employment',
  'nation',
  'income',
  'pension-gift-aid',
  'children',
  'marriage',
  'paye-wfh',
  'paye-expenses',
  'side-income',
  'sole-trader',
];

export const STEP_TITLES: Record<QuizStepId, string> = {
  employment: 'How do you earn?',
  nation: 'Where do you live for tax?',
  income: 'What is your yearly income?',
  'pension-gift-aid': 'Pension and charity gifts',
  children: 'Do you have children?',
  marriage: 'Are you married or in a civil partnership?',
  'paye-wfh': 'Did you work from home between 2022 and April 2026?',
  'paye-expenses': 'Work costs your employer did not cover',
  'side-income': 'Any side income, lodger, or property rent?',
  'sole-trader': 'Self-employed travel and home working',
};

/**
 * Higher / additional / Scottish rates above basic, or the £100k taper,
 * are the cases where pension and Gift Aid can change the tax bill.
 */
export function shouldAskPensionAndGiftAid(answers: QuizAnswers): boolean {
  if (!answers.nation) {
    return false;
  }
  const income = quizTotalIncomeGbp(answers);
  if (income >= PERSONAL_ALLOWANCE.taperStartsAbove) {
    return true;
  }
  if (answers.nation === 'scotland') {
    // Intermediate rate starts at £29,527, so extra relief can apply above basic.
    return income > 29_526;
  }
  return income > RUK_INCOME_TAX_2026_27.higherRateThreshold;
}

export function isStepApplicable(
  step: QuizStepId,
  answers: QuizAnswers,
): boolean {
  switch (step) {
    case 'pension-gift-aid':
      return shouldAskPensionAndGiftAid(answers);
    case 'paye-wfh':
    case 'paye-expenses':
      return answers.employmentType === undefined || hasPayeEmployment(answers);
    case 'sole-trader':
      return answers.employmentType === undefined || hasSoleTraderWork(answers);
    default:
      return true;
  }
}

export function applicableSteps(answers: QuizAnswers): QuizStepId[] {
  return ALL_QUIZ_STEPS.filter((step) => isStepApplicable(step, answers));
}

export function progressForStep(
  step: QuizStepId,
  answers: QuizAnswers,
): { index: number; total: number; label: string } {
  const steps = applicableSteps(answers);
  const found = steps.indexOf(step);
  const index = found >= 0 ? found + 1 : 1;
  const total = Math.max(steps.length, 1);
  return {
    index,
    total,
    label: `Step ${index} of ${total}`,
  };
}

export function nextStep(
  current: QuizStepId,
  answers: QuizAnswers,
): QuizStepId | null {
  const start = ALL_QUIZ_STEPS.indexOf(current);
  for (let i = start + 1; i < ALL_QUIZ_STEPS.length; i += 1) {
    const candidate = ALL_QUIZ_STEPS[i];
    if (candidate && isStepApplicable(candidate, answers)) {
      return candidate;
    }
  }
  return null;
}

export function previousStep(
  current: QuizStepId,
  answers: QuizAnswers,
): QuizStepId | null {
  const start = ALL_QUIZ_STEPS.indexOf(current);
  for (let i = start - 1; i >= 0; i -= 1) {
    const candidate = ALL_QUIZ_STEPS[i];
    if (candidate && isStepApplicable(candidate, answers)) {
      return candidate;
    }
  }
  return null;
}

export function resolveStep(
  requested: string | undefined,
  answers: QuizAnswers,
): QuizStepId {
  if (
    requested &&
    ALL_QUIZ_STEPS.includes(requested as QuizStepId) &&
    isStepApplicable(requested as QuizStepId, answers)
  ) {
    return requested as QuizStepId;
  }
  const steps = applicableSteps(answers);
  return steps[0] ?? FIRST_STEP;
}

export function canContinue(step: QuizStepId, answers: QuizAnswers): boolean {
  switch (step) {
    case 'employment':
      return answers.employmentType !== undefined;
    case 'nation':
      return answers.nation !== undefined;
    case 'income':
      if (answers.employmentType === 'both') {
        return (
          answers.employmentIncomeGbp !== undefined &&
          answers.selfEmploymentProfitGbp !== undefined
        );
      }
      if (answers.employmentType === 'sole_trader') {
        return answers.selfEmploymentProfitGbp !== undefined;
      }
      return answers.employmentIncomeGbp !== undefined;
    case 'children':
      if (answers.hasChildren === false) {
        return true;
      }
      return (
        answers.hasChildren === true &&
        (answers.childrenCount ?? 0) >= 1 &&
        answers.claimingChildBenefit !== undefined
      );
    case 'marriage':
      if (answers.marriedOrCivilPartnership === false) {
        return true;
      }
      return (
        answers.marriedOrCivilPartnership === true &&
        answers.partnerGrossIncomeGbp !== undefined
      );
    case 'paye-wfh':
      if (answers.wfhRequired === false) {
        return true;
      }
      return answers.wfhRequired === true && answers.wfhEvidence !== undefined;
    default:
      return true;
  }
}
