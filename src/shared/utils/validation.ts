/**
 * Strips all characters except digits and a leading plus sign for phone input.
 */
export function sanitizePhoneInput(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

/**
 * Validates Philippine mobile number formats (+639XXXXXXXXX or 09XXXXXXXXX).
 */
export function isValidPHPhone(raw: string): boolean {
  const digits = raw.replace(/\s+/g, '');
  return /^(\+63|0)9\d{9}$/.test(digits);
}

/**
 * Normalizes a valid Philippine mobile number into "+63 9XX XXX XXXX" format.
 */
export function normalizePHPhone(raw: string): string {
  const digits = raw.replace(/\s+/g, '');
  if (/^09\d{9}$/.test(digits)) {
    return `+63 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (/^\+639\d{9}$/.test(digits)) {
    return `+63 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return raw;
}

/**
 * Validates standard email format for ticket receipts.
 */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
