import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COMPLIANCE } from '../src/engine';

export default function HomeScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.kicker}>Tax year 2026–27</Text>
      <Text style={styles.title}>UK Tax Allowance & Refund Finder</Text>
      <Text style={styles.subtitle}>
        DIY estimates for allowances, reliefs, and tax traps. You claim directly
        on GOV.UK.
      </Text>

      <View style={styles.notice} accessibilityRole="text">
        <Text style={styles.noticeTitle}>Compliance notice</Text>
        <Text style={styles.noticeBody}>{COMPLIANCE.independentToolNotice}</Text>
        <Text style={styles.noticeBody}>{COMPLIANCE.diySelfClaimNotice}</Text>
      </View>

      <Text style={styles.placeholder}>
        Phase 1 engine is ready. Phase 2 will plug the checkup questionnaire and
        results into this shell.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f7f4ee',
    paddingHorizontal: 24,
    paddingVertical: 32,
    gap: 16,
  },
  kicker: {
    fontSize: 13,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: '#3f4a3c',
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: '#1b2418',
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: '#334033',
  },
  notice: {
    backgroundColor: '#fff8e8',
    borderColor: '#c4a35a',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#5c4813',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  noticeBody: {
    fontSize: 15,
    lineHeight: 22,
    color: '#3d3418',
  },
  placeholder: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5b6558',
  },
});
