import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { STORE_PRODUCTS } from '../src/purchases/products';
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
import { displayGbp } from '../src/ui/format';
import { typicalRebateFirmFeeGbp } from '../src/ui/resultsHero';
import { colors, spacing } from '../src/ui/theme';

export default function PaywallScreen() {
  const router = useRouter();
  const { mockMode, unlocked, buy, restore, resetPreviewPurchase, result } =
    useAppState();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleBuy(productId: (typeof STORE_PRODUCTS)[number]['id']) {
    setBusy(true);
    setMessage(null);
    const result = await buy(productId);
    setBusy(false);
    if (result.ok) {
      router.replace('/action-pack');
      return;
    }
    setMessage(result.error ?? 'The purchase could not be completed.');
  }

  async function handleRestore() {
    setBusy(true);
    setMessage(null);
    const result = await restore();
    setBusy(false);
    if (result.ok) {
      router.replace('/action-pack');
      return;
    }
    setMessage(result.error ?? 'No purchase was restored.');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <SecondaryButton label="Back" onPress={() => router.back()} />
        <Title>Unlock your full 2026/27 Claim Pack</Title>
        <Body>
          Keep 100% of any refund. You claim yourself on GOV.UK. This unlock
          only reveals the figures and checklist.
        </Body>
        {result && result.summary.totalEstimatedSavingGbp > 0 ? (
          <>
            <Text style={styles.hero}>
              {displayGbp(result.summary.totalEstimatedSavingGbp)}
            </Text>
            <Muted>Estimated unclaimed refund / tax saving</Muted>
            <Body>
              {`Keep 100% yourself — a typical 36% rebate firm would take ${displayGbp(
                typicalRebateFirmFeeGbp(result.summary.totalEstimatedSavingGbp),
              )} from a ${displayGbp(result.summary.totalEstimatedSavingGbp)} refund.`}
            </Body>
          </>
        ) : null}
        {result && result.summary.totalAtStakeGbp > 0 ? (
          <>
            {result.summary.totalEstimatedSavingGbp > 0 ? (
              <Body>
                {`Plus ${displayGbp(result.summary.totalAtStakeGbp)}/yr in tax traps or benefits at stake. These are annual charges or benefits at risk, not a cash refund.`}
              </Body>
            ) : (
              <>
                <Text style={styles.hero}>
                  {displayGbp(result.summary.totalAtStakeGbp)}
                </Text>
                <Muted>Tax trap or benefit at stake</Muted>
                <Body>
                  These figures are annual tax charges or childcare benefits at
                  risk on the current inputs. They are not a cash refund. The
                  unlocked Action Pack shows the exact statutory ANI math and
                  GOV.UK rules.
                </Body>
              </>
            )}
          </>
        ) : null}

        {mockMode ? (
          <View style={styles.devBanner}>
            <Text style={styles.devTitle}>Preview mode</Text>
            <Text style={styles.devBody}>
              Store keys are not configured, or this is the Expo web preview.
              Purchases are simulated on this device so you can test unlock and
              restore.
            </Text>
            <SecondaryButton
              label="Reset preview purchase"
              onPress={async () => {
                await resetPreviewPurchase();
                setMessage('Preview purchase cleared.');
              }}
            />
          </View>
        ) : null}

        {STORE_PRODUCTS.map((product) => (
          <View key={product.id} style={styles.card}>
            <Text style={styles.cardTitle}>{product.title}</Text>
            <Text style={styles.price}>
              {product.priceLabel}{' '}
              <Text style={styles.period}>{product.periodLabel}</Text>
            </Text>
            <Body>{product.description}</Body>
            <Muted>{product.renewalTerms}</Muted>
            <PrimaryButton
              label={busy ? 'Please wait…' : `Choose ${product.title}`}
              onPress={() => handleBuy(product.id)}
              disabled={busy}
            />
          </View>
        ))}

        <SecondaryButton
          label="Restore Purchases"
          onPress={handleRestore}
        />

        {unlocked ? (
          <PrimaryButton
            label="Open your claim pack"
            onPress={() => router.replace('/action-pack')}
          />
        ) : null}

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <ComplianceBanner />
        <Muted>
          Payment is for the claim pack only. This is not a repayment-agent
          service and no percentage of any refund is taken.
        </Muted>
        <LegalFooter />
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
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  price: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
  },
  period: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.muted,
  },
  devBanner: {
    backgroundColor: '#EAF3FF',
    borderColor: '#7AA2D6',
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
  },
  devTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1C3F6E',
    textTransform: 'uppercase',
  },
  devBody: {
    fontSize: 14,
    lineHeight: 20,
    color: '#1C3F6E',
  },
  message: {
    fontSize: 15,
    color: colors.danger,
  },
  hero: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.primary,
  },
});
