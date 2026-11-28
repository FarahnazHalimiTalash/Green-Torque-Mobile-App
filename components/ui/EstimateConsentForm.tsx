import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, fonts, radius } from '@/constants/theme';
import { ESTIMATE_CONSENT_TERMS } from '@/lib/estimate-consent';

type Props = {
  accountFullName?: string;
  busy?: boolean;
  onApprove: (signatureFullName: string) => Promise<void> | void;
  onDecline: () => Promise<void> | void;
  approveLabel?: string;
  declineLabel?: string;
};

/** Legal work-authorization + full-name signature before approving further service. */
export function EstimateConsentForm({
  accountFullName,
  busy,
  onApprove,
  onDecline,
  approveLabel = 'Sign and approve',
  declineLabel = 'Decline estimate',
}: Props) {
  const [signature, setSignature] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function approve() {
    setError('');
    if (!agreed) {
      setError('You must agree to the work authorization terms.');
      return;
    }
    if (signature.trim().length < 3) {
      setError('Type your full name as your signature.');
      return;
    }
    setSubmitting(true);
    try {
      await onApprove(signature.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit authorization.');
    } finally {
      setSubmitting(false);
    }
  }

  async function decline() {
    setError('');
    setSubmitting(true);
    try {
      await onDecline();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not decline.');
    } finally {
      setSubmitting(false);
    }
  }

  const loading = Boolean(busy || submitting);

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Work authorization</Text>
      <Text style={styles.lead}>
        Before the shop continues further service on your vehicle, review these terms and sign with your
        full name.
      </Text>
      <View style={styles.termsBox}>
        <Text style={styles.terms}>{ESTIMATE_CONSENT_TERMS}</Text>
      </View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
        onPress={() => setAgreed((value) => !value)}
        style={styles.checkRow}>
        <View style={[styles.checkbox, agreed && styles.checkboxOn]}>
          {agreed ? <Text style={styles.checkMark}>✓</Text> : null}
        </View>
        <Text style={styles.checkLabel}>I have read and agree to these terms.</Text>
      </Pressable>
      <Input
        label="Signature (full name)"
        value={signature}
        onChangeText={setSignature}
        placeholder={accountFullName ?? 'Type your full name'}
        autoCapitalize="words"
      />
      <Text style={styles.meta}>
        Signature must match your account name
        {accountFullName ? `: ${accountFullName}` : ''}.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        label={approveLabel}
        onPress={approve}
        loading={loading}
        disabled={!agreed || !signature.trim()}
      />
      <Button label={declineLabel} variant="danger" onPress={decline} disabled={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
    marginTop: 8,
  },
  heading: {
    color: colors.primaryDark,
    fontFamily: fonts.caption,
    letterSpacing: 0.8,
    fontSize: 12,
    textTransform: 'uppercase',
  },
  lead: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
  },
  termsBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    padding: 14,
    maxHeight: 220,
  },
  terms: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    backgroundColor: colors.white,
  },
  checkboxOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  checkMark: {
    color: colors.primaryDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    lineHeight: 16,
  },
  checkLabel: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 21,
  },
  meta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    marginTop: -4,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodyMedium,
  },
});
