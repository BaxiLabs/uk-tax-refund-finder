import type { QuizAnswers } from './types';

export function quizTotalIncomeGbp(answers: QuizAnswers): number {
  const employment = answers.employmentIncomeGbp ?? 0;
  const selfEmployment = answers.selfEmploymentProfitGbp ?? 0;
  if (answers.employmentType === 'paye') {
    return employment;
  }
  if (answers.employmentType === 'sole_trader') {
    return selfEmployment;
  }
  return employment + selfEmployment;
}

export function hasPayeEmployment(answers: QuizAnswers): boolean {
  return answers.employmentType === 'paye' || answers.employmentType === 'both';
}

export function hasSoleTraderWork(answers: QuizAnswers): boolean {
  return (
    answers.employmentType === 'sole_trader' || answers.employmentType === 'both'
  );
}
