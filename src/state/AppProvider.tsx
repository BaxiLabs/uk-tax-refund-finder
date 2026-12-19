import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { runTaxCheckup } from '../engine/checkup';
import type { TaxCheckupResult } from '../engine/types';
import { mapQuizAnswersToInput } from '../quiz/mapToInput';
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
  completeCheckup: () => Promise<TaxCheckupResult>;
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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const state = await loadAppState(asyncStorageStore);
      const entitlement = await getEntitlement(asyncStorageStore);
      if (cancelled) {
        return;
      }
      setAnswersState(state.quiz.answers);
      setCurrentStepState(state.quiz.currentStep);
      setCompleted(state.quiz.completed);
      setClaimedReliefIds(state.claimedReliefIds);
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
      const nextAnswers = { ...answers, ...patch };
      setAnswersState(nextAnswers);
      await persistQuiz({
        answers: nextAnswers,
        currentStep,
        completed,
      });
      return nextAnswers;
    },
    [answers, completed, currentStep, persistQuiz],
  );

  const setCurrentStep = useCallback(
    async (step: QuizStepId) => {
      setCurrentStepState(step);
      await persistQuiz({ answers, currentStep: step, completed });
    },
    [answers, completed, persistQuiz],
  );

  const completeCheckup = useCallback(async () => {
    const result = runTaxCheckup(mapQuizAnswersToInput(answers));
    setCompleted(true);
    await persistQuiz({ answers, currentStep, completed: true });
    return result;
  }, [answers, currentStep, persistQuiz]);

  const startOver = useCallback(async () => {
    setAnswersState({});
    setCurrentStepState(FIRST_STEP);
    setCompleted(false);
    setClaimedReliefIds([]);
    await clearQuizProgress(asyncStorageStore);
    await saveQuizProgress(asyncStorageStore, DEFAULT_APP_STATE.quiz);
  }, []);

  const editAnswers = useCallback(async () => {
    setCompleted(false);
    setCurrentStepState(FIRST_STEP);
    await persistQuiz({
      answers,
      currentStep: FIRST_STEP,
      completed: false,
    });
  }, [answers, persistQuiz]);

  const toggleClaimed = useCallback(
    async (reliefId: string) => {
      const next = claimedReliefIds.includes(reliefId)
        ? claimedReliefIds.filter((id) => id !== reliefId)
        : [...claimedReliefIds, reliefId];
      setClaimedReliefIds(next);
      await saveClaimedReliefIds(asyncStorageStore, next);
    },
    [claimedReliefIds],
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
    return runTaxCheckup(mapQuizAnswersToInput(answers));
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
