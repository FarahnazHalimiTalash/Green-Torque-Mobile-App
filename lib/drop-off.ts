/** Max appointments the shop accepts in one hour (capacity). */
export const SLOT_CAPACITY = 2;

export const DROP_OFF_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

export function dropOffSlotKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}`;
}

export function slotBookingCount(bookedAt: string[], date: Date, hour: number) {
  const slot = new Date(date);
  slot.setHours(hour, 0, 0, 0);
  const key = dropOffSlotKey(slot);
  return bookedAt.filter((iso) => dropOffSlotKey(new Date(iso)) === key).length;
}

export function slotSpotsLeft(bookedAt: string[], date: Date, hour: number) {
  return Math.max(0, SLOT_CAPACITY - slotBookingCount(bookedAt, date, hour));
}

export function isDropOffTaken(bookedAt: string[], date: Date, hour: number) {
  const slot = new Date(date);
  slot.setHours(hour, 0, 0, 0);
  if (slot.getTime() <= Date.now()) return true;
  return slotBookingCount(bookedAt, date, hour) >= SLOT_CAPACITY;
}
