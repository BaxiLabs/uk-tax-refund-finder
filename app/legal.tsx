import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { openGovUkUrl } from '../src/links/openGovUk';
import {
  LEGAL_DISCLAIMER,
  LEGAL_PRIVACY,
  LEGAL_PURCHASES,
  LEGAL_TERMS,
  OFFICIAL_GOV_UK_LINKS,
} from '../src/legal/copy';
import { useAppState } from '../src/state/AppProvider';
import {
  Body,
  ComplianceBanner,
  Muted,
  PrimaryButton,
  SecondaryButton,
  Title,
} from '../src/ui/components';
import { colors, spacing, tapTarget } from '../src/ui/theme';

type LegalSection = 'privacy' | 'terms' | 'compliance';

export default function LegalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const { restore, unlocked } = useAppState();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Partial<Record<LegalSection, number>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const section = useMemo<LegalSection>(() => {
    const value = Array.isArray(params.section)
      ? params.section[0]
      : params.section;
    if (value === 'terms' || value === 'compliance') {
      return value;
    }
    return 'privacy';
  }, [params.section]);

  function scrollToSection(key: LegalSection) {
    const y = offsets.current[key];
    if (y === undefined) {
      return;
    }
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
  }

  useEffect(() => {
    scrollToSection(section);
  }, [section]);

  function rememberOffset(key: LegalSection) {
    return (event: LayoutChangeEvent) => {
      offsets.current[key] = event.nativeEvent.layout.y;
      if (key === section) {
        scrollToSection(key);
      }
    };
  }

  async function handleRestore() {
    setBusy(true);
    setMessage(null);
    const result = await restore();
    setBusy(false);
    if (result.ok) {
      setMessage('Purchases restored. Your claim pack is unlocked.');
      return;
    }
    setMessage(result.error ?? 'No purchase was restored.');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.container}>
        <SecondaryButton label="Back" onPress={() => router.back()} />
        <Title>Privacy, terms and compliance</Title>
        <Body>
          UK Tax Refund Finder is an independent personal tax calculator. Read
          how your data is handled, what this tool is, and how purchases work.
        </Body>

        <View
          onLayout={rememberOffset('privacy')}
          style={[styles.card, section === 'privacy' && styles.cardHighlight]}
        >
          <Text style={styles.cardTitle}>{LEGAL_PRIVACY.title}</Text>
          <Body>{LEGAL_PRIVACY.localProcessing}</Body>
          <Body>{LEGAL_PRIVACY.neverLeaves}</Body>
          <Body>{LEGAL_PRIVACY.noSale}</Body>
        </View>

        <View
          onLayout={rememberOffset('terms')}
          style={[styles.card, section === 'terms' && styles.cardHighlight]}
        >
          <Text style={styles.cardTitle}>{LEGAL_TERMS.title}</Text>
          <Body>{LEGAL_TERMS.diy}</Body>
          <Body>{LEGAL_TERMS.unlockOnly}</Body>
          <Body>{LEGAL_PURCHASES.billing}</Body>
          <Body>{LEGAL_PURCHASES.taxPack}</Body>
          <Body>{LEGAL_PURCHASES.annualPass}</Body>
          <Body>{LEGAL_PURCHASES.restore}</Body>
          <PrimaryButton
            label={busy ? 'Please wait…' : 'Restore Purchases'}
            onPress={handleRestore}
            disabled={busy}
          />
          {unlocked ? (
            <Muted>This device currently has the claim pack unlocked.</Muted>
          ) : null}
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </View>

        <View
          onLayout={rememberOffset('compliance')}
          style={[
            styles.card,
            section === 'compliance' && styles.cardHighlight,
          ]}
        >
          <Text style={styles.cardTitle}>{LEGAL_DISCLAIMER.title}</Text>
          <ComplianceBanner />
          <Body>{LEGAL_DISCLAIMER.mathOnly}</Body>
          <Body>{LEGAL_DISCLAIMER.notAdvice}</Body>
          <Text style={styles.sectionLabel}>Official GOV.UK sources</Text>
          {OFFICIAL_GOV_UK_LINKS.map((link) => (
            <Pressable
              key={link.url}
              accessibilityRole="link"
              onPress={() => openGovUkUrl(link.url)}
              style={styles.govLink}
            >
              <Text style={styles.govLinkLabel}>{link.label}</Text>
              <Muted>{link.url}</Muted>
            </Pressable>
          ))}
        </View>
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
  cardHighlight: {
    borderColor: colors.primary,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 4,
  },
  govLink: {
    minHeight: tapTarget,
    justifyContent: 'center',
    gap: 2,
  },
  govLinkLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  message: {
    fontSize: 15,
    color: colors.ink,
  },
});
