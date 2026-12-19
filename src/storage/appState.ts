import type { KeyValueStore } from './kv';
import {
  EMPTY_ANSWERS,
  FIRST_STEP,
  type QuizAnswers,
  type QuizProgress,
  type QuizStepId,
} from '../quiz/types';
import { ALL_QUIZ_STEPS } from '../quiz/steps';

export const STORAGE_KEYS = {
  quiz: 'taxfinder.quiz.v1',
  unlock: 'taxfinder.unlock.v1',
  claimed: 'taxfinder.claimed.v1',
  mockPurchases: 'taxfinder.mockPurchases.v1',
} as const;

export interface UnlockState {
  unlocked: boolean;
  productId?: string;
  source?: 'mock' | 'revenuecat';
  unlockedAt?: string;
}

export interface MockPurchaseState {
  productIds: string[];
}

export interface PersistedAppState {
  quiz: QuizProgress;
  unlock: UnlockState;
  claimedReliefIds: string[];
  mockPurchases: MockPurchaseState;
}

export const DEFAULT_UNLOCK: UnlockState = { unlocked: false };

export const DEFAULT_APP_STATE: PersistedAppState = {
  quiz: {
    answers: EMPTY_ANSWERS,
    currentStep: FIRST_STEP,
    completed: false,
  },
  unlock: DEFAULT_UNLOCK,
  claimedReliefIds: [],
  mockPurchases: { productIds: [] },
};

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isStepId(value: unknown): value is QuizStepId {
  return typeof value === 'string' && ALL_QUIZ_STEPS.includes(value as QuizStepId);
}

export async function loadAppState(
  store: KeyValueStore,
): Promise<PersistedAppState> {
  const [quizRaw, unlockRaw, claimedRaw, mockRaw] = await Promise.all([
    store.getItem(STORAGE_KEYS.quiz),
    store.getItem(STORAGE_KEYS.unlock),
    store.getItem(STORAGE_KEYS.claimed),
    store.getItem(STORAGE_KEYS.mockPurchases),
  ]);

  const quizParsed = parseJson<Partial<QuizProgress>>(quizRaw, {});
  const quiz: QuizProgress = {
    answers: (quizParsed.answers ?? EMPTY_ANSWERS) as QuizAnswers,
    currentStep: isStepId(quizParsed.currentStep)
      ? quizParsed.currentStep
      : FIRST_STEP,
    completed: quizParsed.completed === true,
  };

  const unlock = parseJson<UnlockState>(unlockRaw, DEFAULT_UNLOCK);
  const claimedReliefIds = parseJson<string[]>(claimedRaw, []);
  const mockPurchases = parseJson<MockPurchaseState>(mockRaw, {
    productIds: [],
  });

  return {
    quiz,
    unlock: {
      unlocked: unlock.unlocked === true,
      productId: unlock.productId,
      source: unlock.source,
      unlockedAt: unlock.unlockedAt,
    },
    claimedReliefIds: Array.isArray(claimedReliefIds) ? claimedReliefIds : [],
    mockPurchases: {
      productIds: Array.isArray(mockPurchases.productIds)
        ? mockPurchases.productIds
        : [],
    },
  };
}

export async function saveQuizProgress(
  store: KeyValueStore,
  quiz: QuizProgress,
): Promise<void> {
  await store.setItem(STORAGE_KEYS.quiz, JSON.stringify(quiz));
}

export async function saveUnlockState(
  store: KeyValueStore,
  unlock: UnlockState,
): Promise<void> {
  await store.setItem(STORAGE_KEYS.unlock, JSON.stringify(unlock));
}

export async function saveClaimedReliefIds(
  store: KeyValueStore,
  claimedReliefIds: string[],
): Promise<void> {
  await store.setItem(STORAGE_KEYS.claimed, JSON.stringify(claimedReliefIds));
}

export async function saveMockPurchases(
  store: KeyValueStore,
  mockPurchases: MockPurchaseState,
): Promise<void> {
  await store.setItem(
    STORAGE_KEYS.mockPurchases,
    JSON.stringify(mockPurchases),
  );
}

export async function clearQuizProgress(store: KeyValueStore): Promise<void> {
  await store.removeItem(STORAGE_KEYS.quiz);
  await store.removeItem(STORAGE_KEYS.claimed);
}

export function hasQuizProgress(quiz: QuizProgress): boolean {
  return (
    quiz.completed ||
    quiz.currentStep !== FIRST_STEP ||
    Object.keys(quiz.answers).length > 0
  );
}
