import { createId } from "./ids";
import { vehicleLabel } from "./format";
import type { ShopState, Vehicle } from "./types";

/** Miles between automatic preventive-maintenance reminders. */
export const PM_MILE_INTERVAL = 5000;
/** Days between automatic preventive-maintenance reminders. */
export const PM_DAY_INTERVAL = 180;
/** Don't re-notify for the same due window more often than this. */
export const PM_REMINDER_COOLDOWN_DAYS = 14;

export const PM_SERVICE_IDS = new Set(["svc_pm", "svc_ice_pm"]);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysBetween(fromIso: string, to = Date.now()) {
  return (to - new Date(fromIso).getTime()) / MS_PER_DAY;
}

function ensurePmBaseline(vehicle: Vehicle, nowIso: string) {
  if (!vehicle.lastPmAt) vehicle.lastPmAt = nowIso;
  if (vehicle.lastPmMileage == null) vehicle.lastPmMileage = vehicle.mileage;
}

export function isPmService(serviceTypeId?: string, serviceSummary?: string) {
  if (serviceTypeId && PM_SERVICE_IDS.has(serviceTypeId)) return true;
  return (serviceSummary ?? "").toLowerCase().includes("preventive maintenance");
}

/** Call when preventive maintenance work is finished for a vehicle. */
export function markPreventiveMaintenanceDone(vehicle: Vehicle, at = new Date().toISOString()) {
  vehicle.lastPmAt = at;
  vehicle.lastPmMileage = vehicle.mileage;
  vehicle.lastPmReminderAt = at;
}

function notifyCustomer(
  state: ShopState,
  userId: string,
  title: string,
  body: string,
  href?: string,
) {
  const already = state.notifications.some(
    (item) =>
      item.userId === userId &&
      item.title === title &&
      item.body === body &&
      daysBetween(item.createdAt) < PM_REMINDER_COOLDOWN_DAYS,
  );
  if (already) return;

  state.notifications.unshift({
    id: createId("ntf"),
    userId,
    title,
    body,
    createdAt: new Date().toISOString(),
    read: false,
    href,
  });
}

/**
 * Creates customer notifications when a vehicle is due for preventive maintenance
 * (every 5,000 miles or 6 months since the last PM, with a 14-day cooldown).
 */
export function applyMaintenanceReminders(state: ShopState): ShopState {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  for (const vehicle of state.vehicles) {
    ensurePmBaseline(vehicle, nowIso);

    const milesDue = vehicle.mileage - (vehicle.lastPmMileage ?? vehicle.mileage) >= PM_MILE_INTERVAL;
    const timeDue = daysBetween(vehicle.lastPmAt ?? nowIso, now) >= PM_DAY_INTERVAL;
    if (!milesDue && !timeDue) continue;

    if (
      vehicle.lastPmReminderAt &&
      daysBetween(vehicle.lastPmReminderAt, now) < PM_REMINDER_COOLDOWN_DAYS
    ) {
      continue;
    }

    const label = vehicleLabel(vehicle);
    const reason = milesDue
      ? `about ${PM_MILE_INTERVAL.toLocaleString()} miles`
      : `about ${Math.round(PM_DAY_INTERVAL / 30)} months`;

    notifyCustomer(
      state,
      vehicle.customerId,
      "Preventive maintenance due",
      `${label} is due for preventive maintenance (${reason} since the last service). Book a visit when you’re ready.`,
      "/(app)/(tabs)/book",
    );
    vehicle.lastPmReminderAt = nowIso;
  }

  return state;
}
