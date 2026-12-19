import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppState } from '../src/state/AppProvider';
import {
  Body,
  ComplianceBanner,
  Muted,
  PrimaryButton,
  SecondaryButton,
  Title,
} from '../src/ui/components';
import { LegalFooter } from '../src/ui/LegalFooter';
import { colors, spacing } from '../src/ui/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { hydrated, hasProgress, completed, currentStep, startOver } = useAppState();

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.kicker}>Tax year 2026–27</Text>
        <Title>Keep 100% of Your HMRC Refund — No 36% Rebate Fees</Title>
        <Body>
          A 60-second DIY checkup for allowances, reliefs, and tax traps. You
          claim any refund yourself on GOV.UK.
        </Body>

        <ComplianceBanner />

        <View style={styles.privacy}>
          <Text style={styles.privacyTitle}>
            100% on your device — your salary and tax answers never leave your
            phone.
          </Text>
        </View>

        <PrimaryButton
          label="Start 60-Second Tax Checkup"
          onPress={async () => {
            if (hasProgress) {
              await startOver();
            }
            router.push('/checkup/employment');
          }}
        />

        {completed ? (
          <SecondaryButton
            label="View saved results"
            onPress={() => router.push('/results')}
          />
        ) : hasProgress ? (
          <SecondaryButton
            label="Resume checkup"
            onPress={() => router.push(`/checkup/${currentStep}`)}
          />
        ) : null}

        {hasProgress ? (
          <SecondaryButton
            label="Start over"
            onPress={async () => {
              await startOver();
            }}
          />
        ) : null}

        <Muted>
          Independent DIY estimates only. No repayment agent and no percentage
          fee.
        </Muted>
        <LegalFooter />
      </ScrollView>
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
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  kicker: {
    fontSize: 13,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.primary,
    fontWeight: '700',
  },
  privacy: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  privacyTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.ink,
  },
});
