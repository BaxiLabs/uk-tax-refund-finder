import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppState } from '../src/state/AppProvider';
import {
  Badge,
  Body,
  ComplianceBanner,
  Muted,
  PrimaryButton,
  SecondaryButton,
  Title,
} from '../src/ui/components';
import { LegalFooter } from '../src/ui/LegalFooter';
import { displayGbp, kindLabel } from '../src/ui/format';
import { colors, spacing } from '../src/ui/theme';

export default function ResultsScreen() {
  const router = useRouter();
  const { hydrated, result, unlocked, editAnswers, startOver } = useAppState();

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!result) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Title>No checkup yet</Title>
          <Body>Start the 60-second checkup to see your estimate.</Body>
          <PrimaryButton
            label="Start 60-Second Tax Checkup"
            onPress={() => router.replace('/checkup/employment')}
          />
          <LegalFooter />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const matched = result.breakdown.filter((item) => item.matched);
  const nothingMatched = matched.length === 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Muted>Free results summary</Muted>
        {nothingMatched ? (
          <>
            <Title>Looks like you’re already claiming everything we check</Title>
            <Body>
              From the answers you gave, this checkup did not find an unclaimed
              relief or a tax trap. You can review your answers if something
              was missed.
            </Body>
          </>
        ) : (
          <>
            <Text style={styles.hero}>
              {displayGbp(result.summary.totalEstimatedSavingGbp)}
            </Text>
            <Title>Estimated unclaimed amount</Title>
            <Body>
              {result.summary.matchedReliefCount} matched reliefs or traps. Exact
              figures and claim steps stay locked until you unlock the claim
              pack.
            </Body>
            <View style={styles.list}>
              {matched.map((item) => (
                <View key={item.id} style={styles.card}>
                  <Badge label={kindLabel(item.kind)} />
                  <Text style={styles.cardTitle}>{item.title}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {!nothingMatched ? (
          <View style={styles.lockCard}>
            <Text style={styles.lockTitle}>Unlock your full 2026/27 Claim Pack</Text>
            <Body>
              See the exact calculation, the figures to enter on GOV.UK, and a
              tick-list for each claim. You still claim yourself — no rebate
              fee.
            </Body>
            {unlocked ? (
              <PrimaryButton
                label="Open your claim pack"
                onPress={() => router.push('/action-pack')}
              />
            ) : (
              <PrimaryButton
                label="Unlock your full 2026/27 Claim Pack"
                onPress={() => router.push('/paywall')}
              />
            )}
          </View>
        ) : null}

        <ComplianceBanner />

        <SecondaryButton
          label="Edit answers"
          onPress={async () => {
            await editAnswers();
            router.replace('/checkup/employment');
          }}
        />
        <SecondaryButton
          label="Start over"
          onPress={async () => {
            await startOver();
            router.replace('/');
          }}
        />
        <LegalFooter />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  hero: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '800',
    color: colors.primary,
  },
  list: { gap: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  lockCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary,
    padding: spacing.md,
    gap: spacing.sm,
  },
  lockTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
});
