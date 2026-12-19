import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  canContinue,
  nextStep,
  previousStep,
  progressForStep,
  resolveStep,
} from '../../src/quiz/steps';
import type { QuizAnswers, QuizStepId } from '../../src/quiz/types';
import { useAppState } from '../../src/state/AppProvider';
import { PrimaryButton, ProgressBar, SecondaryButton } from '../../src/ui/components';
import { QuizStepView } from '../../src/ui/QuizStepView';
import { colors, spacing, tapTarget } from '../../src/ui/theme';

const SKIPPABLE: QuizStepId[] = [
  'pension-gift-aid',
  'paye-expenses',
  'side-income',
  'sole-trader',
];

export default function CheckupStepScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ step: string }>();
  const {
    hydrated,
    answers,
    setAnswers,
    setCurrentStep,
    completeCheckup,
    startOver,
  } = useAppState();

  const step = resolveStep(params.step, answers);
  const progress = progressForStep(step, answers);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    if (params.step !== step) {
      router.replace(`/checkup/${step}`);
      return;
    }
    void setCurrentStep(step);
  }, [hydrated, params.step, router, setCurrentStep, step]);

  async function goNext(nextAnswers: QuizAnswers) {
    const upcoming = nextStep(step, nextAnswers);
    if (!upcoming) {
      await completeCheckup(nextAnswers);
      router.replace('/results');
      return;
    }
    await setCurrentStep(upcoming);
    router.push(`/checkup/${upcoming}`);
  }

  async function handleChange(patch: QuizAnswers) {
    await setAnswers(patch);
  }

  async function handleAutoAdvance(patch: QuizAnswers) {
    const nextAnswers = await setAnswers(patch);
    await goNext(nextAnswers);
  }

  async function handleContinue() {
    const latestAnswers = await setAnswers({});
    await goNext(latestAnswers);
  }

  async function handleSkip() {
    const latestAnswers = await setAnswers({});
    await goNext(latestAnswers);
  }

  function handleBack() {
    const previous = previousStep(step, answers);
    if (!previous) {
      router.replace('/');
      return;
    }
    router.replace(`/checkup/${previous}`);
  }

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const showContinue =
    step !== 'employment' &&
    step !== 'nation' &&
    !(step === 'children' && answers.hasChildren === false) &&
    !(step === 'marriage' && answers.marriedOrCivilPartnership === false) &&
    !(step === 'paye-wfh' && answers.wfhRequired === false);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          onPress={handleBack}
          style={styles.backButton}
        >
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={async () => {
            await startOver();
            router.replace('/');
          }}
          style={styles.backButton}
        >
          <Text style={styles.startOver}>Start over</Text>
        </Pressable>
      </View>
      <View style={styles.progress}>
        <ProgressBar
          index={progress.index}
          total={progress.total}
          label={progress.label}
        />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <QuizStepView
          step={step}
          answers={answers}
          onChange={handleChange}
          onAutoAdvance={handleAutoAdvance}
        />
      </ScrollView>
      <View style={styles.footer}>
        {SKIPPABLE.includes(step) ? (
          <SecondaryButton label="Skip / Not sure" onPress={handleSkip} />
        ) : null}
        {showContinue ? (
          <PrimaryButton
            label={nextStep(step, answers) ? 'Continue' : 'See my results'}
            onPress={handleContinue}
            disabled={!canContinue(step, answers)}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    minHeight: tapTarget,
    minWidth: 48,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  backLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  startOver: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.muted,
  },
  progress: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 48,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
});
