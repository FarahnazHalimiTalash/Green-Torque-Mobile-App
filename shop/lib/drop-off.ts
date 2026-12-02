/** Max appointments accepted in one hour. */
export const SLOT_CAPACITY = 2;

export const DROP_OFF_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

export function dropOffSlotKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}`;
}

export function isActiveDropOff(status: string) {
  return status !== "cancelled";
}

export function bookedDropOffTimes(appointments: Array<{ scheduledAt: string; status: string }>) {
  return appointments.filter((item) => isActiveDropOff(item.status)).map((item) => item.scheduledAt);
}

export function slotBookingCount(
  appointments: Array<{ scheduledAt: string; status: string }>,
  scheduledAt: string,
) {
  const key = dropOffSlotKey(new Date(scheduledAt));
  return appointments.filter(
    (item) => isActiveDropOff(item.status) && dropOffSlotKey(new Date(item.scheduledAt)) === key,
  ).length;
}

export function dropOffSlotTaken(
  appointments: Array<{ scheduledAt: string; status: string }>,
  scheduledAt: string,
) {
  return slotBookingCount(appointments, scheduledAt) >= SLOT_CAPACITY;
}
