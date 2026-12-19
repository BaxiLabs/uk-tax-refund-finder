import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { TaxCheckupResult } from '../engine/types';
import {
  FIRST_STEP,
  type QuizAnswers,
  type QuizStepId,
} from '../quiz/types';
import {
  getEntitlement,
  isMockPurchaseMode,
  purchaseProduct,
  resetMockPurchases,
  restorePurchases,
} from '../purchases/service';
import type { ProductId } from '../purchases/products';
import { asyncStorageStore } from '../storage/asyncStorage';
import {
  DEFAULT_APP_STATE,
  clearQuizProgress,
  hasQuizProgress,
  loadAppState,
  saveClaimedReliefIds,
  saveQuizProgress,
  saveUnlockState,
  type UnlockState,
} from '../storage/appState';
import { applyAnswerPatch, checkupFromAnswers } from './quizSession';

interface AppContextValue {
  hydrated: boolean;
  answers: QuizAnswers;
  currentStep: QuizStepId;
  completed: boolean;
  unlocked: boolean;
  unlock: UnlockState;
  claimedReliefIds: string[];
  mockMode: boolean;
  hasProgress: boolean;
  result: TaxCheckupResult | null;
  setAnswers: (patch: QuizAnswers) => Promise<QuizAnswers>;
  setCurrentStep: (step: QuizStepId) => Promise<void>;
  completeCheckup: (overrideAnswers?: QuizAnswers) => Promise<TaxCheckupResult>;
  startOver: () => Promise<void>;
  editAnswers: () => Promise<void>;
  toggleClaimed: (reliefId: string) => Promise<void>;
  buy: (productId: ProductId) => Promise<{ ok: boolean; error?: string }>;
  restore: () => Promise<{ ok: boolean; error?: string }>;
  resetPreviewPurchase: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [answers, setAnswersState] = useState<QuizAnswers>({});
  const [currentStep, setCurrentStepState] = useState<QuizStepId>(FIRST_STEP);
  const [completed, setCompleted] = useState(false);
  const [unlock, setUnlock] = useState<UnlockState>({ unlocked: false });
  const [claimedReliefIds, setClaimedReliefIds] = useState<string[]>([]);
  const mockMode = isMockPurchaseMode();

  const answersRef = useRef<QuizAnswers>({});
  const currentStepRef = useRef<QuizStepId>(FIRST_STEP);
  const completedRef = useRef(false);
  const claimedReliefIdsRef = useRef<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const state = await loadAppState(asyncStorageStore);
      const entitlement = await getEntitlement(asyncStorageStore);
      if (cancelled) {
        return;
      }
      answersRef.current = state.quiz.answers;
      currentStepRef.current = state.quiz.currentStep;
      completedRef.current = state.quiz.completed;
      setAnswersState(state.quiz.answers);
      setCurrentStepState(state.quiz.currentStep);
      setCompleted(state.quiz.completed);
      setClaimedReliefIds(state.claimedReliefIds);
      claimedReliefIdsRef.current = state.claimedReliefIds;
      setUnlock(
        entitlement.unlocked
          ? {
              unlocked: true,
              productId: entitlement.activeProductIds[0],
              source: entitlement.source === 'none' ? undefined : entitlement.source,
            }
          : state.unlock,
      );
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistQuiz = useCallback(
    async (next: {
      answers: QuizAnswers;
      currentStep: QuizStepId;
      completed: boolean;
    }) => {
      await saveQuizProgress(asyncStorageStore, next);
    },
    [],
  );

  const setAnswers = useCallback(
    async (patch: QuizAnswers) => {
      const nextAnswers = applyAnswerPatch(answersRef.current, patch);
      answersRef.current = nextAnswers;
      setAnswersState(nextAnswers);
      await persistQuiz({
        answers: nextAnswers,
        currentStep: currentStepRef.current,
        completed: completedRef.current,
      });
      return nextAnswers;
    },
    [persistQuiz],
  );

  const setCurrentStep = useCallback(
    async (step: QuizStepId) => {
      currentStepRef.current = step;
      setCurrentStepState(step);
      await persistQuiz({
        answers: answersRef.current,
        currentStep: step,
        completed: completedRef.current,
      });
    },
    [persistQuiz],
  );

  const completeCheckup = useCallback(
    async (overrideAnswers?: QuizAnswers) => {
      const latestAnswers = overrideAnswers ?? answersRef.current;
      answersRef.current = latestAnswers;
      setAnswersState(latestAnswers);
      completedRef.current = true;
      setCompleted(true);
      const result = checkupFromAnswers(latestAnswers);
      await persistQuiz({
        answers: latestAnswers,
        currentStep: currentStepRef.current,
        completed: true,
      });
      return result;
    },
    [persistQuiz],
  );

  const startOver = useCallback(async () => {
    answersRef.current = {};
    currentStepRef.current = FIRST_STEP;
    completedRef.current = false;
    claimedReliefIdsRef.current = [];
    setAnswersState({});
    setCurrentStepState(FIRST_STEP);
    setCompleted(false);
    setClaimedReliefIds([]);
    await clearQuizProgress(asyncStorageStore);
    await saveQuizProgress(asyncStorageStore, DEFAULT_APP_STATE.quiz);
  }, []);

  const editAnswers = useCallback(async () => {
    completedRef.current = false;
    currentStepRef.current = FIRST_STEP;
    setCompleted(false);
    setCurrentStepState(FIRST_STEP);
    await persistQuiz({
      answers: answersRef.current,
      currentStep: FIRST_STEP,
      completed: false,
    });
  }, [persistQuiz]);

  const toggleClaimed = useCallback(
    async (reliefId: string) => {
      const current = claimedReliefIdsRef.current;
      const next = current.includes(reliefId)
        ? current.filter((id) => id !== reliefId)
        : [...current, reliefId];
      claimedReliefIdsRef.current = next;
      setClaimedReliefIds(next);
      await saveClaimedReliefIds(asyncStorageStore, next);
    },
    [],
  );

  const buy = useCallback(async (productId: ProductId) => {
    const purchased = await purchaseProduct(asyncStorageStore, productId);
    setUnlock(purchased.unlock);
    return { ok: purchased.ok, error: purchased.error };
  }, []);

  const restore = useCallback(async () => {
    const restored = await restorePurchases(asyncStorageStore);
    setUnlock(restored.unlock);
    if (!restored.unlock.unlocked) {
      await saveUnlockState(asyncStorageStore, { unlocked: false });
    }
    return { ok: restored.ok, error: restored.error };
  }, []);

  const resetPreviewPurchase = useCallback(async () => {
    await resetMockPurchases(asyncStorageStore);
    setUnlock({ unlocked: false });
  }, []);

  const result = useMemo(() => {
    if (!completed) {
      return null;
    }
    return checkupFromAnswers(answers);
  }, [answers, completed]);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      answers,
      currentStep,
      completed,
      unlocked: unlock.unlocked,
      unlock,
      claimedReliefIds,
      mockMode,
      hasProgress: hasQuizProgress({ answers, currentStep, completed }),
      result,
      setAnswers,
      setCurrentStep,
      completeCheckup,
      startOver,
      editAnswers,
      toggleClaimed,
      buy,
      restore,
      resetPreviewPurchase,
    }),
    [
      answers,
      buy,
      claimedReliefIds,
      completeCheckup,
      completed,
      currentStep,
      editAnswers,
      hydrated,
      mockMode,
      resetPreviewPurchase,
      restore,
      result,
      setAnswers,
      setCurrentStep,
      startOver,
      toggleClaimed,
      unlock,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error('useAppState must be used within AppProvider');
  }
  return value;
}
