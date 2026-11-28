/** Normalize a VIN to uppercase A–Z / 0–9 only, capped at 17. */
export function sanitizeVin(value: string) {
  return value
    .toUpperCase()
    .replace(/[^A-HJ-NPR-Z0-9]/g, '')
    .slice(0, 17);
}

export function isValidVin(value: string) {
  return sanitizeVin(value).length === 17;
}

/** Digits only for mileage entry. */
export function sanitizeMileageInput(value: string) {
  return value.replace(/[^\d]/g, '').slice(0, 7);
}
