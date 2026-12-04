import { colors, fonts, radius, spacing } from '@/constants/theme';
import { formatMoney } from '@/lib/format';
import type { EstimateLine } from '@/types';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export type LineDecisionMap = Record<string, 'approved' | 'declined'>;

type Props = {
  lines: EstimateLine[];
  decisions: LineDecisionMap;
  onChange: (next: LineDecisionMap) => void;
  editable?: boolean;
};

const urgencyCopy = {
  now: 'Recommended now',
  soon: 'Recommended soon',
  wait: 'Can wait',
} as const;

export function EstimateLineDecisions({ lines, decisions, onChange, editable = true }: Props) {
  if (!lines.length) return null;

  return (
    <View style={styles.wrap}>
      {lines.map((line) => {
        const decision = decisions[line.id] ?? line.customerDecision ?? 'pending';
        return (
          <View key={line.id} style={styles.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.name}>
                {line.name} · {formatMoney(line.amount)}
              </Text>
              {line.why ? <Text style={styles.why}>{line.why}</Text> : null}
              {line.urgency ? <Text style={styles.urgency}>{urgencyCopy[line.urgency]}</Text> : null}
            </View>
            {editable ? (
              <View style={styles.toggles}>
                <Pressable
                  onPress={() => onChange({ ...decisions, [line.id]: 'approved' })}
                  style={[styles.chip, decision === 'approved' && styles.chipOk]}>
                  <Text style={[styles.chipText, decision === 'approved' && styles.chipTextOn]}>Yes</Text>
                </Pressable>
                <Pressable
                  onPress={() => onChange({ ...decisions, [line.id]: 'declined' })}
                  style={[styles.chip, decision === 'declined' && styles.chipNo]}>
                  <Text style={[styles.chipText, decision === 'declined' && styles.chipTextOn]}>No</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.locked}>
                {decision === 'approved' ? 'Approved' : decision === 'declined' ? 'Declined' : 'Pending'}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

export function approvedEstimateTotal(lines: EstimateLine[], decisions: LineDecisionMap) {
  return lines
    .filter((line) => (decisions[line.id] ?? 'approved') === 'approved')
    .reduce((sum, line) => sum + line.amount, 0);
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  why: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  urgency: {
    color: colors.primaryDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  toggles: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    minWidth: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
  },
  chipOk: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipNo: {
    backgroundColor: colors.dangerMuted,
    borderColor: colors.danger,
  },
  chipText: {
    color: colors.textMuted,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  chipTextOn: {
    color: colors.text,
  },
  locked: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    marginTop: spacing.xs,
  },
});
