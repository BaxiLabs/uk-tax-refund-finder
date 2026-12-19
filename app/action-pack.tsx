import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { openGovUkUrl } from '../src/links/openGovUk';
import { exportClaimPackPdf } from '../src/pdf/exportClaimPack';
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
import { displayGbp, kindLabel } from '../src/ui/format';
import { resultsHeroCopy } from '../src/ui/resultsHero';
import { colors, spacing, tapTarget } from '../src/ui/theme';

export default function ActionPackScreen() {
  const router = useRouter();
  const { result, unlocked, claimedReliefIds, toggleClaimed } = useAppState();
  const [openId, setOpenId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  if (!unlocked) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Title>Claim pack locked</Title>
          <Body>Unlock the 2026/27 Claim Pack to see the full breakdown.</Body>
          <PrimaryButton
            label="Unlock your full 2026/27 Claim Pack"
            onPress={() => router.replace('/paywall')}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!result) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Title>No checkup yet</Title>
          <PrimaryButton
            label="Start 60-Second Tax Checkup"
            onPress={() => router.replace('/checkup/employment')}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const matched = result.breakdown.filter((item) => item.matched);
  const claimedCount = matched.filter((item) =>
    claimedReliefIds.includes(item.id),
  ).length;
  const hero = resultsHeroCopy(result.summary);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <SecondaryButton label="Back to results" onPress={() => router.replace('/results')} />
        <Title>Your 2026/27 Claim Pack</Title>
        {hero.showAmount ? (
          <Text style={styles.hero}>{displayGbp(hero.amountGbp)}</Text>
        ) : null}
        <Muted>{hero.title}</Muted>
        {hero.secondary ? <Body>{hero.secondary}</Body> : null}
        {result.summary.totalEstimatedSavingGbp === 0 &&
        result.summary.totalAtStakeGbp > 0 ? (
          <Body>
            These figures are annual tax charges or childcare benefits at risk
            on the current inputs. They are not a cash refund.
          </Body>
        ) : null}
        <Body>
          {claimedCount} of {matched.length} reliefs claimed
        </Body>

        <PrimaryButton
          label={exporting ? 'Preparing PDF…' : 'Export PDF claim pack'}
          disabled={exporting}
          onPress={async () => {
            setExporting(true);
            setExportMessage(null);
            try {
              const exported = await exportClaimPackPdf({
                result,
                claimedReliefIds,
              });
              setExportMessage(
                exported.mode === 'share'
                  ? 'Claim pack ready to share.'
                  : 'Claim pack print preview opened.',
              );
            } catch {
              setExportMessage('The claim pack could not be exported.');
            } finally {
              setExporting(false);
            }
          }}
        />
        {exportMessage ? <Muted>{exportMessage}</Muted> : null}

        {matched.map((item) => {
          const open = openId === item.id;
          const claimed = claimedReliefIds.includes(item.id);
          return (
            <View key={item.id} style={styles.card}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpenId(open ? null : item.id)}
                style={styles.cardHeader}
              >
                <Badge label={kindLabel(item.kind)} />
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.saving}>
                  {item.kind === 'trap'
                    ? `${displayGbp(item.amountAtStakeGbp ?? 0)} at stake`
                    : displayGbp(item.estimatedSavingGbp)}
                </Text>
                <Muted>Tax years: {item.applicableTaxYears.join(', ')}</Muted>
              </Pressable>

              {open ? (
                <View style={styles.details}>
                  {item.mathSteps.map((step) => (
                    <Text key={`${item.id}-${step.label}`} style={styles.step}>
                      {step.label}: {step.expression}
                      {step.valueGbp !== undefined
                        ? ` — ${displayGbp(step.valueGbp)}`
                        : ''}
                    </Text>
                  ))}
                  <Text style={styles.section}>How to claim</Text>
                  <Text style={styles.step}>
                    Claim methods: {item.claimMethods.join(', ')}. Enter the
                    figures above on the official GOV.UK page.
                  </Text>
                  {item.caveats.map((caveat) => (
                    <Text key={caveat} style={styles.caveat}>
                      {caveat}
                    </Text>
                  ))}
                  <PrimaryButton
                    label="Open official GOV.UK page"
                    onPress={() => openGovUkUrl(item.govUkUrl)}
                  />
                </View>
              ) : null}

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: claimed }}
                onPress={() => toggleClaimed(item.id)}
                style={styles.checkRow}
              >
                <View style={[styles.checkbox, claimed && styles.checkboxOn]}>
                  {claimed ? <Text style={styles.checkmark}>✓</Text> : null}
                </View>
                <Text style={styles.checkLabel}>Mark as claimed</Text>
              </Pressable>
            </View>
          );
        })}

        <ComplianceBanner />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  hero: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.primary,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardHeader: {
    minHeight: tapTarget,
    gap: 6,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  saving: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  details: {
    gap: 8,
  },
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 4,
  },
  step: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  caveat: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.faint,
  },
  checkRow: {
    minHeight: tapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.primary,
  },
  checkmark: {
    color: colors.white,
    fontWeight: '800',
  },
  checkLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
  },
});
