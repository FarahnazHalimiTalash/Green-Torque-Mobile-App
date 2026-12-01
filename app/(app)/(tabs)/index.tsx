import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EstimateDecisionBox } from '@/components/ui/EstimateDecisionBox';
import { FadeIn } from '@/components/ui/FadeIn';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { VehiclePhoto } from '@/components/ui/VehiclePhoto';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { dueChargesForOrder, dueTotal } from '@/lib/billing';
import { paymentMethodLabel } from '@/lib/card';
import { formatMoney, formatVehicleIdentity, repairTimeline, vehicleLabel } from '@/lib/format';
import type { RepairStatus } from '@/types';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

function CompactProgress({ status }: { status: RepairStatus }) {
  const currentIndex = repairTimeline.indexOf(status as (typeof repairTimeline)[number]);
  return (
    <View style={styles.progress}>
      {repairTimeline.map((step, index) => {
        const done = index <= currentIndex;
        return <View key={step} style={[styles.progressSeg, done && styles.progressSegOn]} />;
      })}
    </View>
  );
}

export default function HomeScreen() {
  const { profile, selectedVehicle, activeRepair, signOut, liveWithShop, paymentMethods, payments } =
    useApp();
  const due = activeRepair ? dueChargesForOrder(activeRepair, payments) : [];
  const card = paymentMethods[0];
  const firstName = profile?.fullName.split(' ')[0] ?? 'there';
  const pendingEstimates = (activeRepair?.foundProblems ?? []).filter(
    (item) => item.estimate.status === 'sent',
  );
  const hasMainEstimate = activeRepair?.estimate?.status === 'sent';

  return (
    <Screen includeTopInset={false}>
      <FadeIn>
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Welcome, {firstName}</Text>
          </View>
          {liveWithShop ? (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Live</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.quickLinks}>
          <Pressable
            style={styles.quickLink}
            onPress={() => router.push('/(app)/(tabs)/book')}
            accessibilityRole="button">
            <Icon name="book" size={18} color={colors.primaryDeep} />
            <Text style={styles.quickLinkText}>Book</Text>
          </Pressable>
          <Pressable
            style={styles.quickLink}
            onPress={() => router.push('/(app)/(tabs)/history')}
            accessibilityRole="button">
            <Icon name="history" size={18} color={colors.primaryDeep} />
            <Text style={styles.quickLinkText}>History</Text>
          </Pressable>
          <Pressable
            style={styles.quickLink}
            onPress={() => router.push('/(app)/(tabs)/vehicles')}
            accessibilityRole="button">
            <Icon name="vehicles" size={18} color={colors.primaryDeep} />
            <Text style={styles.quickLinkText}>Vehicles</Text>
          </Pressable>
        </View>
      </FadeIn>

      <FadeIn delay={60}>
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

      <FadeIn delay={110}>
        <SectionHeader title="Current service" />
        {activeRepair ? (
          <Card compact style={styles.listCard}>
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
            <CompactProgress status={activeRepair.status} />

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

      <FadeIn delay={160}>
        <SectionHeader title="Payment" />
        <Card compact onPress={() => router.push('/(app)/payments')} style={styles.listCard}>
          <View style={styles.vehicleRow}>
            <View style={styles.payIcon}>
              <Icon name="card" size={18} color={colors.primaryDeep} tiled />
            </View>
            <View style={styles.vehicleCopy}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {card ? paymentMethodLabel(card) : 'Add a payment method'}
              </Text>
              {due.length && activeRepair ? (
                <Text style={styles.muted} numberOfLines={1}>
                  {formatMoney(dueTotal(due))} due · RO #{activeRepair.number}
                </Text>
              ) : null}
            </View>
            <Icon name="chevronRight" size={18} color={colors.textDim} />
          </View>
        </Card>
      </FadeIn>

      <FadeIn delay={200}>
        <Card compact onPress={() => router.push('/(app)/account')} style={styles.listCard}>
          <View style={styles.vehicleRow}>
            <View style={styles.payIcon}>
              <Icon name="person" size={18} color={colors.primaryDeep} />
            </View>
            <View style={styles.vehicleCopy}>
              <Text style={styles.rowTitle}>Account</Text>
            </View>
            <Icon name="chevronRight" size={18} color={colors.textDim} />
          </View>
        </Card>
      </FadeIn>

      <Pressable onPress={signOut} style={styles.signOut} hitSlop={8}>
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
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
  quickLinks: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  quickLink: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  quickLinkText: {
    color: colors.text,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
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
    fontSize: 17,
    fontFamily: fonts.displayMedium,
    letterSpacing: -0.3,
    lineHeight: 22,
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
  payIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOut: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 8,
  },
  signOutText: {
    color: colors.textDim,
    fontSize: 13,
    fontFamily: fonts.bodyMedium,
  },
});
