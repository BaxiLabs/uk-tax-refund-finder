import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, tapTarget } from './theme';

const LINKS = [
  { label: 'Privacy', section: 'privacy' },
  { label: 'Terms', section: 'terms' },
  { label: 'Compliance', section: 'compliance' },
] as const;

export function LegalFooter() {
  const router = useRouter();

  return (
    <View style={styles.wrap}>
      {LINKS.map((link, index) => (
        <View key={link.section} style={styles.item}>
          {index > 0 ? <Text style={styles.dot}>·</Text> : null}
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${link.label} information`}
            onPress={() =>
              router.push({
                pathname: '/legal',
                params: { section: link.section },
              })
            }
            style={styles.link}
          >
            <Text style={styles.label}>{link.label}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing.sm,
    gap: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    color: colors.faint,
    paddingHorizontal: 6,
    fontSize: 14,
  },
  link: {
    minHeight: tapTarget,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    textDecorationLine: 'underline',
  },
});
