import { useEffect, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COMPLIANCE } from '../data/rates-2026-27';
import { parseGbpInput } from './format';
import { colors, spacing, tapTarget } from './theme';

export function Screen({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function ComplianceBanner() {
  return (
    <View style={styles.notice} accessibilityRole="text">
      <Text style={styles.noticeTitle}>{COMPLIANCE.independentToolNotice}</Text>
      <Text style={styles.noticeBody}>{COMPLIANCE.diySelfClaimNotice}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && styles.primaryPressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryPressed]}
    >
      <Text style={styles.secondaryLabel}>{label}</Text>
    </Pressable>
  );
}

export function ChoiceButton({
  label,
  hint,
  selected,
  onPress,
}: {
  label: string;
  hint?: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceSelected,
        pressed && styles.choicePressed,
      ]}
    >
      <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>
        {label}
      </Text>
      {hint ? <Text style={styles.choiceHint}>{hint}</Text> : null}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function CurrencyField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState(value === undefined ? '' : String(value));

  useEffect(() => {
    setDraft((current) => {
      const cleaned = current.replace(/[£,\s]/g, '');
      if (value === undefined) {
        return cleaned === '' ? current : '';
      }
      if (parseGbpInput(current) === value) {
        return current;
      }
      return String(value);
    });
  }, [value]);

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType="decimal-pad"
        inputMode="decimal"
        placeholder={placeholder ?? '£0'}
        placeholderTextColor={colors.faint}
        value={draft}
        onChangeText={(text) => {
          setDraft(text);
          const cleaned = text.replace(/[£,\s]/g, '');
          if (cleaned === '') {
            onChange(undefined);
            return;
          }
          if (cleaned === '.' || cleaned.endsWith('.')) {
            const head = cleaned.slice(0, -1);
            if (head === '') {
              return;
            }
            const parsedHead = parseGbpInput(head);
            if (parsedHead !== undefined) {
              onChange(parsedHead);
            }
            return;
          }
          const parsed = parseGbpInput(text);
          if (parsed !== undefined) {
            onChange(parsed);
          }
        }}
        style={styles.input}
      />
    </View>
  );
}

export function ProgressBar({
  index,
  total,
  label,
}: {
  index: number;
  total: number;
  label: string;
}) {
  const width = `${Math.max(8, Math.round((index / total) * 100))}%` as const;
  return (
    <View style={styles.progressWrap}>
      <Text style={styles.progressLabel}>{label}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width }]} />
      </View>
    </View>
  );
}

export function Badge({ label }: { label: string }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: colors.ink,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.faint,
  },
  notice: {
    backgroundColor: colors.noticeBg,
    borderColor: colors.noticeBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    gap: 8,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.noticeInk,
  },
  noticeBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.noticeInk,
  },
  primaryButton: {
    minHeight: tapTarget,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  primaryPressed: {
    backgroundColor: colors.primaryPressed,
  },
  disabled: {
    opacity: 0.45,
  },
  primaryLabel: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: tapTarget,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  secondaryPressed: {
    backgroundColor: colors.chip,
  },
  secondaryLabel: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '600',
  },
  choice: {
    minHeight: tapTarget,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    justifyContent: 'center',
    gap: 4,
  },
  choiceSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  choicePressed: {
    opacity: 0.9,
  },
  choiceLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  choiceLabelSelected: {
    color: colors.primary,
  },
  choiceHint: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  chip: {
    minHeight: 48,
    borderRadius: 999,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipLabel: {
    color: colors.ink,
    fontWeight: '600',
  },
  chipLabelSelected: {
    color: colors.white,
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  input: {
    minHeight: tapTarget,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    fontSize: 20,
    color: colors.ink,
  },
  progressWrap: {
    gap: 8,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.3,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    backgroundColor: colors.primary,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeLabel: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
});
