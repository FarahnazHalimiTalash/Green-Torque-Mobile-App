import { createId } from '@/lib/ids';
import { vehicleLabel } from '@/lib/format';
import type { AccountState } from '@/types';

export const PM_MILE_INTERVAL = 5000;
export const PM_DAY_INTERVAL = 180;
export const PM_REMINDER_COOLDOWN_DAYS = 14;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysBetween(fromIso: string, to = Date.now()) {
  return (to - new Date(fromIso).getTime()) / MS_PER_DAY;
}

/** Offline/local reminder pass when the shop API is not connected. */
export function applyLocalMaintenanceReminders(account: AccountState): AccountState {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  let notifications = account.notifications;
  const vehicles = account.vehicles.map((vehicle) => {
    const lastPmAt = vehicle.lastPmAt ?? nowIso;
    const lastPmMileage = vehicle.lastPmMileage ?? vehicle.mileage;
    const nextVehicle = {
      ...vehicle,
      lastPmAt,
      lastPmMileage,
    };

    const milesDue = nextVehicle.mileage - lastPmMileage >= PM_MILE_INTERVAL;
    const timeDue = daysBetween(lastPmAt, now) >= PM_DAY_INTERVAL;
    if (!milesDue && !timeDue) return nextVehicle;

    if (
      nextVehicle.lastPmReminderAt &&
      daysBetween(nextVehicle.lastPmReminderAt, now) < PM_REMINDER_COOLDOWN_DAYS
    ) {
      return nextVehicle;
    }

    const label = vehicleLabel(nextVehicle);
    const reason = milesDue
      ? `about ${PM_MILE_INTERVAL.toLocaleString()} miles`
      : `about ${Math.round(PM_DAY_INTERVAL / 30)} months`;
    const title = 'Preventive maintenance due';
    const body = `${label} is due for preventive maintenance (${reason} since the last service). Book a visit when you’re ready.`;
    const already = notifications.some(
      (item) =>
        item.title === title &&
        item.body === body &&
        daysBetween(item.createdAt) < PM_REMINDER_COOLDOWN_DAYS,
    );
    if (!already) {
      notifications = [
        {
          id: createId('ntf'),
          title,
          body,
          createdAt: nowIso,
          read: false,
          href: '/(app)/(tabs)/book',
        },
        ...notifications,
      ];
    }

    return { ...nextVehicle, lastPmReminderAt: nowIso };
  });

  return { ...account, vehicles, notifications };
}
