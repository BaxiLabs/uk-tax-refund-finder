import { runTaxCheckup } from '../engine/checkup';
import type { TaxCheckupResult } from '../engine/types';
import { mapQuizAnswersToInput } from '../quiz/mapToInput';
import type { QuizAnswers } from '../quiz/types';

export function applyAnswerPatch(
  current: QuizAnswers,
  patch: QuizAnswers,
): QuizAnswers {
  return { ...current, ...patch };
}

export function checkupFromAnswers(answers: QuizAnswers): TaxCheckupResult {
  return runTaxCheckup(mapQuizAnswersToInput(answers));
}
