import { Card } from '@/components/ui/Card';
import { FadeIn } from '@/components/ui/FadeIn';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { colors, fonts, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { formatDate, formatMoney, vehicleLabel } from '@/lib/format';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Filter = 'all' | 'active' | 'completed' | 'cancelled';

export default function HistoryScreen() {
  const { repairOrders, appointments, vehicles, payments } = useApp();
  const [filter, setFilter] = useState<Filter>('all');

  const history = useMemo(() => {
    const sorted = [...repairOrders].sort((a, b) => +new Date(b.openedAt) - +new Date(a.openedAt));
    return sorted.filter((order) => {
      if (filter === 'active') {
        return order.status !== 'picked_up' && order.status !== 'cancelled';
      }
      if (filter === 'completed') return order.status === 'picked_up';
      if (filter === 'cancelled') return order.status === 'cancelled';
      return true;
    });
  }, [filter, repairOrders]);

  const spent = useMemo(
    () => payments.reduce((sum, item) => sum + item.amount, 0),
    [payments],
  );

  return (
    <Screen includeTopInset={false}>
      <FadeIn>
        <PageHeader title="History" />
        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            {repairOrders.length} service visit{repairOrders.length === 1 ? '' : 's'} ·{' '}
            {formatMoney(spent)} paid
          </Text>
        </View>
        <View style={styles.filters}>
          {(
            [
              ['all', 'All'],
              ['active', 'In progress'],
              ['completed', 'Completed'],
              ['cancelled', 'Cancelled'],
            ] as const
          ).map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => setFilter(key)}
              style={[styles.chip, filter === key && styles.chipOn]}>
              <Text style={[styles.chipText, filter === key && styles.chipTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </FadeIn>

      {history.length === 0 && appointments.length === 0 ? (
        <FadeIn delay={80}>
          <Card tone="quiet">
            <Text style={styles.empty}>Your service history will show up here.</Text>
          </Card>
        </FadeIn>
      ) : null}

      <View style={{ gap: 12 }}>
        {history.map((order, index) => {
          const vehicle = vehicles.find((item) => item.id === order.vehicleId);
          const paidHere = payments
            .filter((item) => item.repairOrderId === order.id)
            .reduce((sum, item) => sum + item.amount, 0);
          return (
            <FadeIn key={order.id} delay={70 + index * 45}>
              <Card onPress={() => router.push(`/(app)/repair/${order.id}`)}>
                <StatusBadge status={order.status} />
                <Text style={styles.name}>
                  #{order.number} · {order.serviceSummary}
                </Text>
                <Text style={styles.meta}>
                  {vehicle ? vehicleLabel(vehicle) : 'Vehicle'} · {formatDate(order.openedAt)}
                  {paidHere > 0
                    ? ` · Paid ${formatMoney(paidHere)}`
                    : order.estimate
                      ? ` · Est. ${formatMoney(order.estimate.amount)}`
                      : ''}
                </Text>
              </Card>
            </FadeIn>
          );
        })}
        {filter === 'all' || filter === 'active'
          ? appointments
              .filter((item) => !repairOrders.some((order) => order.appointmentId === item.id))
              .map((appointment, index) => (
                <FadeIn key={appointment.id} delay={90 + index * 45}>
                  <Card onPress={() => router.push(`/(app)/appointment/${appointment.id}`)}>
                    <StatusBadge status={appointment.status} />
                    <Text style={styles.name}>Appointment</Text>
                    <Text style={styles.meta}>{formatDate(appointment.scheduledAt)}</Text>
                  </Card>
                </FadeIn>
              ))
          : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: {
    marginBottom: 10,
  },
  summaryText: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  chipTextOn: {
    color: colors.primaryDeep,
    fontFamily: fonts.bodyBold,
  },
  empty: {
    color: colors.text,
    fontSize: 20,
    fontFamily: fonts.displayMedium,
  },
  name: {
    color: colors.text,
    fontSize: 17,
    fontFamily: fonts.displayMedium,
  },
  meta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    lineHeight: 21,
    fontSize: 14,
  },
});
