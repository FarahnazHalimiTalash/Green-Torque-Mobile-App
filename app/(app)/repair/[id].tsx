import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EstimateConsentForm } from '@/components/ui/EstimateConsentForm';
import { EstimateDecisionBox } from '@/components/ui/EstimateDecisionBox';
import {
  approvedEstimateTotal,
  EstimateLineDecisions,
  type LineDecisionMap,
} from '@/components/ui/EstimateLineDecisions';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StatusTimeline } from '@/components/ui/StatusTimeline';
import { WorkVideo } from '@/components/ui/WorkVideo';
import { colors, fonts, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { dueChargesForOrder, dueTotal } from '@/lib/billing';
import { formatDateTime, formatMoney, pauseReasonCopy } from '@/lib/format';
import { shopMediaUrl } from '@/lib/shop-api';
import type { Estimate } from '@/types';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';

function initialDecisions(estimate: Estimate): LineDecisionMap {
  return Object.fromEntries(
    estimate.lines.map((line) => [line.id, line.customerDecision === 'declined' ? 'declined' : 'approved']),
  ) as LineDecisionMap;
}

export default function RepairDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    repairOrders,
    respondToEstimate,
    payments,
    paymentMethods,
    profile,
    submitPickupAcknowledgment,
  } = useApp();
  const [pickupNote, setPickupNote] = useState('');
  const [pickupSignature, setPickupSignature] = useState('');
  const [submittingPickup, setSubmittingPickup] = useState(false);
  const [mainLineDecisions, setMainLineDecisions] = useState<LineDecisionMap>({});
  const [problemLineDecisions, setProblemLineDecisions] = useState<Record<string, LineDecisionMap>>({});
  const order = repairOrders.find((item) => item.id === id);

  const seededMain = useMemo(() => {
    if (!order?.estimate) return {};
    return initialDecisions(order.estimate);
  }, [order?.estimate]);

  if (!order) {
    return (
      <Screen>
        <Text style={styles.title}>This repair order isn’t available.</Text>
      </Screen>
    );
  }

  const repairOrderId = order.id;
  const closed = order.status === 'picked_up' || order.status === 'cancelled';
  const acknowledgment = order.pickupAcknowledgment;
  const due = dueChargesForOrder(order, payments);
  const balance = dueTotal(due);
  const payGate = order.paymentRequiredBeforePickup !== false && balance > 0;
  const needsPickupSign =
    !acknowledgment &&
    (order.status === 'ready' || order.status === 'picked_up' || order.status === 'invoiced') &&
    !payGate;
  const visibleNotes = order.notes.filter((note) => note.visibleToCustomer);
  const visibleMedia = order.media.filter((item) => item.visibleToCustomer);
  const estimate = order.estimate;
  const diagnosis = order.diagnosisCharge;
  const paid = payments.filter((item) => item.repairOrderId === order.id);
  const pauseLabel = order.pauseReason ? pauseReasonCopy[order.pauseReason] : null;
  const mainDecisions =
    Object.keys(mainLineDecisions).length > 0 ? mainLineDecisions : seededMain;

  async function submitPickup() {
    setSubmittingPickup(true);
    try {
      await submitPickupAcknowledgment(repairOrderId, pickupNote, pickupSignature);
      setPickupNote('');
      setPickupSignature('');
    } catch (error) {
      Alert.alert('Couldn’t confirm', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSubmittingPickup(false);
    }
  }

  return (
    <Screen>
      <StatusBadge status={order.status} />
      <Text style={styles.title}>Repair order #{order.number}</Text>
      <Text style={styles.meta}>
        {order.serviceSummary}
        {order.bayName ? ` · ${order.bayName}` : ''}
      </Text>
      {pauseLabel ? <Text style={styles.pause}>{pauseLabel}</Text> : null}
      {order.etaAt ? <Text style={styles.meta}>ETA {formatDateTime(order.etaAt)}</Text> : null}
      {closed ? <Text style={styles.meta}>Completed — view only</Text> : null}

      <Card>
        <Text style={styles.label}>Status</Text>
        <StatusTimeline status={order.status} />
      </Card>

      {due.length || paid.length ? (
        <Card>
          <View style={styles.row}>
            <Icon name="card" size={20} color={colors.primary} />
            <Text style={styles.label}>Payment</Text>
          </View>
          {due.map((item) => (
            <Text key={item.sourceId} style={styles.body}>
              Due · {item.description} · {formatMoney(item.amount)}
            </Text>
          ))}
          {paid.map((item) => (
            <Text key={item.id} style={styles.meta}>
              Paid {formatMoney(item.amount)} · {item.methodBrand} •••• {item.methodLast4}
            </Text>
          ))}
          {payGate ? (
            <Text style={styles.pause}>Please pay {formatMoney(balance)} before pickup.</Text>
          ) : null}
          {due.length ? (
            <Button
              label={
                paymentMethods.length
                  ? `Pay ${formatMoney(dueTotal(due))}`
                  : 'Add a payment method to pay'
              }
              onPress={() => router.push('/(app)/payments')}
            />
          ) : null}
        </Card>
      ) : null}

      {diagnosis?.status === 'sent' ? (
        <Card>
          <Text style={styles.label}>Diagnosis fee</Text>
          <Text style={styles.amount}>{formatMoney(diagnosis.amount)}</Text>
          <Text style={styles.body}>{diagnosis.description || 'Vehicle diagnosis'}</Text>
          <Text style={styles.meta}>
            Covers inspection after check-in. This fee still applies if you decline recommended repairs.
          </Text>
        </Card>
      ) : null}

      {estimate ? (
        <Card>
          <Text style={styles.label}>Recommended repairs</Text>
          <Text style={styles.amount}>
            {formatMoney(
              estimate.status === 'sent'
                ? approvedEstimateTotal(estimate.lines, mainDecisions)
                : estimate.amount,
            )}
          </Text>
          <EstimateLineDecisions
            lines={estimate.lines}
            decisions={mainDecisions}
            onChange={setMainLineDecisions}
            editable={!closed && estimate.status === 'sent'}
          />
          <EstimateDecisionBox status={estimate.status} />
          {!closed && estimate.status === 'sent' ? (
            <EstimateConsentForm
              accountFullName={profile?.fullName}
              approveLabel="Approve selected work"
              declineLabel="Decline"
              onApprove={(signatureFullName) =>
                respondToEstimate(
                  order.id,
                  'approved',
                  estimate.id,
                  signatureFullName,
                  estimate.lines.map((line) => ({
                    lineId: line.id,
                    decision: mainDecisions[line.id] ?? 'approved',
                  })),
                )
              }
              onDecline={() => respondToEstimate(order.id, 'declined', estimate.id)}
            />
          ) : null}
          {estimate.status === 'approved' && estimate.consent ? (
            <View style={styles.consentRecord}>
              <Text style={styles.label}>Authorization on file</Text>
              <Text style={styles.signature}>{estimate.consent.signatureFullName}</Text>
              <Text style={styles.meta}>
                Signed {formatDateTime(estimate.consent.signedAt)} · Terms {estimate.consent.termsVersion}
              </Text>
            </View>
          ) : null}
        </Card>
      ) : null}

      {(order.foundProblems ?? []).map((problem) => {
        const decisions =
          problemLineDecisions[problem.id] ?? initialDecisions(problem.estimate);
        return (
          <Card key={problem.id}>
            <View style={styles.row}>
              <Icon name="alert" size={20} color={colors.warning} />
              <Text style={styles.label}>Additional finding</Text>
            </View>
            <Text style={styles.body}>{problem.summary}</Text>
            <Text style={styles.amount}>
              {formatMoney(
                problem.estimate.status === 'sent'
                  ? approvedEstimateTotal(problem.estimate.lines, decisions)
                  : problem.estimate.amount,
              )}
            </Text>
            <EstimateLineDecisions
              lines={problem.estimate.lines}
              decisions={decisions}
              onChange={(next) =>
                setProblemLineDecisions((current) => ({ ...current, [problem.id]: next }))
              }
              editable={!closed && problem.estimate.status === 'sent'}
            />
            <EstimateDecisionBox status={problem.estimate.status} variant="found_problem" />
            {!closed && problem.estimate.status === 'sent' ? (
              <EstimateConsentForm
                accountFullName={profile?.fullName}
                approveLabel="Approve selected work"
                declineLabel="Decline"
                onApprove={(signatureFullName) =>
                  respondToEstimate(
                    order.id,
                    'approved',
                    problem.estimate.id,
                    signatureFullName,
                    problem.estimate.lines.map((line) => ({
                      lineId: line.id,
                      decision: decisions[line.id] ?? 'approved',
                    })),
                  )
                }
                onDecline={() => respondToEstimate(order.id, 'declined', problem.estimate.id)}
              />
            ) : null}
            {problem.estimate.status === 'approved' && problem.estimate.consent ? (
              <View style={styles.consentRecord}>
                <Text style={styles.label}>Authorization on file</Text>
                <Text style={styles.signature}>{problem.estimate.consent.signatureFullName}</Text>
                <Text style={styles.meta}>
                  Signed {formatDateTime(problem.estimate.consent.signedAt)} · Terms{' '}
                  {problem.estimate.consent.termsVersion}
                </Text>
              </View>
            ) : null}
          </Card>
        );
      })}

      {visibleNotes.length ? (
        <Card>
          <Text style={styles.label}>Shop notes</Text>
          {visibleNotes.map((note) => (
            <View key={note.id}>
              <Text style={styles.body}>{note.body}</Text>
              <Text style={styles.meta}>{formatDateTime(note.createdAt)}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {payGate && (order.status === 'ready' || order.status === 'invoiced') ? (
        <Card>
          <Text style={styles.label}>Pickup unavailable</Text>
          <Text style={styles.body}>
            Please pay the remaining balance before confirming pickup.
          </Text>
          <Button label="Pay now" onPress={() => router.push('/(app)/payments')} />
        </Card>
      ) : null}

      {needsPickupSign ? (
        <Card>
          <View style={styles.row}>
            <Icon name="edit" size={20} color={colors.primary} />
            <Text style={styles.label}>Confirm pickup</Text>
          </View>
          <Text style={styles.body}>
            Confirm you received your vehicle and that everything looks good. Your note and signature
            can’t be edited after you submit.
          </Text>
          <Input
            label="Note"
            value={pickupNote}
            onChangeText={setPickupNote}
            placeholder="I received my vehicle and everything looks good."
            multiline
            autoCapitalize="sentences"
          />
          <Input
            label="Full name signature"
            value={pickupSignature}
            onChangeText={setPickupSignature}
            placeholder={profile?.fullName ?? 'Type your full name'}
            autoCapitalize="words"
          />
          <Text style={styles.meta}>
            Must match your account name{profile?.fullName ? `: ${profile.fullName}` : ''}.
          </Text>
          <Button
            label="Confirm pickup"
            onPress={submitPickup}
            loading={submittingPickup}
            disabled={!pickupNote.trim() || !pickupSignature.trim()}
          />
        </Card>
      ) : null}

      {acknowledgment ? (
        <Card>
          <View style={styles.row}>
            <Icon name="shield" size={20} color={colors.primary} />
            <Text style={styles.label}>Pickup confirmation</Text>
          </View>
          <Text style={styles.body}>{acknowledgment.note}</Text>
          <Text style={styles.signature}>{acknowledgment.signatureFullName}</Text>
          <Text style={styles.meta}>
            Signed {formatDateTime(acknowledgment.signedAt)}
          </Text>
        </Card>
      ) : null}

      {visibleMedia.length ? (
        <Card>
          <Text style={styles.label}>Work photos & videos</Text>
          {visibleMedia.map((item) => (
            <View key={item.id} style={styles.media}>
              {item.uri && item.kind === 'video_clip' ? (
                <WorkVideo uri={item.uri} caption={item.caption} />
              ) : item.uri && item.kind === 'photo' ? (
                <>
                  <Image source={{ uri: shopMediaUrl(item.uri) }} style={styles.photo} />
                  {item.caption ? <Text style={styles.body}>{item.caption}</Text> : null}
                </>
              ) : (
                <>
                  <Text style={styles.mediaKind}>
                    {item.kind === 'video_clip' ? 'Video update' : item.kind.replaceAll('_', ' ')}
                  </Text>
                  <Text style={styles.body}>{item.caption}</Text>
                </>
              )}
              <Text style={styles.meta}>{formatDateTime(item.createdAt)}</Text>
            </View>
          ))}
        </Card>
      ) : (
        <Card>
          <Text style={styles.label}>Work photos & videos</Text>
          <Text style={styles.body}>
            Photos and short video updates will appear here as the shop documents the work.
          </Text>
        </Card>
      )}

      <Button label="Message the shop" variant="ghost" onPress={() => router.push('/(app)/messages')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 28,
    fontFamily: fonts.display,
    letterSpacing: -0.5,
    marginTop: 12,
  },
  meta: {
    color: colors.textMuted,
    marginBottom: 6,
    marginTop: 4,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: fonts.body,
  },
  pause: {
    color: colors.warning,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    marginTop: 4,
  },
  label: {
    color: colors.primaryDark,
    fontFamily: fonts.caption,
    letterSpacing: 0.8,
    fontSize: 12,
    textTransform: 'uppercase',
  },
  amount: {
    color: colors.text,
    fontSize: 28,
    fontFamily: fonts.display,
  },
  body: {
    color: colors.text,
    lineHeight: 22,
    fontSize: 16,
    fontFamily: fonts.body,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  media: {
    gap: 4,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
  },
  mediaKind: {
    color: colors.primaryDeep,
    fontFamily: fonts.bodyBold,
  },
  signature: {
    color: colors.text,
    fontSize: 22,
    fontFamily: fonts.displayMedium,
    fontStyle: 'italic',
    marginTop: 8,
  },
  consentRecord: {
    marginTop: 12,
    gap: 4,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
