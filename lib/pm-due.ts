import { PM_DAY_INTERVAL, PM_MILE_INTERVAL } from '@/lib/maintenance-reminders';
import type { Vehicle } from '@/types';

export type PmDueInfo = {
  dueByMiles: number;
  dueByDate: Date;
  milesRemaining: number;
  daysRemaining: number;
  isDue: boolean;
  label: string;
};

/** Next preventive-maintenance checkpoint from last PM (or vehicle baseline). */
export function getPmDueInfo(vehicle: Vehicle, now = new Date()): PmDueInfo {
  const lastMiles = vehicle.lastPmMileage ?? vehicle.mileage;
  const lastAt = vehicle.lastPmAt ? new Date(vehicle.lastPmAt) : now;
  const dueByMiles = lastMiles + PM_MILE_INTERVAL;
  const dueByDate = new Date(lastAt.getTime() + PM_DAY_INTERVAL * 24 * 60 * 60 * 1000);
  const milesRemaining = dueByMiles - vehicle.mileage;
  const daysRemaining = Math.ceil((dueByDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
  const isDue = milesRemaining <= 0 || daysRemaining <= 0;

  let label: string;
  if (isDue) {
    label = 'Maintenance due';
  } else if (milesRemaining <= daysRemaining * 30) {
    label = `Maintenance in ${Math.max(milesRemaining, 0).toLocaleString()} mi`;
  } else {
    label = `Maintenance in ${Math.max(daysRemaining, 0)} days`;
  }

  return { dueByMiles, dueByDate, milesRemaining, daysRemaining, isDue, label };
}
