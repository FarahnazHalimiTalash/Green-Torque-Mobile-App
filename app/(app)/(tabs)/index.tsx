import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EstimateDecisionBox } from '@/components/ui/EstimateDecisionBox';
import { FadeIn } from '@/components/ui/FadeIn';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { VehiclePhoto } from '@/components/ui/VehiclePhoto';
import { SHOP_INFO } from '@/constants/shop-info';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { dueChargesForOrder, dueTotal } from '@/lib/billing';
import { formatDateTime, formatMoney, formatVehicleIdentity, pauseReasonCopy, repairTimeline, vehicleLabel } from '@/lib/format';
import type { RepairStatus } from '@/types';
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

function CompactProgress({ status }: { status: RepairStatus }) {
  const currentIndex = repairTimeline.indexOf(status as (typeof repairTimeline)[number]);
  return (
    <View style={styles.progress}>
      {repairTimeline.map((step, index) => {
        const done = currentIndex >= 0 && index <= currentIndex;
        return <View key={step} style={[styles.progressSeg, done && styles.progressSegOn]} />;
      })}
    </View>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: 'call' | 'chat' | 'navigate' | 'book';
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.quickAction} accessibilityRole="button">
      <View style={styles.quickIcon}>
        <Icon name={icon} size={18} color={colors.primaryDeep} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { profile, selectedVehicle, activeRepair, liveWithShop, payments } = useApp();
  const due = activeRepair ? dueChargesForOrder(activeRepair, payments) : [];
  const balance = dueTotal(due);
  const firstName = profile?.fullName.split(' ')[0] ?? 'there';
  const pendingEstimates = (activeRepair?.foundProblems ?? []).filter(
    (item) => item.estimate.status === 'sent',
  );
  const hasMainEstimate = activeRepair?.estimate?.status === 'sent';
  const needsEstimateDecision = hasMainEstimate || pendingEstimates.length > 0;
  const payBeforePickup =
    !!activeRepair &&
    (activeRepair.status === 'ready' || activeRepair.status === 'invoiced') &&
    (activeRepair.paymentRequiredBeforePickup !== false) &&
    balance > 0;
  const pauseLabel =
    activeRepair?.pauseReason != null ? pauseReasonCopy[activeRepair.pauseReason] : null;

  return (
    <Screen includeTopInset={false}>
      <FadeIn>
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Hi, {firstName}</Text>
            <Text style={styles.welcomeSub}>
              {activeRepair ? 'Current status for your vehicle.' : 'Book service or manage your vehicles.'}
            </Text>
          </View>
          {liveWithShop ? (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Connected</Text>
            </View>
          ) : null}
        </View>
      </FadeIn>

      <FadeIn delay={40}>
        {activeRepair ? (
          <Card compact style={styles.statusHeroCard}>
            <View style={styles.serviceTop}>
              <StatusBadge status={activeRepair.status} />
              <Text style={styles.meta}>
                RO #{activeRepair.number}
                {activeRepair.bayName ? ` · ${activeRepair.bayName}` : ''}
              </Text>
            </View>
            <Text style={styles.serviceTitle} numberOfLines={2}>
              {activeRepair.serviceSummary}
            </Text>
            {selectedVehicle ? (
              <Text style={styles.muted} numberOfLines={1}>
                {vehicleLabel(selectedVehicle)} · {formatVehicleIdentity(selectedVehicle)}
              </Text>
            ) : null}
            {pauseLabel ? <Text style={styles.pauseText}>{pauseLabel}</Text> : null}
            {activeRepair.etaAt ? (
              <Text style={styles.muted}>ETA {formatDateTime(activeRepair.etaAt)}</Text>
            ) : null}
            <CompactProgress status={activeRepair.status} />

            {needsEstimateDecision ? (
              <Pressable
                onPress={() => router.push(`/(app)/repair/${activeRepair.id}`)}
                style={styles.bannerWarn}>
                <Icon name="alert" size={18} color={colors.warning} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>Estimate ready for review</Text>
                  <Text style={styles.bannerBody}>Review the details and approve or decline.</Text>
                </View>
                <Icon name="chevronRight" size={18} color={colors.textDim} />
              </Pressable>
            ) : null}

            {payBeforePickup ? (
              <Pressable onPress={() => router.push('/(app)/payments')} style={styles.bannerPay}>
                <Icon name="card" size={18} color={colors.primaryDeep} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>Payment due before pickup</Text>
                  <Text style={styles.bannerBody}>{formatMoney(balance)} remaining on this visit.</Text>
                </View>
                <Icon name="chevronRight" size={18} color={colors.textDim} />
              </Pressable>
            ) : null}

            {pendingEstimates.map((item) => (
              <EstimateDecisionBox key={item.id} status={item.estimate.status} variant="found_problem" />
            ))}
            {hasMainEstimate ? <EstimateDecisionBox status={activeRepair.estimate!.status} /> : null}

            <View style={styles.actionRow}>
              <Button
                label="Details"
                compact
                style={styles.actionBtn}
                onPress={() => router.push(`/(app)/repair/${activeRepair.id}`)}
              />
              <Button
                label="Message"
                variant="ghost"
                compact
                style={styles.actionBtn}
                onPress={() => router.push('/(app)/messages')}
              />
            </View>
          </Card>
        ) : (
          <Card compact tone="quiet" style={styles.listCard}>
            <View style={styles.emptyService}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>No active service</Text>
                <Text style={styles.muted}>Nothing in the shop right now.</Text>
              </View>
              <Button
                label="Book"
                compact
                style={styles.inlineBtn}
                onPress={() => router.push('/(app)/(tabs)/book')}
              />
            </View>
          </Card>
        )}
      </FadeIn>

      <FadeIn delay={90}>
        <View style={styles.quickRow}>
          <QuickAction
            icon="call"
            label="Call"
            onPress={() => Linking.openURL(`tel:${SHOP_INFO.phoneTel}`)}
          />
          <QuickAction
            icon="chat"
            label="Text"
            onPress={() => Linking.openURL(`sms:${SHOP_INFO.phoneTel}`)}
          />
          <QuickAction
            icon="navigate"
            label="Directions"
            onPress={() =>
              Linking.openURL(
                `https://maps.apple.com/?q=${encodeURIComponent(SHOP_INFO.mapsQuery)}`,
              )
            }
          />
          <QuickAction
            icon="book"
            label="Book"
            onPress={() => router.push('/(app)/(tabs)/book')}
          />
        </View>
      </FadeIn>

      <FadeIn delay={130}>
        {selectedVehicle ? (
          <Card
            compact
            onPress={() => router.push(`/(app)/vehicle/${selectedVehicle.id}`)}
            style={styles.listCard}>
            <View style={styles.vehicleRow}>
              <View style={styles.thumb}>
                <VehiclePhoto vehicle={selectedVehicle} height={64} style={styles.thumbPhoto} />
              </View>
              <View style={styles.vehicleCopy}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {vehicleLabel(selectedVehicle)}
                </Text>
                <Text style={styles.muted} numberOfLines={1}>
                  {formatVehicleIdentity(selectedVehicle)}
                </Text>
              </View>
              <Icon name="chevronRight" size={18} color={colors.textDim} />
            </View>
          </Card>
        ) : (
          <Card compact tone="quiet" style={styles.listCard}>
            <View style={styles.vehicleRow}>
              <View style={[styles.thumb, styles.thumbEmpty]}>
                <Icon name="car" size={26} color={colors.primary} />
              </View>
              <View style={styles.vehicleCopy}>
                <Text style={styles.rowTitle}>Add your vehicle</Text>
              </View>
              <Button
                label="Add"
                compact
                style={styles.inlineBtn}
                onPress={() => router.push('/(app)/vehicle/add')}
              />
            </View>
          </Card>
        )}
      </FadeIn>

      <FadeIn delay={170}>
        <Card compact onPress={() => router.push('/(app)/payments')} style={styles.listCard}>
          <View style={styles.vehicleRow}>
            <View style={styles.payIcon}>
              <Icon name="card" size={18} color={colors.primaryDeep} />
            </View>
            <View style={styles.vehicleCopy}>
              <Text style={styles.rowTitle}>Payment</Text>
              {balance > 0 && activeRepair ? (
                <Text style={styles.muted}>
                  {formatMoney(balance)} due · RO #{activeRepair.number}
                </Text>
              ) : (
                <Text style={styles.muted}>Saved cards and receipts</Text>
              )}
            </View>
            <Icon name="chevronRight" size={18} color={colors.textDim} />
          </View>
        </Card>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  hello: {
    color: colors.text,
    fontSize: 28,
    fontFamily: fonts.display,
    letterSpacing: -0.7,
  },
  welcomeSub: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.body,
    marginTop: 6,
    maxWidth: 340,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  liveText: {
    color: colors.primaryDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
  },
  listCard: {
    borderRadius: radius.md,
  },
  statusHeroCard: {
    borderRadius: radius.md,
    gap: 10,
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.bgElevated,
  },
  thumbPhoto: {
    width: 64,
    height: 64,
    borderRadius: 14,
  },
  thumbEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.displayMedium,
    letterSpacing: -0.25,
  },
  muted: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fonts.body,
  },
  meta: {
    color: colors.textDim,
    fontSize: 12,
    fontFamily: fonts.bodyMedium,
  },
  serviceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  serviceTitle: {
    color: colors.text,
    fontSize: 18,
    fontFamily: fonts.displayMedium,
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  pauseText: {
    color: colors.warning,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  progress: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
  progressSeg: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  progressSegOn: {
    backgroundColor: colors.primary,
  },
  bannerWarn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.warningMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.warning,
    padding: 12,
  },
  bannerPay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    padding: 12,
  },
  bannerTitle: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
  bannerBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
  },
  inlineBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    alignSelf: 'center',
  },
  emptyService: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontFamily: fonts.bodyMedium,
  },
  payIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
